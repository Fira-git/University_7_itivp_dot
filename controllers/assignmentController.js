const fs = require('fs');
const { Op } = require('sequelize');
const { Assignment, User, Course } = require('../models');
const FileBlob = require('../models/FileBlob');

const decodeFileName = (name) => {
  if (!name || typeof name !== 'string') return name;

  for (let i = 0; i < name.length; i++) {
    if (name.charCodeAt(i) > 255) return name;
  }

  const hasLatin1Mojibake = [...name].some((c) => {
    const code = c.charCodeAt(0);
    return code >= 0x80 && code <= 0xff;
  });

  if (hasLatin1Mojibake) {
    try {
      return Buffer.from(name, 'latin1').toString('utf8');
    } catch {
      return name;
    }
  }

  return name;
};

// Сохранение копии загруженных файлов в PostgreSQL (защита от очистки диска Render)
const persistUploadedFiles = async (files) => {
  if (!files || !Array.isArray(files) || files.length === 0) return;

  for (const file of files) {
    const buffer = await fs.promises.readFile(file.path);
    await FileBlob.create({
      filename: file.filename,
      originalName: decodeFileName(file.originalname),
      mimeType: file.mimetype || 'application/octet-stream',
      data: buffer
    });
  }
};

const normalizeFileList = (files) => {
  if (!files || !Array.isArray(files)) return [];
  return files.map((file) => ({
    name: decodeFileName(file.name),
    url: file.url,
    ...(file.uploadedAt ? { uploadedAt: file.uploadedAt } : {})
  }));
};

const formatAssignment = (assignmentInstance) => {
  const plain = assignmentInstance.toJSON ? assignmentInstance.toJSON() : assignmentInstance;
  return {
    ...plain,
    materials: normalizeFileList(plain.materials),
    submissions: normalizeFileList(plain.submissions)
  };
};

// 1. Получение списка студентов (включая группу)
exports.getStudents = async (req, res) => {
  try {
    const students = await User.findAll({
      where: { role: 'user' },
      attributes: ['id', 'email', 'group'],
      order: [
        ['group', 'ASC'],
        ['email', 'ASC']
      ]
    });
    return res.status(200).json(students);
  } catch (error) {
    console.error('Ошибка получения списка студентов:', error);
    return res.status(500).json({ error: 'Ошибка сервера при получении студентов' });
  }
};

// 2. Получение списка заданий
exports.getAssignments = async (req, res) => {
  try {
    const { status, search, studentId, courseId } = req.query;
    const whereClause = {};

    if (req.user.role === 'user') {
      whereClause.studentId = req.user.id;
    } else if (studentId) {
      whereClause.studentId = studentId;
    }

    if (status && status !== 'ALL') {
      whereClause.status = status;
    }

    if (courseId && courseId !== 'ALL') {
      whereClause.courseId = Number(courseId);
    }

    if (search) {
      whereClause.title = { [Op.iLike || Op.like]: `%${search}%` };
    }

    const assignments = await Assignment.findAll({
      where: whereClause,
      include: [{ model: Course, as: 'course', attributes: ['id', 'name', 'code'] }],
      order: [['createdAt', 'DESC']]
    });

    const formatted = assignments.map(formatAssignment);
    return res.status(200).json(formatted);
  } catch (error) {
    console.error('Ошибка получения заданий:', error);
    return res.status(500).json({ error: 'Ошибка сервера' });
  }
};

// 3. Получение одного задания по ID
exports.getAssignmentById = async (req, res) => {
  try {
    const { id } = req.params;
    const assignment = await Assignment.findByPk(id, {
      include: [{ model: Course, as: 'course', attributes: ['id', 'name', 'code'] }]
    });

    if (!assignment) {
      return res.status(404).json({ error: 'Задание не найдено' });
    }

    if (req.user.role === 'user' && Number(assignment.studentId) !== Number(req.user.id)) {
      return res.status(403).json({ error: 'Нет доступа к чужому заданию' });
    }

    return res.status(200).json(formatAssignment(assignment));
  } catch (error) {
    console.error('Ошибка получения задания по ID:', error);
    return res.status(500).json({ error: 'Ошибка сервера' });
  }
};

