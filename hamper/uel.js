exports.generateUrl = (path) => {
    const protocol = process.env.PROTOCOL || 'http';
    const host = process.env.HOST || 'localhost';
    const port = process.env.PORT || '3000';
    // images are served from /public
    return `${protocol}://${host}:${port}/public/${path}`
}