const Cart = require('../models/Cart');
const Product = require('../models/Product');
const Order = require('../models/Order');
const InventoryAdjustment = require('../models/InventoryAdjustment');
const responseHelper = require('../utils/responseHelper');

exports.getCart = async (req, res, next) => {
  try {
    let cart = await Cart.findOne({ user: req.user._id }).populate('items.product');
    if (!cart) {
      cart = await Cart.create({ user: req.user._id, items: [] });
    }
    // compute subtotal
    const subtotal = cart.items.reduce((sum, it) => {
      const price = it.product && it.product.price ? it.product.price : 0;
      return sum + price * it.quantity;
    }, 0);

  return responseHelper.success(res, 'Cart fetched', { cart, summary: { subtotal } })
  } catch (err) {
    next(err);
  }
};

exports.addItem = async (req, res, next) => {
  try {
    const { product: productId, quantity } = req.body;
    const product = await Product.findById(productId);
  if (!product) return responseHelper.error(res, 'Product not found', null, 404);
    // check stock availability
    const qtyToAdd = Number(quantity);
  if (qtyToAdd < 1) return responseHelper.error(res, 'Quantity must be at least 1', null, 422);

    let cart = await Cart.findOne({ user: req.user._id });
    if (!cart) cart = await Cart.create({ user: req.user._id, items: [] });
    const existing = cart.items.find(i => i.product.toString() === productId.toString());
    const existingQty = existing ? existing.quantity : 0;
    if (existingQty + qtyToAdd > product.quantity) {
      return responseHelper.error(res, `Not enough stock. Available: ${product.quantity - existingQty}`, null, 400);
    }

    if (existing) {
      existing.quantity += qtyToAdd;
    } else {
      cart.items.push({ product: product._id, quantity: qtyToAdd });
    }

  await cart.save();
  await cart.populate('items.product');
  return responseHelper.success(res, 'Item added to cart', cart);
  } catch (err) {
    next(err);
  }
};

exports.updateItem = async (req, res, next) => {
  try {
    const { id } = req.params; // cart item id (product id)
    const { quantity } = req.body;

    const cart = await Cart.findOne({ user: req.user._id });
  if (!cart) return responseHelper.error(res, 'Cart not found', null, 404);

    const item = cart.items.find(i => i.product.toString() === id.toString());
  if (!item) return responseHelper.error(res, 'Item not found in cart', null, 404);

    const product = await Product.findById(id);
  if (!product) return responseHelper.error(res, 'Product not found', null, 404);

    const qty = Number(quantity);
  if (qty < 1) return responseHelper.error(res, 'Quantity must be at least 1', null, 422);
  if (qty > product.quantity) return responseHelper.error(res, `Not enough stock. Available: ${product.quantity}`, null, 400);

    item.quantity = qty;
  await cart.save();
  await cart.populate('items.product');
  return responseHelper.success(res, 'Cart updated', cart);
  } catch (err) {
    next(err);
  }
};

exports.removeItem = async (req, res, next) => {
  try {
    const { id } = req.params; // product id
    const cart = await Cart.findOne({ user: req.user._id });
  if (!cart) return responseHelper.error(res, 'Cart not found', null, 404);

    cart.items = cart.items.filter(i => i.product.toString() !== id.toString());
  await cart.save();
  await cart.populate('items.product');
  return responseHelper.success(res, 'Item removed', cart);
  } catch (err) {
    next(err);
  }
};

exports.clearCart = async (req, res, next) => {
  try {
    const cart = await Cart.findOne({ user: req.user._id });
    if (cart) {
      cart.items = [];
      await cart.save();
    }
    return responseHelper.success(res, 'Cart cleared');
  } catch (err) {
    next(err);
  }
};

exports.checkout = async (req, res, next) => {
  const session = await Order.startSession();
  try {
    session.startTransaction();

    const cart = await Cart.findOne({ user: req.user._id }).session(session);
    if (!cart || cart.items.length === 0) {
      await session.abortTransaction();
      session.endSession();
      return responseHelper.error(res, 'Cart is empty', null, 400);
    }

    // build order items and compute total, validating stock inside transaction
    const builtItems = [];
    let total = 0;
    for (const it of cart.items) {
      const product = await Product.findById(it.product._id || it.product).session(session);
      if (!product) {
        await session.abortTransaction();
        session.endSession();
        return responseHelper.error(res, `Product not found: ${it.product}`, null, 404);
      }
      const qty = Number(it.quantity);
      const price = product.price || 0;
      // check stock availability at checkout
      if (qty > product.quantity) {
        await session.abortTransaction();
        session.endSession();
        return responseHelper.error(res, `Not enough stock for ${product.name}. Available: ${product.quantity}`, null, 400);
      }
      builtItems.push({ product: product._id, name: product.name, price, quantity: qty });
      total += price * qty;
    }

    const order = new Order({
      user: req.user._id,
      items: builtItems,
      total,
      address: req.body.address || req.user.address || 'No address provided',
      paymentMethod: req.body.paymentMethod || 'cod'
    });
    await order.save({ session });

    // reduce stock for each product, log inventory adjustments and clear cart
    for (const it of cart.items) {
      const product = await Product.findById(it.product._id || it.product).session(session);
        if (product) {
        const previous = product.quantity;
        product.quantity = Math.max(0, product.quantity - Number(it.quantity));
        await product.save({ session });

        const adj = new InventoryAdjustment({
          product: product._id,
          change: -Number(it.quantity),
          reason: 'checkout',
          order: order._id,
          previousQuantity: previous,
          newQuantity: product.quantity,
          createdBy: req.user._id
        });
        await adj.save({ session });
  }
    }

    // clear cart and save
    cart.items = [];
    await cart.save({ session });

    await session.commitTransaction();
    session.endSession();

    return responseHelper.success(res, 'Order created', order, 201);
  } catch (err) {
    await session.abortTransaction();
    session.endSession();
    next(err);
  }
};

// GET /cart/summary
exports.getSummary = async (req, res, next) => {
  try {
    const cart = await Cart.findOne({ user: req.user._id }).populate('items.product');
  if (!cart) return responseHelper.success(res, 'Cart summary', { subtotal: 0, shipping: 0, discounts: 0, total: 0 });
    const subtotal = cart.items.reduce((sum, it) => {
      const price = it.product && it.product.price ? it.product.price : 0;
      return sum + price * it.quantity;
    }, 0);
    const shipping = 0; // placeholder: integrate shipping calc later
    const discounts = 0; // placeholder: support coupons later
    const total = subtotal + shipping - discounts;
  return responseHelper.success(res, 'Cart summary', { subtotal, shipping, discounts, total });
  } catch (err) {
    next(err);
  }
};
