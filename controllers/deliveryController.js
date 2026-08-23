const DeliveryArea = require('../models/DeliveryArea');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

exports.list = asyncHandler(async (req, res) => {
  const items = await DeliveryArea.find({ isActive: true }).sort({ region: 1, charge: 1, name: 1 });
  res.json({ success: true, items });
});

exports.listAll = asyncHandler(async (req, res) => {
  const items = await DeliveryArea.find().sort({ region: 1, name: 1 });
  res.json({ success: true, items });
});

exports.create = asyncHandler(async (req, res) => {
  const doc = await DeliveryArea.create(req.body);
  res.status(201).json({ success: true, item: doc });
});

exports.update = asyncHandler(async (req, res) => {
  const doc = await DeliveryArea.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!doc) throw new ApiError(404, 'Delivery area not found');
  res.json({ success: true, item: doc });
});

exports.toggle = asyncHandler(async (req, res) => {
  const doc = await DeliveryArea.findById(req.params.id);
  if (!doc) throw new ApiError(404, 'Delivery area not found');
  doc.isActive = !doc.isActive;
  await doc.save();
  res.json({ success: true, item: doc });
});

exports.remove = asyncHandler(async (req, res) => {
  const doc = await DeliveryArea.findByIdAndDelete(req.params.id);
  if (!doc) throw new ApiError(404, 'Delivery area not found');
  res.json({ success: true });
});
