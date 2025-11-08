const Product = require("../models/Product")
const productResouces = require("../resources/productResouces")
const { createProductShema } = require("../validations/productValidations")
const cloudinary = require('cloudinary').v2
const responseHelper = require('../utils/responseHelper')

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
})

exports.getAllProducts = async (req, res, next) => {
    const filters = {}

    if (req.query.category) {
        filters.category = req.query.category
    }
    if (req.query.name) {
        filters.name = { $regex: `.*${req.query.name}.*`, $options: 'i' }
    }
    const sort = {}

    if (req.query.sortBy && req.query.sortDirection) {
        sort[req.query.sortBy] = parseInt(req.query.sortDirection)
    }

    try {
    const products = await Product.find(filters).sort(sort);
    return responseHelper.success(res, 'Products fetched', products.map(product => productResouces(product)))
    } catch (e) {
        next(e)
    }
}

exports.createProduct = async (req, res, next) => {
    try {
        if (!req.file) {
            return responseHelper.error(res, 'The image is required', null, 422)
        }

        const dataUri = `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}`;
        const uploadResult = await cloudinary.uploader.upload(dataUri, { folder: 'products' })

        const product = await Product.create({
            name: req.body.name,
            description: req.body.description,
            price: req.body.price,
            category: req.body.category,
            image: uploadResult.secure_url,
            imagePublicId: uploadResult.public_id,
            quantity: req.body.quantity,
            colors: req.body.colors || [],
            sizes: req.body.sizes || []
        });
        return responseHelper.success(res, 'Product created', productResouces(product), 201)
    } catch (e) {
       next(e)
    }
}

exports.getProduct = async (req, res, next) => {
    try {
    const product = await Product.findById(req.params.id);
    return product ? responseHelper.success(res, 'Product fetched', productResouces(product)) : responseHelper.error(res, 'Product not found.', null, 404)
    } catch (e) {
        next(e);
    }
}
exports.updateProduct = async (req, res, next) => {
    try {
        const product = await Product.findById(req.params.id)

        if (!product) {
            return responseHelper.error(res, 'Product not found', null, 404)
        }

        const updateData = {
            name: req.body.name,
            price: req.body.price,
            description: req.body.description,
            quantity: req.body.quantity,
            category: req.body.category,
            colors: req.body.colors || [],
            sizes: req.body.sizes || []
        };

        if (req.file) {
            // delete existing image on cloudinary if present
            if (product.imagePublicId) {
                try { await cloudinary.uploader.destroy(product.imagePublicId) } catch (err) { console.warn('Cloudinary delete failed', err.message) }
            }

            const dataUri = `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}`;
            const uploadResult = await cloudinary.uploader.upload(dataUri, { folder: 'products' })
            updateData.image = uploadResult.secure_url;
            updateData.imagePublicId = uploadResult.public_id;
        }

    const updatedProduct = await Product.findByIdAndUpdate(req.params.id, updateData, { new: true })

    return responseHelper.success(res, 'Product updated', productResouces(updatedProduct))
    } catch (e) {
        next(e)
    }
}

exports.deleteProduct = async (req, res, next) => {
    try {
        const product = await Product.findById(req.params.id)

        if (!product) {
            return responseHelper.error(res, 'Product not found', null, 404)
        }

        // remove image from cloudinary if present
        if (product.imagePublicId) {
            try { await cloudinary.uploader.destroy(product.imagePublicId) } catch (err) { console.warn('Cloudinary delete failed', err.message) }
        }

    await product.deleteOne()

    return responseHelper.success(res, 'Product deleted successfully')
    } catch (e) {
        next(e)
    }
}