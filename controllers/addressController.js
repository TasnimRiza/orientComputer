const Address = require('../models/Address');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

exports.list = asyncHandler(async (req, res) => {
  const items = await Address.find({ user: req.user._id }).sort({ isDefault: -1, updatedAt: -1 });
  res.json({ success: true, items });
});

exports.create = asyncHandler(async (req, res) => {
  const payload = { ...req.body, user: req.user._id };
  if (payload.isDefault) {
    await Address.updateMany({ user: req.user._id }, { $set: { isDefault: false } });
  }
  const doc = await Address.create(payload);
  res.status(201).json({ success: true, item: doc });
});

exports.update = asyncHandler(async (req, res) => {
  const found = await Address.findOne({ _id: req.params.id, user: req.user._id });
  if (!found) throw new ApiError(404, 'Address not found');
  if (req.body.isDefault) {
    await Address.updateMany({ user: req.user._id }, { $set: { isDefault: false } });
  }
  Object.assign(found, req.body);
  await found.save();
  res.json({ success: true, item: found });
});

exports.remove = asyncHandler(async (req, res) => {
  const doc = await Address.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!doc) throw new ApiError(404, 'Address not found');
  res.json({ success: true });
});
