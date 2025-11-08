const mongoose = require('mongoose');

const InventoryAdjustmentSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  change: { type: Number, required: true }, // negative for decrement, positive for increment
  reason: { type: String },
  order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
  previousQuantity: { type: Number },
  newQuantity: { type: Number },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

module.exports = mongoose.model('InventoryAdjustment', InventoryAdjustmentSchema);
