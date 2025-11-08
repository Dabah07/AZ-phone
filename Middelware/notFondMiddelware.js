const responseHelper = require('../utils/responseHelper')

module.exports = (req, res) => {
    return responseHelper.error(res, 'Not found', null, 404)
}