// 4. Создание заданий (с дедлайном и массовой раздачей)
exports.createAssignment = async (req, res) => {
  try {
    const { title, description, deadline, courseId } = req.body;
    const parsedCourseId =
      courseId && courseId !== 'null' && courseId !== '' ? Number(courseId) : null;
    let { studentIds, studentId } = req.body;

    let targetStudents = [];
    if (studentIds) {
      if (typeof studentIds === 'string') {
        try {
          targetStudents = JSON.parse(studentIds);
        } catch {
          targetStudents = studentIds.split(',').map((id) => id.trim());
        }
      } else if (Array.isArray(studentIds)) {
        targetStudents = studentIds;
      }
    } else if (studentId) {
      targetStudents = [studentId];
    }

    if (!targetStudents || targetStudents.length === 0) {
      return res.status(400).json({ error: 'Укажите хотя бы одного студента (studentIds)' });
    }

    const parsedDeadline = deadline ? new Date(deadline) : null;
    if (parsedDeadline && isNaN(parsedDeadline.getTime())) {
      return res.status(400).json({ error: 'Некорректный формат даты дедлайна' });
    }

    await persistUploadedFiles(req.files);

    const materials = req.files
      ? req.files.map((file) => ({
          name: decodeFileName(file.originalname),
          url: `/uploads/${file.filename}`
        }))
      : [];

    const createdAssignments = [];
    for (const sId of targetStudents) {
      const assignment = await Assignment.create({
        title,
        description,
        courseId: parsedCourseId,
        status: 'Выдано',
        deadline: parsedDeadline,
        submittedAt: null,
        isLate: false,
        materials,
        submissions: [],
        feedback: null,
        grade: null,
        studentId: Number(sId),
        teacherId: req.user.id
      });
      createdAssignments.push(formatAssignment(assignment));
    }

    return res
      .status(201)
      .json(createdAssignments.length === 1 ? createdAssignments[0] : createdAssignments);
  } catch (error) {
    console.error('Ошибка создания задания:', error);
    return res.status(500).json({ error: 'Ошибка сервера при создании задания' });
  }
};

// 5. Сдача (и пересдача после доработки) задания студентом
exports.submitSolution = async (req, res) => {
  try {
    const { id } = req.params;
    const assignment = await Assignment.findByPk(id);

    if (!assignment) {
      return res.status(404).json({ error: 'Задание не найдено' });
    }

    if (req.user.role === 'user' && Number(assignment.studentId) !== Number(req.user.id)) {
      return res.status(403).json({ error: 'Вы не можете отправлять решение за другого студента' });
    }

    if (assignment.status === 'Оценено') {
      return res.status(400).json({ error: 'Задание уже оценено и закрыто для изменений' });
    }

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: 'Прикрепите хотя бы один файл решения' });
    }

    await persistUploadedFiles(req.files);

    const now = new Date();
    const newSubmissions = req.files.map((file) => ({
      name: decodeFileName(file.originalname),
      url: `/uploads/${file.filename}`,
      uploadedAt: now.toISOString()
    }));

    const currentSubmissions = Array.isArray(assignment.submissions) ? assignment.submissions : [];
    assignment.submissions = [...currentSubmissions, ...newSubmissions];
    assignment.submittedAt = now;

    if (assignment.deadline && now > new Date(assignment.deadline)) {
      assignment.isLate = true;
    }

    assignment.status = 'Отправлено на оценку';

    await assignment.save();
    return res.status(200).json(formatAssignment(assignment));
  } catch (error) {
    console.error('Ошибка отправки решения:', error);
    return res.status(500).json({ error: 'Ошибка сервера при отправке решения' });
  }
};

// 6. Оценивание или возврат на доработку
exports.updateAssignment = async (req, res) => {
  try {
    const { id } = req.params;
    const { grade, feedback, status } = req.body;

    const assignment = await Assignment.findByPk(id);
    if (!assignment) {
      return res.status(404).json({ error: 'Задание не найдено' });
    }

    if (feedback !== undefined) {
      assignment.feedback = feedback;
    }

    if (status === 'На доработке') {
      assignment.status = 'На доработке';
      assignment.grade = null;
      await assignment.save();
      return res.status(200).json(formatAssignment(assignment));
    }

    if (grade !== undefined && grade !== null && grade !== '') {
      const numGrade = Number(grade);
      assignment.grade = Math.min(100, Math.max(0, numGrade));
      assignment.status = 'Оценено';
    } else if (status !== undefined) {
      assignment.status = status;
    }

    await assignment.save();
    return res.status(200).json(formatAssignment(assignment));
  } catch (error) {
    console.error('Ошибка обновления задания:', error);
    return res.status(500).json({ error: 'Ошибка сервера при обновлении' });
  }
};

// 7. Удаление задания
exports.deleteAssignment = async (req, res) => {
  try {
    const { id } = req.params;
    const assignment = await Assignment.findByPk(id);

    if (!assignment) {
      return res.status(404).json({ error: 'Задание не найдено' });
    }

    await assignment.destroy();
    return res.status(200).json({ message: 'Задание успешно удалено' });
  } catch (error) {
    console.error('Ошибка удаления:', error);
    return res.status(500).json({ error: 'Ошибка сервера при удалении' });
  }
};