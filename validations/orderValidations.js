const joi = require('joi');

exports.createOrderSchema = joi.object({
  items: joi.array().items(
    joi.object({
      product: joi.string().required(),
      quantity: joi.number().integer().min(1).required()
    })
  ).min(1).required(),
  address: joi.string().required(),
  paymentMethod: joi.string().optional()
});
