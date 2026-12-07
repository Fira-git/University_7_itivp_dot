const User = require('./User');
const Assignment = require('./Assignment');
const Course = require('./Course');
const Comment = require('./Comment');

// Связь: студент -> выданные задания (1:N)
User.hasMany(Assignment, { foreignKey: 'studentId', as: 'tasks' });
Assignment.belongsTo(User, { foreignKey: 'studentId', as: 'student' });

// Связь: преподаватель -> созданные задания (1:N)
User.hasMany(Assignment, { foreignKey: 'teacherId', as: 'givenTasks' });
Assignment.belongsTo(User, { foreignKey: 'teacherId', as: 'teacher' });

// Связь: преподаватель -> учебные дисциплины (1:N)
User.hasMany(Course, { foreignKey: 'teacherId', as: 'courses' });
Course.belongsTo(User, { foreignKey: 'teacherId', as: 'teacher' });

// Связь: дисциплина -> задания (1:N)
Course.hasMany(Assignment, { foreignKey: 'courseId', as: 'assignments', onDelete: 'SET NULL' });
Assignment.belongsTo(Course, { foreignKey: 'courseId', as: 'course', onDelete: 'SET NULL' });

// Связь: задание -> комментарии (1:N)
Assignment.hasMany(Comment, { foreignKey: 'assignmentId', as: 'comments', onDelete: 'CASCADE' });
Comment.belongsTo(Assignment, { foreignKey: 'assignmentId', as: 'assignment', onDelete: 'CASCADE' });

// Связь: пользователь -> комментарии (1:N)
User.hasMany(Comment, { foreignKey: 'authorId', as: 'comments', onDelete: 'CASCADE' });
Comment.belongsTo(User, { foreignKey: 'authorId', as: 'author', onDelete: 'CASCADE' });

module.exports = { User, Assignment, Course, Comment };