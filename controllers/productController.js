const Product = require('../models/Product');
const Category = require('../models/Category');
const Brand = require('../models/Brand');
const Review = require('../models/Review');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const SORT_MAP = {
  price_asc: { salePrice: 1, regularPrice: 1 },
  price_desc: { regularPrice: -1 },
  name_asc: { name: 1 },
  name_desc: { name: -1 },
  newest: { createdAt: -1 },
  popularity: { salesCount: -1, viewCount: -1 },
  featured: { isFeatured: -1, createdAt: -1 },
};

function buildFilters(query) {
  const filter = { isActive: true };

  if (query.category) filter.category = query.category;
  if (query.subcategory) filter.subcategory = query.subcategory;
  if (query.brand) {
    filter.brand = Array.isArray(query.brand) ? { $in: query.brand } : query.brand;
  }
  if (query.featured === 'true') filter.isFeatured = true;
  if (query.newArrival === 'true') filter.isNewArrival = true;
  if (query.specialOffer === 'true') filter.isSpecialOffer = true;
  if (query.popular === 'true') filter.isPopular = true;

  if (query.inStock === 'true') filter.stock = { $gt: 0 };
  if (query.inStock === 'false') filter.stock = { $lte: 0 };

  if (query.minPrice || query.maxPrice) {
    const priceFilter = {};
    if (query.minPrice) priceFilter.$gte = Number(query.minPrice);
    if (query.maxPrice) priceFilter.$lte = Number(query.maxPrice);
    filter.regularPrice = priceFilter;
  }

  if (query.search) {
    const s = String(query.search).trim();
    const rx = new RegExp(s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [
      { name: rx },
      { model: rx },
      { sku: rx },
      { shortDescription: rx },
    ];
  }

  return filter;
}

exports.list = asyncHandler(async (req, res) => {
  // Resolve category/brand slugs to ids if provided as slugs
  const q = { ...req.query };
  if (q.categorySlug) {
    const cat = await Category.findOne({ slug: q.categorySlug });
    if (cat) q.category = cat._id;
  }
  if (q.subcategorySlug) {
    const sub = await Category.findOne({ slug: q.subcategorySlug });
    if (sub) q.subcategory = sub._id;
  }
  if (q.brandSlug) {
    const brand = await Brand.findOne({ slug: q.brandSlug });
    if (brand) q.brand = brand._id;
  }

  const filter = buildFilters(q);
  const sort = SORT_MAP[q.sort] || SORT_MAP.newest;

  const page = Math.max(parseInt(q.page || '1', 10), 1);
  const limit = Math.min(Math.max(parseInt(q.limit || '20', 10), 1), 100);
  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    Product.find(filter)
      .populate('category', 'name slug')
      .populate('subcategory', 'name slug')
      .populate('brand', 'name slug')
      .sort(sort)
      .skip(skip)
      .limit(limit),
    Product.countDocuments(filter),
  ]);

  res.json({
    success: true,
    items,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) || 1 },
  });
});

exports.getById = asyncHandler(async (req, res) => {
  const idOrSlug = req.params.id;
  const query = idOrSlug.match(/^[0-9a-fA-F]{24}$/) ? { _id: idOrSlug } : { slug: idOrSlug };
  const product = await Product.findOne(query)
    .populate('category', 'name slug')
    .populate('subcategory', 'name slug')
    .populate('brand', 'name slug');
  if (!product) throw new ApiError(404, 'Product not found');

  // Fire and forget view increment (no await necessary for response)
  Product.updateOne({ _id: product._id }, { $inc: { viewCount: 1 } }).catch(() => {});

  const related = await Product.find({
    _id: { $ne: product._id },
    category: product.category?._id,
    isActive: true,
  })
    .limit(8)
    .select('name slug thumbnail images regularPrice salePrice callForPrice stock');

  const reviews = await Review.find({ product: product._id, isApproved: true })
    .populate('user', 'name')
    .sort({ createdAt: -1 })
    .limit(20);

  res.json({ success: true, product, related, reviews });
});

exports.create = asyncHandler(async (req, res) => {
  const doc = await Product.create(req.body);
  res.status(201).json({ success: true, item: doc });
});

exports.update = asyncHandler(async (req, res) => {
  const doc = await Product.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!doc) throw new ApiError(404, 'Product not found');
  res.json({ success: true, item: doc });
});

exports.toggleStatus = asyncHandler(async (req, res) => {
  const doc = await Product.findById(req.params.id);
  if (!doc) throw new ApiError(404, 'Product not found');
  doc.isActive = !doc.isActive;
  await doc.save();
  res.json({ success: true, item: doc });
});

exports.uploadImages = asyncHandler(async (req, res) => {
  const doc = await Product.findById(req.params.id);
  if (!doc) throw new ApiError(404, 'Product not found');
  const files = req.files || [];
  const paths = files.map((f) => `/uploads/products/${f.filename}`);
  doc.images = [...(doc.images || []), ...paths];
  if (!doc.thumbnail && paths.length) doc.thumbnail = paths[0];
  await doc.save();
  res.json({ success: true, item: doc });
});
