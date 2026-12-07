const { Comment, Assignment, User } = require('../models');

// Получение комментариев к конкретному заданию
exports.getCommentsByAssignment = async (req, res) => {
  try {
    const { assignmentId } = req.params;
    const assignment = await Assignment.findByPk(assignmentId);

    if (!assignment) {
      return res.status(404).json({ error: 'Задание не найдено' });
    }

    if (req.user.role === 'user' && Number(assignment.studentId) !== Number(req.user.id)) {
      return res.status(403).json({ error: 'Нет доступа к комментариям чужого задания' });
    }

    const comments = await Comment.findAll({
      where: { assignmentId },
      include: [{ model: User, as: 'author', attributes: ['id', 'email', 'role'] }],
      order: [['createdAt', 'ASC']]
    });

    return res.status(200).json(comments);
  } catch (error) {
    console.error('Ошибка получения комментариев:', error);
    return res.status(500).json({ error: 'Ошибка сервера при получении комментариев' });
  }
};

// Добавление комментария к заданию
exports.createComment = async (req, res) => {
  try {
    const { assignmentId, content } = req.body;
    const assignment = await Assignment.findByPk(assignmentId);

    if (!assignment) {
      return res.status(404).json({ error: 'Задание не найдено' });
    }

    if (req.user.role === 'user' && Number(assignment.studentId) !== Number(req.user.id)) {
      return res.status(403).json({ error: 'Нельзя комментировать чужое задание' });
    }

    const comment = await Comment.create({
      assignmentId: Number(assignmentId),
      content: content.trim(),
      authorId: req.user.id
    });

    const created = await Comment.findByPk(comment.id, {
      include: [{ model: User, as: 'author', attributes: ['id', 'email', 'role'] }]
    });

    return res.status(201).json(created);
  } catch (error) {
    console.error('Ошибка создания комментария:', error);
    return res.status(500).json({ error: 'Ошибка сервера при добавлении комментария' });
  }
};

// Редактирование собственного комментария
exports.updateComment = async (req, res) => {
  try {
    const { id } = req.params;
    const { content } = req.body;
    const comment = await Comment.findByPk(id);

    if (!comment) {
      return res.status(404).json({ error: 'Комментарий не найден' });
    }

    if (Number(comment.authorId) !== Number(req.user.id) && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Редактировать можно только собственные комментарии' });
    }

    comment.content = content.trim();
    await comment.save();

    const updated = await Comment.findByPk(comment.id, {
      include: [{ model: User, as: 'author', attributes: ['id', 'email', 'role'] }]
    });

    return res.status(200).json(updated);
  } catch (error) {
    console.error('Ошибка обновления комментария:', error);
    return res.status(500).json({ error: 'Ошибка сервера при редактировании комментария' });
  }
};

// Удаление комментария (автор или преподаватель/администратор)
exports.deleteComment = async (req, res) => {
  try {
    const { id } = req.params;
    const comment = await Comment.findByPk(id);

    if (!comment) {
      return res.status(404).json({ error: 'Комментарий не найден' });
    }

    const isOwner = Number(comment.authorId) === Number(req.user.id);
    const isStaff = req.user.role === 'moderator' || req.user.role === 'admin';

    if (!isOwner && !isStaff) {
      return res.status(403).json({ error: 'Нет прав для удаления этого комментария' });
    }

    await comment.destroy();
    return res.status(200).json({ message: 'Комментарий удалён' });
  } catch (error) {
    console.error('Ошибка удаления комментария:', error);
    return res.status(500).json({ error: 'Ошибка сервера при удалении комментария' });
  }
};