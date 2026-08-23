const router = require('express').Router();
const c = require('../controllers/authController');
const { protect } = require('../middleware/auth');

router.post('/register', c.register);
router.post('/login', c.login);
router.post('/forgot-password', c.forgotPassword);
router.get('/me', protect, c.me);
router.patch('/me', protect, c.updateProfile);
router.post('/change-password', protect, c.changePassword);

module.exports = router;
