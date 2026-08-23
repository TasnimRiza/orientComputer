const router = require('express').Router();
const c = require('../controllers/productController');
const { protect, restrictTo } = require('../middleware/auth');
const { upload, makeUploader } = require('../middleware/upload');

router.get('/', c.list);
router.get('/:id', c.getById);

router.post('/', protect, restrictTo('admin'), c.create);
router.patch('/:id', protect, restrictTo('admin'), c.update);
router.patch('/:id/toggle', protect, restrictTo('admin'), c.toggleStatus);
router.post(
  '/:id/images',
  protect,
  restrictTo('admin'),
  makeUploader('products'),
  upload.array('images', 8),
  c.uploadImages
);

module.exports = router;
