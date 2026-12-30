const express = require('express');
const router = express.Router();
const billingController = require('../controllers/billingController');
const { authenticate, authorizeRoles } = require('../middleware/authMiddleware');

router.use(authenticate);

router.post('/fee-structures', authorizeRoles('school_admin'), billingController.createFeeStructure);
router.post('/invoices/generate', authorizeRoles('school_admin'), billingController.generateStudentInvoice);
router.post('/payments', authorizeRoles('school_admin'), billingController.recordPayment);
router.get('/invoices', authorizeRoles('school_admin', 'parent'), billingController.getInvoices);

module.exports = router;