const Wishlist = require('../models/Wishlist');
const Product = require('../models/Product');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const cartService = require('../services/cartService');

async function loadWishlist(userId) {
  let w = await Wishlist.findOne({ user: userId }).populate({
    path: 'products',
    select: 'name slug thumbnail images regularPrice salePrice callForPrice stock isActive sku',
  });
  if (!w) w = await Wishlist.create({ user: userId, products: [] });
  return w;
}

exports.get = asyncHandler(async (req, res) => {
  const w = await loadWishlist(req.user._id);
  res.json({ success: true, wishlist: w });
});

exports.add = asyncHandler(async (req, res) => {
  const { productId } = req.body;
  const product = await Product.findById(productId);
  if (!product) throw new ApiError(404, 'Product not found');

  let w = await Wishlist.findOne({ user: req.user._id });
  if (!w) w = await Wishlist.create({ user: req.user._id, products: [] });
  if (!w.products.map(String).includes(String(productId))) {
    w.products.push(productId);
    await w.save();
  }
  const populated = await loadWishlist(req.user._id);
  res.status(201).json({ success: true, wishlist: populated });
});

exports.remove = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const w = await Wishlist.findOne({ user: req.user._id });
  if (!w) return res.json({ success: true });
  w.products = w.products.filter((p) => String(p) !== String(productId));
  await w.save();
  const populated = await loadWishlist(req.user._id);
  res.json({ success: true, wishlist: populated });
});

exports.moveToCart = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  await cartService.addItem(req.user._id, productId, 1);
  const w = await Wishlist.findOne({ user: req.user._id });
  if (w) {
    w.products = w.products.filter((p) => String(p) !== String(productId));
    await w.save();
  }
  const populated = await loadWishlist(req.user._id);
  const cart = await cartService.loadCart(req.user._id);
  res.json({ success: true, wishlist: populated, cart: cartService.buildCartResponse(cart) });
});
