const router = require('express').Router();
const c = require('../controllers/brandController');
const { protect, restrictTo } = require('../middleware/auth');

router.get('/', c.list);
router.get('/all', protect, restrictTo('admin'), c.listAll);
router.post('/', protect, restrictTo('admin'), c.create);
router.patch('/:id', protect, restrictTo('admin'), c.update);
router.patch('/:id/toggle', protect, restrictTo('admin'), c.toggle);

module.exports = router;
