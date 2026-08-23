const cartService = require('../services/cartService');
const asyncHandler = require('../utils/asyncHandler');

exports.get = asyncHandler(async (req, res) => {
  const cart = await cartService.loadCart(req.user._id);
  res.json({ success: true, cart: cartService.buildCartResponse(cart) });
});

exports.add = asyncHandler(async (req, res) => {
  const { productId, quantity } = req.body;
  const cart = await cartService.addItem(req.user._id, productId, quantity);
  res.status(201).json({ success: true, cart: cartService.buildCartResponse(cart) });
});

exports.update = asyncHandler(async (req, res) => {
  const cart = await cartService.updateItem(req.user._id, req.params.itemId, req.body.quantity);
  res.json({ success: true, cart: cartService.buildCartResponse(cart) });
});

exports.remove = asyncHandler(async (req, res) => {
  const cart = await cartService.removeItem(req.user._id, req.params.itemId);
  res.json({ success: true, cart: cartService.buildCartResponse(cart) });
});

exports.clear = asyncHandler(async (req, res) => {
  const cart = await cartService.clear(req.user._id);
  res.json({ success: true, cart: cartService.buildCartResponse(cart) });
});

exports.applyCoupon = asyncHandler(async (req, res) => {
  const cart = await cartService.applyCoupon(req.user._id, req.body.code);
  res.json({ success: true, cart: cartService.buildCartResponse(cart) });
});

exports.removeCoupon = asyncHandler(async (req, res) => {
  const cart = await cartService.removeCoupon(req.user._id);
  res.json({ success: true, cart: cartService.buildCartResponse(cart) });
});
