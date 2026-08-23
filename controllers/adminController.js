const User = require('../models/User');
const Product = require('../models/Product');
const Order = require('../models/Order');
const Review = require('../models/Review');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const orderService = require('../services/orderService');

exports.dashboard = asyncHandler(async (req, res) => {
  const [
    totalProducts,
    totalCustomers,
    newOrders,
    completedOrders,
    pendingPayments,
    lowStock,
    totalSalesAgg,
    recentOrders,
  ] = await Promise.all([
    Product.countDocuments({ isActive: true }),
    User.countDocuments({ role: 'customer' }),
    Order.countDocuments({ status: { $in: ['pending', 'confirmed'] } }),
    Order.countDocuments({ status: 'delivered' }),
    Order.countDocuments({ 'payment.status': { $in: ['pending', 'submitted'] }, status: { $nin: ['cancelled', 'returned'] } }),
    Product.countDocuments({ isActive: true, $expr: { $lte: ['$stock', '$lowStockThreshold'] } }),
    Order.aggregate([
      { $match: { status: 'delivered' } },
      { $group: { _id: null, total: { $sum: '$total' }, count: { $sum: 1 } } },
    ]),
    Order.find().sort({ createdAt: -1 }).limit(10).populate('user', 'name email'),
  ]);

  const totalSales = totalSalesAgg[0]?.total || 0;

  res.json({
    success: true,
    stats: {
      totalProducts,
      totalCustomers,
      newOrders,
      completedOrders,
      pendingPayments,
      lowStock,
      totalSales,
    },
    recentOrders,
  });
});

// ORDERS
exports.listOrders = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page || '1', 10), 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit || '20', 10), 1), 100);
  const skip = (page - 1) * limit;

  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.paymentStatus) filter['payment.status'] = req.query.paymentStatus;
  if (req.query.paymentMethod) filter['payment.method'] = req.query.paymentMethod;
  if (req.query.search) {
    const rx = new RegExp(req.query.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [
      { orderNumber: rx },
      { 'shipping.fullName': rx },
      { 'shipping.phone': rx },
      { 'guest.name': rx },
      { 'guest.phone': rx },
    ];
  }

  const [items, total] = await Promise.all([
    Order.find(filter).populate('user', 'name email').sort({ createdAt: -1 }).skip(skip).limit(limit),
    Order.countDocuments(filter),
  ]);

  res.json({ success: true, items, pagination: { page, limit, total, pages: Math.ceil(total / limit) || 1 } });
});

exports.getOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id).populate('user', 'name email phone');
  if (!order) throw new ApiError(404, 'Order not found');
  res.json({ success: true, order });
});

exports.updateOrderStatus = asyncHandler(async (req, res) => {
  const { status, note } = req.body;
  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Order not found');
  await orderService.updateOrderStatus(order, status, req.user, note);
  res.json({ success: true, order });
});

exports.verifyPayment = asyncHandler(async (req, res) => {
  const { action, reason } = req.body; // action = 'verify' | 'reject'
  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Order not found');

  if (action === 'verify') {
    order.payment.status = 'verified';
    order.payment.verifiedAt = new Date();
    order.payment.verifiedBy = req.user._id;
    order.timeline.push({ at: new Date(), status: `payment_verified`, note: 'Payment verified', by: req.user._id });
  } else if (action === 'reject') {
    order.payment.status = 'rejected';
    order.payment.rejectionReason = reason;
    order.timeline.push({ at: new Date(), status: `payment_rejected`, note: reason || 'Payment rejected', by: req.user._id });
  } else {
    throw new ApiError(400, 'Invalid action');
  }
  await order.save();
  res.json({ success: true, order });
});

exports.updateDeliveryStatus = asyncHandler(async (req, res) => {
  const { deliveryStatus, note } = req.body;
  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Order not found');
  const allowed = ['not_shipped', 'shipped', 'in_transit', 'out_for_delivery', 'delivered', 'returned'];
  if (!allowed.includes(deliveryStatus)) throw new ApiError(400, 'Invalid delivery status');
  order.deliveryStatus = deliveryStatus;
  order.timeline.push({ at: new Date(), status: `delivery_${deliveryStatus}`, note, by: req.user._id });
  await order.save();
  res.json({ success: true, order });
});

exports.addInternalNote = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Order not found');
  order.internalNote = req.body.note;
  await order.save();
  res.json({ success: true, order });
});

/**
 * Permanently delete an order. Destructive — removes audit trail.
 * If stock was deducted for this order and hasn't been restored yet,
 * restore it before deletion.
 */
exports.deleteOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Order not found');

  if (order.stockDeducted) {
    const Product = require('../models/Product');
    for (const item of order.items) {
      if (item.product) {
        await Product.updateOne(
          { _id: item.product },
          { $inc: { stock: item.quantity, salesCount: -item.quantity } }
        );
      }
    }
  }

  await Order.deleteOne({ _id: order._id });
  res.json({ success: true, message: `Order ${order.orderNumber} deleted permanently` });
});

// CUSTOMERS
exports.listCustomers = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page || '1', 10), 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit || '20', 10), 1), 100);
  const skip = (page - 1) * limit;

  const filter = { role: 'customer' };
  if (req.query.search) {
    const rx = new RegExp(req.query.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: rx }, { email: rx }, { phone: rx }];
  }

  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);
  const ids = users.map((u) => u._id);
  const counts = await Order.aggregate([
    { $match: { user: { $in: ids } } },
    { $group: { _id: '$user', count: { $sum: 1 } } },
  ]);
  const countMap = new Map(counts.map((c) => [String(c._id), c.count]));
  const items = users.map((u) => ({ ...u.toObject(), orderCount: countMap.get(String(u._id)) || 0 }));

  res.json({ success: true, items, pagination: { page, limit, total, pages: Math.ceil(total / limit) || 1 } });
});

exports.toggleCustomer = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found');
  if (user.role !== 'customer') throw new ApiError(400, 'Only customers can be toggled');
  user.isActive = !user.isActive;
  await user.save();
  res.json({ success: true, user });
});

// REVIEWS moderation
exports.listReviews = asyncHandler(async (req, res) => {
  const items = await Review.find()
    .populate('user', 'name')
    .populate('product', 'name slug')
    .sort({ createdAt: -1 });
  res.json({ success: true, items });
});

exports.toggleReview = asyncHandler(async (req, res) => {
  const rev = await Review.findById(req.params.id);
  if (!rev) throw new ApiError(404, 'Review not found');
  rev.isApproved = !rev.isApproved;
  await rev.save();
  res.json({ success: true, review: rev });
});

exports.deleteReview = asyncHandler(async (req, res) => {
  const rev = await Review.findByIdAndDelete(req.params.id);
  if (!rev) throw new ApiError(404, 'Review not found');
  res.json({ success: true });
});
