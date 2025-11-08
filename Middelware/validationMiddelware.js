const responseHelper = require('../utils/responseHelper')

module.exports = (schema) => async (req, res, next) => {
    try {
        await schema.validateAsync(req.body, {
            abortEarly: false,
            errors: {
                wrap: {
                    label: ''
                }
            }
        });
        next()
    } catch (err) {
        const errors = err.details.map(detail => ({ name: detail.context.key, message: detail.message }));
        return responseHelper.error(res, 'Validation failed', errors, 422)
    }
}