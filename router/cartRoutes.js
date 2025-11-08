const express = require('express');
const cartController = require('../controllers/cartController');
const authMiddelware = require('../Middelware/authMiddelware');
const validationMiddelware = require('../Middelware/validationMiddelware');
const { addItemSchema, updateItemSchema } = require('../validations/cartValidations');

const router = express.Router();

router.get('/cart', authMiddelware, cartController.getCart);
router.get('/cart/summary', authMiddelware, cartController.getSummary);
router.post('/cart', authMiddelware, validationMiddelware(addItemSchema), cartController.addItem);
router.put('/cart/:id', authMiddelware, validationMiddelware(updateItemSchema), cartController.updateItem);
router.delete('/cart/:id', authMiddelware, cartController.removeItem);
router.delete('/cart', authMiddelware, cartController.clearCart);
router.post('/cart/checkout', authMiddelware, cartController.checkout);

module.exports = router;
