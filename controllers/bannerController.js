const Banner = require('../models/Banner');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

exports.publicList = asyncHandler(async (req, res) => {
  const items = await Banner.find({ isActive: true }).sort({ position: 1, sortOrder: 1 });
  res.json({ success: true, items });
});

exports.list = asyncHandler(async (req, res) => {
  const items = await Banner.find().sort({ position: 1, sortOrder: 1, createdAt: -1 });
  res.json({ success: true, items });
});

exports.create = asyncHandler(async (req, res) => {
  const image = req.file ? `/uploads/banners/${req.file.filename}` : req.body.image;
  if (!image) throw new ApiError(400, 'Banner image is required');
  const doc = await Banner.create({ ...req.body, image });
  res.status(201).json({ success: true, item: doc });
});

exports.update = asyncHandler(async (req, res) => {
  const patch = { ...req.body };
  if (req.file) patch.image = `/uploads/banners/${req.file.filename}`;
  const doc = await Banner.findByIdAndUpdate(req.params.id, patch, { new: true, runValidators: true });
  if (!doc) throw new ApiError(404, 'Banner not found');
  res.json({ success: true, item: doc });
});

exports.toggle = asyncHandler(async (req, res) => {
  const doc = await Banner.findById(req.params.id);
  if (!doc) throw new ApiError(404, 'Banner not found');
  doc.isActive = !doc.isActive;
  await doc.save();
  res.json({ success: true, item: doc });
});

exports.remove = asyncHandler(async (req, res) => {
  const doc = await Banner.findByIdAndDelete(req.params.id);
  if (!doc) throw new ApiError(404, 'Banner not found');
  res.json({ success: true });
});
