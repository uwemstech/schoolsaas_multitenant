const express = require('express');
const router = express.Router();
const parentController = require('../controllers/parentController');
const { authenticate, authorizeRoles } = require('../middleware/authMiddleware');

router.use(authenticate);

router.post('/', authorizeRoles('school_admin'), parentController.createParent);
router.post('/link-child', authorizeRoles('school_admin'), parentController.linkChildToParent);
router.get('/my-children', authorizeRoles('parent'), parentController.getMyChildren);
router.get('/', authorizeRoles('school_admin'), parentController.getAllParents);

module.exports = router;