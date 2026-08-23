const mongoose = require('mongoose');
const Order = require('../models/Order');
const Product = require('../models/Product');
const Cart = require('../models/Cart');
const Coupon = require('../models/Coupon');
const DeliveryArea = require('../models/DeliveryArea');
const ApiError = require('../utils/ApiError');
const { generateOrderNumber } = require('../utils/orderNumber');
const { effectivePrice } = require('./cartService');

/**
 * Server-side authoritative order creation.
 * Never trust client-supplied prices, discounts, delivery charges, or totals.
 * Executed atomically per-product: verifies stock, computes totals, records timeline.
 * On success, stock is decremented for each ordered product.
 */
async function createOrder({
  user,
  guest,
  items: requestedItems,
  shipping,
  payment,
  couponCode,
  note,
}) {
  if (!Array.isArray(requestedItems) || requestedItems.length === 0) {
    throw new ApiError(400, 'Cart is empty');
  }
  if (!shipping || !shipping.fullName || !shipping.phone || !shipping.addressLine || !shipping.city || !shipping.district) {
    throw new ApiError(400, 'Complete shipping information is required');
  }
  if (!payment || !['cod', 'bkash', 'nagad'].includes(payment.method)) {
    throw new ApiError(400, 'Invalid payment method');
  }
  if ((payment.method === 'bkash' || payment.method === 'nagad')) {
    if (!payment.senderPhone || !payment.transactionId) {
      throw new ApiError(400, 'Sender phone and transaction ID are required for manual mobile payments');
    }
  }

  // Fetch all products fresh & lock effective values
  const ids = requestedItems.map((i) => i.product);
  const products = await Product.find({ _id: { $in: ids }, isActive: true });
  const map = new Map(products.map((p) => [String(p._id), p]));

  const orderItems = [];
  for (const raw of requestedItems) {
    const p = map.get(String(raw.product));
    if (!p) throw new ApiError(400, `A product in your cart is no longer available`);
    if (p.callForPrice) {
      throw new ApiError(400, `${p.name} requires calling for a price and cannot be checked out normally`);
    }
    const qty = parseInt(raw.quantity, 10);
    if (!qty || qty < 1) throw new ApiError(400, `Invalid quantity for ${p.name}`);
    if (qty > p.stock) throw new ApiError(400, `Only ${p.stock} of ${p.name} in stock`);

    const price = effectivePrice(p);
    orderItems.push({
      product: p._id,
      name: p.name,
      sku: p.sku,
      image: p.thumbnail || (p.images && p.images[0]) || null,
      unitPrice: price,
      quantity: qty,
      lineTotal: price * qty,
    });
  }

  const subtotal = orderItems.reduce((s, i) => s + i.lineTotal, 0);

  // Coupon
  let discount = 0;
  let couponDoc = null;
  if (couponCode) {
    couponDoc = await Coupon.findOne({ code: String(couponCode).toUpperCase().trim() });
    if (!couponDoc || !couponDoc.isCurrentlyValid()) throw new ApiError(400, 'Invalid or expired coupon');
    if (subtotal < couponDoc.minimumPurchase) {
      throw new ApiError(400, `Coupon requires minimum purchase of ৳${couponDoc.minimumPurchase}`);
    }
    discount = couponDoc.computeDiscount(subtotal);
  }

  // Delivery area
  let deliveryArea = null;
  let deliveryCharge = 0;
  let deliveryRegion = null;
  let deliveryAreaName = null;

  if (shipping.deliveryArea) {
    deliveryArea = await DeliveryArea.findById(shipping.deliveryArea);
    if (!deliveryArea || !deliveryArea.isActive) throw new ApiError(400, 'Invalid delivery area');
    deliveryCharge = deliveryArea.charge;
    deliveryRegion = deliveryArea.region;
    deliveryAreaName = deliveryArea.name;
  } else if (shipping.deliveryAreaName) {
    deliveryAreaName = shipping.deliveryAreaName;
    deliveryRegion = shipping.deliveryRegion || 'outside_dhaka';
    deliveryCharge = 0;
  }

  const total = Math.max(subtotal - discount + deliveryCharge, 0);

  const orderNumber = generateOrderNumber();

  const orderDoc = {
    orderNumber,
    user: user ? user._id : null,
    guest: user
      ? undefined
      : { name: guest?.name || shipping.fullName, email: guest?.email || shipping.email, phone: guest?.phone || shipping.phone },
    items: orderItems,
    shipping: {
      ...shipping,
      deliveryArea: deliveryArea?._id,
      deliveryAreaName,
      deliveryRegion,
    },
    payment: {
      method: payment.method,
      status: payment.method === 'cod' ? 'pending' : 'submitted',
      senderPhone: payment.senderPhone,
      transactionId: payment.transactionId,
      screenshot: payment.screenshot,
    },
    subtotal,
    discount,
    couponCode: couponDoc?.code,
    couponId: couponDoc?._id,
    deliveryCharge,
    total,
    note,
    status: 'pending',
    deliveryStatus: 'not_shipped',
    timeline: [
      { at: new Date(), status: 'pending', note: 'Order placed' },
    ],
  };

  // Transactional path (if replica set); safe fallback for standalone Mongo
  const session = await mongoose.startSession();
  let created;
  try {
    let usedTransaction = false;
    try {
      await session.withTransaction(async () => {
        usedTransaction = true;
        // Re-fetch stock inside the transaction and decrement atomically
        for (const oi of orderItems) {
          const update = await Product.updateOne(
            { _id: oi.product, stock: { $gte: oi.quantity }, isActive: true },
            { $inc: { stock: -oi.quantity, salesCount: oi.quantity } },
            { session }
          );
          if (update.modifiedCount !== 1) {
            throw new ApiError(400, `Insufficient stock for ${oi.name}`);
          }
        }
        if (couponDoc) {
          await Coupon.updateOne({ _id: couponDoc._id }, { $inc: { usedCount: 1 } }, { session });
        }
        const arr = await Order.create([{ ...orderDoc, stockDeducted: true }], { session });
        created = arr[0];
      });
    } catch (txErr) {
      if (usedTransaction) throw txErr;
      // Fallback: no transaction available (standalone Mongo). Best-effort sequential.
      for (const oi of orderItems) {
        const update = await Product.updateOne(
          { _id: oi.product, stock: { $gte: oi.quantity }, isActive: true },
          { $inc: { stock: -oi.quantity, salesCount: oi.quantity } }
        );
        if (update.modifiedCount !== 1) {
          // rollback any previous decrements from this loop
          for (const rb of orderItems) {
            if (String(rb.product) === String(oi.product)) break;
            await Product.updateOne({ _id: rb.product }, { $inc: { stock: rb.quantity, salesCount: -rb.quantity } });
          }
          throw new ApiError(400, `Insufficient stock for ${oi.name}`);
        }
      }
      if (couponDoc) {
        await Coupon.updateOne({ _id: couponDoc._id }, { $inc: { usedCount: 1 } });
      }
      created = await Order.create({ ...orderDoc, stockDeducted: true });
    }
  } finally {
    session.endSession();
  }

  // Clear user cart if logged in
  if (user) {
    await Cart.updateOne({ user: user._id }, { $set: { items: [], coupon: null } });
  }

  return created;
}

