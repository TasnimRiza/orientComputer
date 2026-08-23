const router = require('express').Router();
const c = require('../controllers/categoryController');
const { protect, restrictTo } = require('../middleware/auth');

router.get('/', c.listPublic);
router.get('/all', protect, restrictTo('admin'), c.listAll);
router.get('/:slug', c.getBySlug);
router.post('/', protect, restrictTo('admin'), c.create);
router.patch('/:id', protect, restrictTo('admin'), c.update);
router.patch('/:id/toggle', protect, restrictTo('admin'), c.toggle);

module.exports = router;
