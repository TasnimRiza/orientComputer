const router = require('express').Router();
const c = require('../controllers/wishlistController');
const { protect } = require('../middleware/auth');

router.use(protect);
router.get('/', c.get);
router.post('/', c.add);
router.delete('/:productId', c.remove);
router.post('/:productId/move-to-cart', c.moveToCart);

module.exports = router;
