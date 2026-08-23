const router = require('express').Router();
const c = require('../controllers/adminController');
const { protect, restrictTo } = require('../middleware/auth');

router.use(protect, restrictTo('admin'));

router.get('/dashboard', c.dashboard);

router.get('/orders', c.listOrders);
router.get('/orders/:id', c.getOrder);
router.patch('/orders/:id/status', c.updateOrderStatus);
router.patch('/orders/:id/payment', c.verifyPayment);
router.patch('/orders/:id/delivery', c.updateDeliveryStatus);
router.patch('/orders/:id/note', c.addInternalNote);
router.delete('/orders/:id', c.deleteOrder);

router.get('/customers', c.listCustomers);
router.patch('/customers/:id/toggle', c.toggleCustomer);

router.get('/reviews', c.listReviews);
router.patch('/reviews/:id/toggle', c.toggleReview);
router.delete('/reviews/:id', c.deleteReview);

module.exports = router;
