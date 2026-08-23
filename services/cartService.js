const Cart = require('../models/Cart');
const Product = require('../models/Product');
const Coupon = require('../models/Coupon');
const ApiError = require('../utils/ApiError');

function effectivePrice(product) {
  if (product.callForPrice) return null;
  if (product.salePrice && product.salePrice > 0 && product.salePrice < product.regularPrice) {
    return product.salePrice;
  }
  return product.regularPrice;
}

async function loadCart(userId) {
  let cart = await Cart.findOne({ user: userId }).populate({
    path: 'items.product',
    select: 'name slug thumbnail images regularPrice salePrice callForPrice stock isActive sku',
  }).populate('coupon');
  if (!cart) cart = await Cart.create({ user: userId, items: [] });
  return cart;
}

function buildCartResponse(cart) {
  const items = (cart.items || [])
    .filter((it) => it.product)
    .map((it) => ({
      _id: it._id,
      product: it.product,
      quantity: it.quantity,
      priceSnapshot: it.priceSnapshot,
      lineTotal: it.priceSnapshot * it.quantity,
    }));

  const subtotal = items.reduce((s, i) => s + i.lineTotal, 0);

  let discount = 0;
  let coupon = null;
  if (cart.coupon && cart.coupon.isCurrentlyValid && cart.coupon.isCurrentlyValid()) {
    discount = cart.coupon.computeDiscount(subtotal);
    coupon = {
      _id: cart.coupon._id,
      code: cart.coupon.code,
      discountType: cart.coupon.discountType,
      discountValue: cart.coupon.discountValue,
      description: cart.coupon.description,
    };
  }

  return {
    _id: cart._id,
    items,
    subtotal,
    discount,
    coupon,
    total: Math.max(subtotal - discount, 0),
    itemCount: items.reduce((s, i) => s + i.quantity, 0),
  };
}

async function addItem(userId, productId, quantity) {
  const qty = Math.max(parseInt(quantity, 10) || 1, 1);
  const product = await Product.findById(productId);
  if (!product || !product.isActive) throw new ApiError(404, 'Product not available');
  if (product.callForPrice) throw new ApiError(400, 'This product requires calling for a price');
  if (product.stock < qty) throw new ApiError(400, `Only ${product.stock} in stock`);

  const price = effectivePrice(product);

  let cart = await Cart.findOne({ user: userId });
  if (!cart) cart = await Cart.create({ user: userId, items: [] });

  const existing = cart.items.find((it) => String(it.product) === String(product._id));
  if (existing) {
    const newQty = existing.quantity + qty;
    if (newQty > product.stock) throw new ApiError(400, `Only ${product.stock} in stock`);
    existing.quantity = newQty;
    existing.priceSnapshot = price;
  } else {
    cart.items.push({ product: product._id, quantity: qty, priceSnapshot: price });
  }
  await cart.save();
  return loadCart(userId);
}

async function updateItem(userId, itemId, quantity) {
  const qty = parseInt(quantity, 10);
  if (Number.isNaN(qty) || qty < 1) throw new ApiError(400, 'Invalid quantity');

  const cart = await Cart.findOne({ user: userId });
  if (!cart) throw new ApiError(404, 'Cart not found');
  const item = cart.items.id(itemId);
  if (!item) throw new ApiError(404, 'Cart item not found');

  const product = await Product.findById(item.product);
  if (!product || !product.isActive) throw new ApiError(404, 'Product no longer available');
  if (qty > product.stock) throw new ApiError(400, `Only ${product.stock} in stock`);

  item.quantity = qty;
  item.priceSnapshot = effectivePrice(product);
  await cart.save();
  return loadCart(userId);
}

async function removeItem(userId, itemId) {
  const cart = await Cart.findOne({ user: userId });
  if (!cart) throw new ApiError(404, 'Cart not found');
  const item = cart.items.id(itemId);
  if (!item) throw new ApiError(404, 'Cart item not found');
  item.deleteOne();
  await cart.save();
  return loadCart(userId);
}

async function clear(userId) {
  const cart = await Cart.findOne({ user: userId });
  if (cart) {
    cart.items = [];
    cart.coupon = null;
    await cart.save();
  }
  return loadCart(userId);
}

async function applyCoupon(userId, code) {
  if (!code) throw new ApiError(400, 'Coupon code is required');
  const coupon = await Coupon.findOne({ code: code.trim().toUpperCase() });
  if (!coupon || !coupon.isCurrentlyValid()) throw new ApiError(400, 'Invalid or expired coupon');

  const cart = await Cart.findOne({ user: userId }).populate('items.product');
  if (!cart || cart.items.length === 0) throw new ApiError(400, 'Cart is empty');

  const subtotal = cart.items.reduce((s, it) => s + it.priceSnapshot * it.quantity, 0);
  if (subtotal < coupon.minimumPurchase) {
    throw new ApiError(400, `Minimum purchase of ৳${coupon.minimumPurchase} required for this coupon`);
  }

  cart.coupon = coupon._id;
  await cart.save();
  return loadCart(userId);
}

async function removeCoupon(userId) {
  const cart = await Cart.findOne({ user: userId });
  if (cart) {
    cart.coupon = null;
    await cart.save();
  }
  return loadCart(userId);
}

module.exports = {
  loadCart,
  buildCartResponse,
  addItem,
  updateItem,
  removeItem,
  clear,
  applyCoupon,
  removeCoupon,
  effectivePrice,
};
