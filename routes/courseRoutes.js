const express = require('express');
const router = express.Router();
const courseController = require('../controllers/courseController');
const { verifyToken, roleGuard } = require('../middlewares/authMiddleware');
const { validateCourse } = require('../middlewares/validate');

router.use(verifyToken);

router.get('/', courseController.getCourses);
router.get('/:id', courseController.getCourseById);
router.post('/', roleGuard(['moderator', 'admin']), validateCourse, courseController.createCourse);
router.put('/:id', roleGuard(['moderator', 'admin']), validateCourse, courseController.updateCourse);
router.delete('/:id', roleGuard(['moderator', 'admin']), courseController.deleteCourse);

module.exports = router;