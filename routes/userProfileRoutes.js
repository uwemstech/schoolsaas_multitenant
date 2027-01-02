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
router.get('/students/me', authorizeRoles('student'), userProfileController.getMyStudentDashboard);

const { checkActiveSubscription, checkPlanQuota } = require('../middleware/subscriptionMiddleware');

// Sub-Admin management (enforces max 2 admins on Plan A, max 10 on Plan B)
router.post(
  '/sub-admins',
  authorizeRoles('school_admin'),
  checkActiveSubscription,
  checkPlanQuota('admins'),
  userProfileController.createSubAdmin
);
router.get('/sub-admins', authorizeRoles('school_admin'), async (req, res) => {
  const User = require('../models/User');
  const admins = await User.findAll({
    where: { school_id: req.user.schoolId, role: 'school_admin' },
    attributes: ['id', 'first_name', 'last_name', 'email', 'createdAt'],
  });
  res.json({ admins });
});

module.exports = router;