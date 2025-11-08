const express = require('express');
const orderController = require('../controllers/orderController');
const authMiddelware = require('../Middelware/authMiddelware');
const validationMiddelware = require('../Middelware/validationMiddelware');
const { createOrderSchema } = require('../validations/orderValidations');
const validObjectIdMiddleware = require('../Middelware/validObjectIdMiddleware');
const adminMiddelware = require('../Middelware/adminMiddelware');

const router = express.Router();

router.post('/orders', authMiddelware, validationMiddelware(createOrderSchema), orderController.createOrder);
router.get('/orders', authMiddelware, orderController.getUserOrders);
router.get('/orders/:id', authMiddelware, validObjectIdMiddleware, orderController.getOrder);
router.put('/orders/:id/status', authMiddelware, validObjectIdMiddleware, adminMiddelware, orderController.updateOrderStatus);

module.exports = router;
