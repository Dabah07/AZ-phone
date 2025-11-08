const Order = require('../models/Order');
const Product = require('../models/Product');
const InventoryAdjustment = require('../models/InventoryAdjustment');
const responseHelper = require('../utils/responseHelper')

exports.createOrder = async (req, res, next) => {
  const session = await Order.startSession();
  try {
    session.startTransaction();
    const { items, address, paymentMethod } = req.body;

    // Build items snapshot and compute total, validating stock inside the transaction
    const builtItems = [];
    let total = 0;

    for (const it of items) {
      const product = await Product.findById(it.product).session(session);
      if (!product) {
        await session.abortTransaction();
        session.endSession();
        return responseHelper.error(res, `Product not found: ${it.product}`, null, 404)
      }

      const price = product.price || 0;
      const qty = parseInt(it.quantity, 10) || 0;

      if (qty <= 0) {
        await session.abortTransaction();
        session.endSession();
        return responseHelper.error(res, `Invalid quantity for product ${product._id}`, null, 422)
      }
      if (product.quantity < qty) {
        await session.abortTransaction();
        session.endSession();
        return responseHelper.error(res, `Insufficient stock for product ${product._id}`, null, 422)
      }

      builtItems.push({ product: product._id, name: product.name, price, quantity: qty });
      total += price * qty;
    }

    // create order within transaction
    const order = new Order({
      user: req.user._id,
      items: builtItems,
      total,
      address,
      paymentMethod
    });
    await order.save({ session });

    // decrement stock and log inventory adjustments inside transaction
    for (const it of builtItems) {
      const product = await Product.findById(it.product).session(session);
      if (!product) continue; // should not happen because we validated earlier
      const previous = product.quantity;
      product.quantity = Math.max(0, product.quantity - it.quantity);
      await product.save({ session });

      const adj = new InventoryAdjustment({
        product: product._id,
        change: -it.quantity,
        reason: 'order_created',
        order: order._id,
        previousQuantity: previous,
        newQuantity: product.quantity,
        createdBy: req.user._id
      });
      await adj.save({ session });
    }

    await session.commitTransaction();
    session.endSession();
    return responseHelper.success(res, 'Order created', order, 201)
  } catch (err) {
    await session.abortTransaction();
    session.endSession();
    next(err);
  }
};

exports.getUserOrders = async (req, res, next) => {
  try {
    const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
    return responseHelper.success(res, 'Orders fetched', orders)
  } catch (err) {
    next(err);
  }
};

exports.getOrder = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id).populate('items.product');
    if (!order) return responseHelper.error(res, 'Order not found', null, 404)
    if (order.user.toString() !== req.user._id.toString()) return responseHelper.error(res, 'Forbidden', null, 403)
    return responseHelper.success(res, 'Order fetched', order)
  } catch (err) {
    next(err);
  }
};

exports.updateOrderStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const allowed = ['pending', 'paid', 'shipped', 'delivered', 'cancelled'];
    if (!allowed.includes(status)) return responseHelper.error(res, 'Invalid status', null, 422)

    const order = await Order.findById(req.params.id);
    if (!order) return responseHelper.error(res, 'Order not found', null, 404)

    order.status = status;
    await order.save();
    return responseHelper.success(res, 'Order status updated', order)
  } catch (err) {
    next(err);
  }
};
