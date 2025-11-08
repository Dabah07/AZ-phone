const { generateUrl } = require('../hamper/uel')

module.exports = (product) => {
    const image = product.image ? (product.image.startsWith('http') ? product.image : generateUrl(product.image.replaceAll('\\', '/'))) : null
    return {
        id: product._id,
        name: product.name,
        image,
        description: product.description,
        price: product.price,
        quantity: product.quantity,
        category: product.category,
        colors: product.colors,
        sizes: product.sizes,
    }
}