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

// Валидация создания задания (поддержка как одиночного studentId, так и массового studentIds + deadline)
const assignmentCreateSchema = Joi.object({
  title: Joi.string().min(3).max(150).required().messages({
    'string.min': 'Название задания должно быть не короче 3 символов',
    'any.required': 'Название задания обязательно'
  }),
  description: Joi.string().allow('', null).optional(),
  studentId: Joi.number().integer().optional(),
  studentIds: Joi.alternatives().try(Joi.string(), Joi.array()).optional(),
  deadline: Joi.string().allow('', null).optional(),
  status: Joi.string().valid(...STATUS_VALUES).optional(),
  grade: Joi.number().integer().min(0).max(100).optional()
});

// Валидация проверки задания (без возможности менять title и description)
const assignmentUpdateSchema = Joi.object({
  status: Joi.string().valid(...STATUS_VALUES).optional(),
  grade: Joi.number().integer().min(0).max(100).allow(null, '').optional(),
  feedback: Joi.string().allow('', null).optional()
});

const validateRegister = (req, res, next) => {
  const { error } = registerSchema.validate(req.body);
  if (error) {
    return res.status(400).json({ error: error.details[0].message });
  }
  next();
};

const validateAssignmentCreate = (req, res, next) => {
  const { error } = assignmentCreateSchema.validate(req.body);
  if (error) {
    return res.status(400).json({ error: error.details[0].message });
  }
  next();
};

const validateAssignmentUpdate = (req, res, next) => {
  const { error } = assignmentUpdateSchema.validate(req.body);
  if (error) {
    return res.status(400).json({ error: error.details[0].message });
  }
  next();
};

module.exports = {
  validateRegister,
  validateAssignmentCreate,
  validateAssignmentUpdate
};