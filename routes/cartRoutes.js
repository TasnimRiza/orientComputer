const router = require('express').Router();
const c = require('../controllers/cartController');
const { protect } = require('../middleware/auth');

router.use(protect);
router.get('/', c.get);
router.post('/', c.add);
router.put('/:itemId', c.update);
router.delete('/:itemId', c.remove);
router.delete('/', c.clear);
router.post('/coupon', c.applyCoupon);
router.delete('/coupon', c.removeCoupon);

module.exports = router;
