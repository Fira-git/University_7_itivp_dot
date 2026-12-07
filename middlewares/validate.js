const Joi = require('joi');

const STATUS_VALUES = ['Выдано', 'Отправлено на оценку', 'На доработке', 'Оценено'];

const registerSchema = Joi.object({
  email: Joi.string().email().required().messages({
    'string.email': 'Введите корректный email',
    'any.required': 'Email обязателен'
  }),
  password: Joi.string()
    .min(8)
    .pattern(new RegExp('(?=.*[0-9])(?=.*[!@#$%^&*])'))
    .required()
    .messages({
      'string.pattern.base': 'Пароль должен содержать минимум 1 цифру и 1 спецсимвол (!@#$%^&*)',
      'string.min': 'Пароль должен быть не короче 8 символов',
      'any.required': 'Пароль обязателен'
    }),
  role: Joi.string().valid('user', 'moderator').optional(),
  group: Joi.string().max(50).allow('', null).optional(),
  inviteCode: Joi.string().max(100).allow('', null).optional()
});

const assignmentCreateSchema = Joi.object({
  title: Joi.string().min(3).max(150).required().messages({
    'string.min': 'Название задания должно быть не короче 3 символов',
    'any.required': 'Название задания обязательно'
  }),
  description: Joi.string().allow('', null).optional(),
  studentId: Joi.number().integer().optional(),
  studentIds: Joi.alternatives().try(Joi.string(), Joi.array()).optional(),
  courseId: Joi.number().integer().allow('', null).optional(),
  deadline: Joi.string().allow('', null).optional(),
  status: Joi.string().valid(...STATUS_VALUES).optional(),
  grade: Joi.number().integer().min(0).max(100).optional()
});

const assignmentUpdateSchema = Joi.object({
  status: Joi.string().valid(...STATUS_VALUES).optional(),
  grade: Joi.number().integer().min(0).max(100).allow(null, '').optional(),
  feedback: Joi.string().allow('', null).optional()
});

const courseSchema = Joi.object({
  name: Joi.string().min(2).max(150).required().messages({
    'string.min': 'Название дисциплины должно содержать минимум 2 символа',
    'any.required': 'Название дисциплины обязательно'
  }),
  code: Joi.string().max(30).allow('', null).optional(),
  description: Joi.string().max(1000).allow('', null).optional()
});

const commentCreateSchema = Joi.object({
  assignmentId: Joi.number().integer().required().messages({
    'any.required': 'Укажите идентификатор задания'
  }),
  content: Joi.string().trim().min(1).max(2000).required().messages({
    'string.empty': 'Текст комментария не может быть пустым',
    'any.required': 'Текст комментария обязателен'
  })
});

const commentUpdateSchema = Joi.object({
  content: Joi.string().trim().min(1).max(2000).required().messages({
    'string.empty': 'Текст комментария не может быть пустым',
    'any.required': 'Текст комментария обязателен'
  })
});

const makeValidator = (schema) => (req, res, next) => {
  const { error } = schema.validate(req.body);
  if (error) {
    return res.status(400).json({ error: error.details[0].message });
  }
  next();
};

module.exports = {
  validateRegister: makeValidator(registerSchema),
  validateAssignmentCreate: makeValidator(assignmentCreateSchema),
  validateAssignmentUpdate: makeValidator(assignmentUpdateSchema),
  validateCourse: makeValidator(courseSchema),
  validateCommentCreate: makeValidator(commentCreateSchema),
  validateCommentUpdate: makeValidator(commentUpdateSchema)
};