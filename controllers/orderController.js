const Order = require('../models/Order');
const Review = require('../models/Review');
const Product = require('../models/Product');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const orderService = require('../services/orderService');

exports.createOrder = asyncHandler(async (req, res) => {
  const { items, shipping, payment, couponCode, note, guest } = req.body;
  const order = await orderService.createOrder({
    user: req.user || null,
    guest,
    items,
    shipping,
    payment,
    couponCode,
    note,
  });
  res.status(201).json({ success: true, order });
});

exports.myOrders = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page || '1', 10), 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit || '10', 10), 1), 50);
  const skip = (page - 1) * limit;
  const filter = { user: req.user._id };
  const [items, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Order.countDocuments(filter),
  ]);
  res.json({ success: true, items, pagination: { page, limit, total, pages: Math.ceil(total / limit) || 1 } });
});

exports.myOrder = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, user: req.user._id });
  if (!order) throw new ApiError(404, 'Order not found');
  res.json({ success: true, order });
});

exports.trackOrder = asyncHandler(async (req, res) => {
  const { orderNumber, phone } = req.body;
  if (!orderNumber || !phone) throw new ApiError(400, 'Order number and phone are required');
  const order = await Order.findOne({
    orderNumber: orderNumber.trim(),
    $or: [{ 'shipping.phone': phone.trim() }, { 'guest.phone': phone.trim() }],
  });
  if (!order) throw new ApiError(404, 'Order not found. Please verify the number and phone.');
  res.json({ success: true, order });
});

exports.cancelMyOrder = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, user: req.user._id });
  if (!order) throw new ApiError(404, 'Order not found');
  if (!['pending', 'confirmed'].includes(order.status)) {
    throw new ApiError(400, 'Order can no longer be cancelled by the customer');
  }
  await orderService.cancelOrder(order, req.user, req.body?.reason || 'Cancelled by customer');
  res.json({ success: true, order });
});

// Reviews under order
exports.submitReview = asyncHandler(async (req, res) => {
  const { orderId, productId } = req.params;
  const { rating, title, body } = req.body;
  if (!rating || rating < 1 || rating > 5) throw new ApiError(400, 'Rating must be between 1 and 5');

  const order = await Order.findOne({ _id: orderId, user: req.user._id });
  if (!order) throw new ApiError(404, 'Order not found');
  if (order.status !== 'delivered') throw new ApiError(400, 'You can only review after delivery');

  const hasProduct = order.items.some((i) => String(i.product) === String(productId));
  if (!hasProduct) throw new ApiError(400, 'This product is not part of the order');

  const existing = await Review.findOne({ product: productId, user: req.user._id, order: orderId });
  if (existing) throw new ApiError(409, 'You have already reviewed this product for this order');

  const review = await Review.create({
    product: productId,
    user: req.user._id,
    order: orderId,
    rating,
    title,
    body,
    isVerified: true,
    isApproved: true,
  });

  // Recompute product rating
  const stats = await Review.aggregate([
    { $match: { product: review.product, isApproved: true } },
    { $group: { _id: '$product', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  if (stats[0]) {
    await Product.updateOne(
      { _id: review.product },
      { $set: { averageRating: Math.round(stats[0].avg * 10) / 10, reviewCount: stats[0].count } }
    );
  }

  res.status(201).json({ success: true, review });
});

exports.myReviews = asyncHandler(async (req, res) => {
  const items = await Review.find({ user: req.user._id })
    .populate('product', 'name slug thumbnail')
    .sort({ createdAt: -1 });
  res.json({ success: true, items });
});
