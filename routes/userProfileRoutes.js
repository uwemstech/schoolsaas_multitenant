const express = require('express');
const router = express.Router();
const userProfileController = require('../controllers/userProfileController');
const { authenticate, authorizeRoles } = require('../middleware/authMiddleware');

router.use(authenticate);

// Staff Onboarding
router.post('/staff', authorizeRoles('school_admin'), userProfileController.onboardStaff);
router.get('/staff', authorizeRoles('school_admin'), userProfileController.getAllStaff);

// Student Registration
router.post('/students', authorizeRoles('school_admin'), userProfileController.registerStudent);
router.get('/students', authorizeRoles('school_admin', 'teacher'), userProfileController.getAllStudents);

module.exports = router;