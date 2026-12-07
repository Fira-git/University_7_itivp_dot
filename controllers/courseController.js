const { Course, User } = require('../models');

// Получение списка всех дисциплин
exports.getCourses = async (req, res) => {
  try {
    const courses = await Course.findAll({
      include: [{ model: User, as: 'teacher', attributes: ['id', 'email'] }],
      order: [['createdAt', 'DESC']]
    });
    return res.status(200).json(courses);
  } catch (error) {
    console.error('Ошибка получения дисциплин:', error);
    return res.status(500).json({ error: 'Ошибка сервера при получении дисциплин' });
  }
};

// Получение одной дисциплины по ID
exports.getCourseById = async (req, res) => {
  try {
    const course = await Course.findByPk(req.params.id, {
      include: [{ model: User, as: 'teacher', attributes: ['id', 'email'] }]
    });
    if (!course) {
      return res.status(404).json({ error: 'Дисциплина не найдена' });
    }
    return res.status(200).json(course);
  } catch (error) {
    console.error('Ошибка получения дисциплины:', error);
    return res.status(500).json({ error: 'Ошибка сервера' });
  }
};

// Создание новой дисциплины (преподаватель / администратор)
exports.createCourse = async (req, res) => {
  try {
    const { name, code, description } = req.body;
    const course = await Course.create({
      name: name.trim(),
      code: code ? code.trim() : null,
      description: description ? description.trim() : null,
      teacherId: req.user.id
    });

    const created = await Course.findByPk(course.id, {
      include: [{ model: User, as: 'teacher', attributes: ['id', 'email'] }]
    });
    return res.status(201).json(created);
  } catch (error) {
    console.error('Ошибка создания дисциплины:', error);
    return res.status(500).json({ error: 'Ошибка сервера при создании дисциплины' });
  }
};

// Редактирование дисциплины
exports.updateCourse = async (req, res) => {
  try {
    const { name, code, description } = req.body;
    const course = await Course.findByPk(req.params.id);

    if (!course) {
      return res.status(404).json({ error: 'Дисциплина не найдена' });
    }

    course.name = name.trim();
    course.code = code !== undefined ? (code ? code.trim() : null) : course.code;
    course.description =
      description !== undefined ? (description ? description.trim() : null) : course.description;

    await course.save();

    const updated = await Course.findByPk(course.id, {
      include: [{ model: User, as: 'teacher', attributes: ['id', 'email'] }]
    });
    return res.status(200).json(updated);
  } catch (error) {
    console.error('Ошибка обновления дисциплины:', error);
    return res.status(500).json({ error: 'Ошибка сервера при обновлении дисциплины' });
  }
};

// Удаление дисциплины
exports.deleteCourse = async (req, res) => {
  try {
    const course = await Course.findByPk(req.params.id);
    if (!course) {
      return res.status(404).json({ error: 'Дисциплина не найдена' });
    }

    await course.destroy();
    return res.status(200).json({ message: 'Дисциплина успешно удалена' });
  } catch (error) {
    console.error('Ошибка удаления дисциплины:', error);
    return res.status(500).json({ error: 'Ошибка сервера при удалении дисциплины' });
  }
};