const express = require('express');
const router = express.Router();
const commentController = require('../controllers/commentController');
const { verifyToken } = require('../middlewares/authMiddleware');
const { validateCommentCreate, validateCommentUpdate } = require('../middlewares/validate');

router.use(verifyToken);

router.get('/assignment/:assignmentId', commentController.getCommentsByAssignment);
router.post('/', validateCommentCreate, commentController.createComment);
router.put('/:id', validateCommentUpdate, commentController.updateComment);
router.delete('/:id', commentController.deleteComment);

module.exports = router;