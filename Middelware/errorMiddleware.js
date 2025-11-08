const responseHelper = require('../utils/responseHelper')

module.exports = (err, req, res, next) => {
    console.error(err);
    // In production hide details
    return responseHelper.error(res, 'Server error', null, 500)
}