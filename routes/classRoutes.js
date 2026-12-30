const express = require('express');
const router = express.Router();
const classController = require('../controllers/classController');
const { authenticate, authorizeRoles } = require('../middleware/authMiddleware');

router.use(authenticate);

// Class Levels & Arms
router.post('/levels', authorizeRoles('school_admin'), classController.createClassLevel);
router.post('/arms', authorizeRoles('school_admin'), classController.createClassArm);
router.get('/', classController.getClasses);

// Student Enrollment & Class Roster
router.post('/enroll', authorizeRoles('school_admin'), classController.enrollStudent);
router.get('/arms/:classArmId/students', authorizeRoles('school_admin', 'teacher'), classController.getStudentsInClassArm);

// Subject & Teacher Assignment
router.post('/assign-subject', authorizeRoles('school_admin'), classController.assignSubjectToClass);
router.get('/arms/:classArmId/subjects', authorizeRoles('school_admin', 'teacher'), classController.getClassSubjects);

module.exports = router;