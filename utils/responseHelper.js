// Helper to standardize API responses: { success, message, data }
module.exports = {
  success: (res, message = 'OK', data = null, status = 200) => {
    return res.status(status).json({ success: true, message, data });
  },
  error: (res, message = 'Error', data = null, status = 400) => {
    return res.status(status).json({ success: false, message, data });
  },
  build: (success, message = '', data = null) => ({ success, message, data })
}
