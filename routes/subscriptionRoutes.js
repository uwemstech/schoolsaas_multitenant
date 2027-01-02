const express = require('express');
const router = express.Router();
const subController = require('../controllers/subscriptionController');
const { authenticate, authorizeRoles } = require('../middleware/authMiddleware');

router.get('/plans', subController.getPlans);
router.get('/my-subscription', authenticate, authorizeRoles('school_admin'), subController.getMySubscription);
router.post('/verify-paystack', authenticate, authorizeRoles('school_admin'), subController.verifyPaystackPayment);
router.post('/bank-transfer', authenticate, authorizeRoles('school_admin'), subController.submitBankTransferProof);
router.get('/platform/overview', authenticate, authorizeRoles('platform_owner'), subController.getPlatformOverview);
router.post('/platform/payments/:paymentId/review', authenticate, authorizeRoles('platform_owner'), subController.reviewBankTransfer);

module.exports = router;