const router = require('express').Router();
const c = require('../controllers/settingsController');
const { protect, restrictTo } = require('../middleware/auth');

router.get('/', c.get);
router.patch('/', protect, restrictTo('admin'), c.update);

module.exports = router;
