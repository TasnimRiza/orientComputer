const router = require('express').Router();
const c = require('../controllers/couponController');
const { protect, restrictTo } = require('../middleware/auth');

router.post('/validate', c.validate);
router.get('/', protect, restrictTo('admin'), c.list);
router.post('/', protect, restrictTo('admin'), c.create);
router.patch('/:id', protect, restrictTo('admin'), c.update);
router.patch('/:id/toggle', protect, restrictTo('admin'), c.toggle);
router.delete('/:id', protect, restrictTo('admin'), c.remove);

module.exports = router;
