const Coupon = require('../models/Coupon');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

exports.validate = asyncHandler(async (req, res) => {
  const { code, subtotal } = req.body;
  if (!code) throw new ApiError(400, 'Coupon code required');
  const coupon = await Coupon.findOne({ code: String(code).toUpperCase().trim() });
  if (!coupon || !coupon.isCurrentlyValid()) throw new ApiError(400, 'Invalid or expired coupon');
  const sub = Number(subtotal || 0);
  if (sub < coupon.minimumPurchase) {
    throw new ApiError(400, `Minimum purchase of ৳${coupon.minimumPurchase} required`);
  }
  res.json({
    success: true,
    coupon: {
      code: coupon.code,
      description: coupon.description,
      discountType: coupon.discountType,
      discountValue: coupon.discountValue,
      minimumPurchase: coupon.minimumPurchase,
    },
    discount: coupon.computeDiscount(sub),
  });
});

exports.list = asyncHandler(async (req, res) => {
  const items = await Coupon.find().sort({ createdAt: -1 });
  res.json({ success: true, items });
});

exports.create = asyncHandler(async (req, res) => {
  const doc = await Coupon.create(req.body);
  res.status(201).json({ success: true, item: doc });
});

exports.update = asyncHandler(async (req, res) => {
  const doc = await Coupon.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!doc) throw new ApiError(404, 'Coupon not found');
  res.json({ success: true, item: doc });
});

exports.toggle = asyncHandler(async (req, res) => {
  const doc = await Coupon.findById(req.params.id);
  if (!doc) throw new ApiError(404, 'Coupon not found');
  doc.isActive = !doc.isActive;
  await doc.save();
  res.json({ success: true, item: doc });
});

exports.remove = asyncHandler(async (req, res) => {
  const doc = await Coupon.findByIdAndDelete(req.params.id);
  if (!doc) throw new ApiError(404, 'Coupon not found');
  res.json({ success: true });
});