/** Cancels an order and, if stock was deducted, restores it. */
async function cancelOrder(order, actor, reason) {
  if (['cancelled', 'delivered', 'returned'].includes(order.status)) {
    throw new ApiError(400, `Order is already ${order.status}`);
  }

  order.status = 'cancelled';
  order.cancelledAt = new Date();
  order.timeline.push({
    at: new Date(),
    status: 'cancelled',
    note: reason || 'Order cancelled',
    by: actor?._id,
  });

  if (order.stockDeducted) {
    for (const it of order.items) {
      if (it.product) {
        await Product.updateOne(
          { _id: it.product },
          { $inc: { stock: it.quantity, salesCount: -it.quantity } }
        );
      }
    }
    order.stockDeducted = false;
  }
  await order.save();
  return order;
}

async function updateOrderStatus(order, nextStatus, actor, note) {
  const validTransitions = {
    pending: ['confirmed', 'cancelled'],
    confirmed: ['processing', 'cancelled'],
    processing: ['shipped', 'cancelled'],
    shipped: ['delivered', 'returned'],
    delivered: ['returned'],
    cancelled: [],
    returned: [],
  };
  const allowed = validTransitions[order.status] || [];
  if (!allowed.includes(nextStatus)) {
    throw new ApiError(400, `Cannot move order from ${order.status} to ${nextStatus}`);
  }

  order.status = nextStatus;

  if (nextStatus === 'shipped') order.deliveryStatus = 'shipped';
  if (nextStatus === 'delivered') {
    order.deliveryStatus = 'delivered';
    order.deliveredAt = new Date();
    if (order.payment.method === 'cod') order.payment.status = 'verified';
  }
  if (nextStatus === 'returned') order.deliveryStatus = 'returned';

  order.timeline.push({ at: new Date(), status: nextStatus, note, by: actor?._id });

  // On cancel, restore stock
  if (nextStatus === 'cancelled' && order.stockDeducted) {
    for (const it of order.items) {
      if (it.product) {
        await Product.updateOne(
          { _id: it.product },
          { $inc: { stock: it.quantity, salesCount: -it.quantity } }
        );
      }
    }
    order.stockDeducted = false;
    order.cancelledAt = new Date();
  }

  await order.save();
  return order;
}

module.exports = { createOrder, cancelOrder, updateOrderStatus };
