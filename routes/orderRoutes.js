const router = require('express').Router();
const c = require('../controllers/orderController');
const { protect, softProtect } = require('../middleware/auth');
const { upload, makeUploader } = require('../middleware/upload');

// Guests may create orders; if a token is present, we associate the user
router.post('/', softProtect, c.createOrder);

// Payment screenshot upload (used by manual payments during checkout)
router.post(
  '/upload-screenshot',
  makeUploader('payments'),
  upload.single('screenshot'),
  (req, res) => {
    if (!req.file) return res.status(400).json({ success: false, message: 'File required' });
    res.status(201).json({ success: true, path: `/uploads/payments/${req.file.filename}` });
  }
);

router.post('/track', c.trackOrder);

router.use(protect);
router.get('/mine', c.myOrders);
router.get('/mine/:id', c.myOrder);
router.post('/mine/:id/cancel', c.cancelMyOrder);

router.post('/:orderId/reviews/:productId', c.submitReview);
router.get('/mine/reviews/all', c.myReviews);

module.exports = router;
