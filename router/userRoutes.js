const express = require('express')
const userController = require('../controllers/userController')
const validationMiddelwar = require('../Middelware/validationMiddelware')
const authMiddelware = require('../Middelware/authMiddelware')
const { loginSchema, forgotPasswordSchema, resetPasswordSchema } = require('../validations/authValidation')
const router = express.Router()

router.post('/register', userController.register)
router.post('/login', validationMiddelwar(loginSchema), userController.login)
router.post('/forgot-password', validationMiddelwar(forgotPasswordSchema), userController.forgotPassword)
router.post('/reset-password', validationMiddelwar(resetPasswordSchema), userController.resetPassword)
router.get('/account', authMiddelware, userController.account)

module.exports = router

