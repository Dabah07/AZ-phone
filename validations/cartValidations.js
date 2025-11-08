const joi = require('joi');

exports.addItemSchema = joi.object({
  product: joi.string().required(),
  quantity: joi.number().integer().min(1).required()
});

exports.updateItemSchema = joi.object({
  quantity: joi.number().integer().min(1).required()
});
