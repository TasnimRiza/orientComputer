const Category = require('../models/Category');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

exports.listPublic = asyncHandler(async (req, res) => {
  const parents = await Category.find({ parent: null, isActive: true })
    .sort({ sortOrder: 1, name: 1 })
    .lean();
  const parentIds = parents.map((p) => p._id);
  const subs = await Category.find({ parent: { $in: parentIds }, isActive: true })
    .sort({ sortOrder: 1, name: 1 })
    .lean();
  const grouped = parents.map((p) => ({
    ...p,
    subcategories: subs.filter((s) => String(s.parent) === String(p._id)),
  }));
  res.json({ success: true, items: grouped });
});

exports.listAll = asyncHandler(async (req, res) => {
  const items = await Category.find().populate('parent', 'name slug').sort({ sortOrder: 1, name: 1 });
  res.json({ success: true, items });
});

exports.getBySlug = asyncHandler(async (req, res) => {
  const cat = await Category.findOne({ slug: req.params.slug });
  if (!cat) throw new ApiError(404, 'Category not found');
  const subs = await Category.find({ parent: cat._id, isActive: true }).sort({ sortOrder: 1 });
  res.json({ success: true, category: cat, subcategories: subs });
});

exports.create = asyncHandler(async (req, res) => {
  const doc = await Category.create(req.body);
  res.status(201).json({ success: true, item: doc });
});

exports.update = asyncHandler(async (req, res) => {
  const doc = await Category.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!doc) throw new ApiError(404, 'Category not found');
  res.json({ success: true, item: doc });
});

exports.toggle = asyncHandler(async (req, res) => {
  const doc = await Category.findById(req.params.id);
  if (!doc) throw new ApiError(404, 'Category not found');
  doc.isActive = !doc.isActive;
  await doc.save();
  res.json({ success: true, item: doc });
});
