const joi = require('joi')

exports.loginSchema = joi.object({
    email: joi.string().email().required(),
        password: joi.string().min(8).required()
})

exports.forgotPasswordSchema = joi.object({
    email: joi.string().email().required()
});

exports.resetPasswordSchema = joi.object({
    token: joi.string().required(),
    password: joi.string().min(8).required()
});
