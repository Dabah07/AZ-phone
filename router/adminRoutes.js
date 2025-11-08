const express = require('express');
const adminController = require('../controllers/adminController');

const router = express.Router();

// Protected by ADMIN_SECRET (header: x-admin-secret or body.secret)
router.post('/admin/make-admin', adminController.makeAdmin);

module.exports = router;
