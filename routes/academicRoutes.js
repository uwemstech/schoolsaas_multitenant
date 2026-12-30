const express = require('express');
const router = express.Router();
const academicController = require('../controllers/academicController');
const { authenticate, authorizeRoles } = require('../middleware/authMiddleware');

// All routes require a valid JWT
router.use(authenticate);

// Sessions
router.post('/sessions', authorizeRoles('school_admin'), academicController.createSession);
router.get('/sessions', academicController.getSessions);

// Terms
router.post('/terms', authorizeRoles('school_admin'), academicController.createTerm);

// Subjects
router.post('/subjects', authorizeRoles('school_admin'), academicController.createSubject);
router.get('/subjects', academicController.getSubjects);

module.exports = router;