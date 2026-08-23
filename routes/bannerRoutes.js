const router = require('express').Router();
const c = require('../controllers/bannerController');
const { protect, restrictTo } = require('../middleware/auth');
const { upload, makeUploader } = require('../middleware/upload');

router.get('/', c.publicList);
router.get('/all', protect, restrictTo('admin'), c.list);
router.post(
  '/',
  protect,
  restrictTo('admin'),
  makeUploader('banners'),
  upload.single('image'),
  c.create
);
router.patch(
  '/:id',
  protect,
  restrictTo('admin'),
  makeUploader('banners'),
  upload.single('image'),
  c.update
);
router.patch('/:id/toggle', protect, restrictTo('admin'), c.toggle);
router.delete('/:id', protect, restrictTo('admin'), c.remove);

module.exports = router;
