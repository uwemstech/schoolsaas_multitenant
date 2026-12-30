const express = require('express');
const router = express.Router();
const resultController = require('../controllers/resultController');
const { authenticate, authorizeRoles } = require('../middleware/authMiddleware');

router.use(authenticate);

// Teachers & Admins enter CA1, CA2, Exam scores
router.post('/scores', authorizeRoles('school_admin', 'teacher'), resultController.enterSubjectScores);

// Only School Admin compiles positions and publishes results
router.post('/publish', authorizeRoles('school_admin'), resultController.publishClassResults);

// E-Checking & Printing Report Card (Admin, Teacher, Student, Linked Parent)
router.get(
  '/report-card/:studentId',
  authorizeRoles('school_admin', 'teacher', 'student', 'parent'),
  resultController.getStudentReportCard
);

module.exports = router;