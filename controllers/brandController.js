const Brand = require('../models/Brand');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

exports.list = asyncHandler(async (req, res) => {
  const items = await Brand.find({ isActive: true }).sort({ name: 1 });
  res.json({ success: true, items });
});

exports.listAll = asyncHandler(async (req, res) => {
  const items = await Brand.find().sort({ name: 1 });
  res.json({ success: true, items });
});

exports.create = asyncHandler(async (req, res) => {
  const doc = await Brand.create(req.body);
  res.status(201).json({ success: true, item: doc });
});

exports.update = asyncHandler(async (req, res) => {
  const doc = await Brand.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!doc) throw new ApiError(404, 'Brand not found');
  res.json({ success: true, item: doc });
});

exports.toggle = asyncHandler(async (req, res) => {
  const doc = await Brand.findById(req.params.id);
  if (!doc) throw new ApiError(404, 'Brand not found');
  doc.isActive = !doc.isActive;
  await doc.save();
  res.json({ success: true, item: doc });
});
