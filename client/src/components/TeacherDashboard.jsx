import React, { useState, useEffect, useMemo, lazy, Suspense } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  Plus,
  FileText,
  UploadCloud,
  CheckCircle2,
  Clock,
  Paperclip,
  Users,
  Search,
  Filter,
  X,
  BookOpen,
  Award,
  ArrowRight,
  Send,
  Eye,
  EyeOff,
  Download,
  Calendar,
  RotateCcw,
  AlertTriangle,
  ArrowUpDown,
  BarChart3
} from 'lucide-react';
import api from '../api';

const AssignmentDetail = lazy(() => import('./AssignmentDetail'));
const CourseManagerModal = lazy(() => import('./CourseManagerModal'));

export default function TeacherDashboard() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [assignments, setAssignments] = useState([]);
  const [students, setStudents] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [filterStatus, setFilterStatus] = useState('ALL');
  const [filterGroup, setFilterGroup] = useState('ALL');
  const [filterCourse, setFilterCourse] = useState('ALL');
  const [sortBy, setSortBy] = useState('newest');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const [showCourseModal, setShowCourseModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [previewMarkdown, setPreviewMarkdown] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newDeadline, setNewDeadline] = useState('');
  const [newCourseId, setNewCourseId] = useState('');
  const [selectedStudentIds, setSelectedStudentIds] = useState([]);
  const [attachedFiles, setAttachedFiles] = useState([]);
  const [createSubmitting, setCreateSubmitting] = useState(false);

  // Оптимизация: Debounce для поиска (350 мс)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [assignmentsRes, studentsRes, coursesRes] = await Promise.all([
        api.get('/assignments'),
        api.get('/assignments/students'),
        api.get('/courses')
      ]);
      setAssignments(assignmentsRes.data);
      setStudents(studentsRes.data);
      setCourses(coursesRes.data);
    } catch (err) {
      console.error(err);
      setError('Не удалось загрузить данные. Проверьте подключение к серверу.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Быстрый словарь студентов по ID и список уникальных учебных групп
  const studentMap = useMemo(() => {
    const map = {};
    students.forEach((s) => {
      map[s.id] = s;
    });
    return map;
  }, [students]);

  const availableGroups = useMemo(() => {
    const set = new Set();
    students.forEach((s) => {
      if (s.group) set.add(s.group);
    });
    return Array.from(set).sort();
  }, [students]);

  // Мини-аналитика преподавателя
  const stats = useMemo(() => {
    const total = assignments.length;
    const waitingReview = assignments.filter((a) => a.status === 'Отправлено на оценку').length;
    const graded = assignments.filter((a) => a.grade !== null && a.grade !== undefined);
    const avgGrade =
      graded.length > 0
        ? Math.round(graded.reduce((acc, cur) => acc + Number(cur.grade), 0) / graded.length)
        : null;
    const overdueCount = assignments.filter(
      (a) =>
        a.isLate ||
        (a.deadline && new Date() > new Date(a.deadline) && a.status !== 'Оценено')
    ).length;

    return { total, waitingReview, avgGrade, overdueCount };
  }, [assignments]);

  const activeAssignment = useMemo(() => {
    if (!id) return null;
    return assignments.find((a) => String(a.id) === String(id)) || null;
  }, [id, assignments]);

  // Мемоизация фильтрации и сортировки
  const filteredAssignments = useMemo(() => {
    const list = assignments.filter((item) => {
      const matchesStatus = filterStatus === 'ALL' || item.status === filterStatus;
      const matchesSearch = item.title.toLowerCase().includes(debouncedSearch.toLowerCase());
      const stGroup = studentMap[item.studentId]?.group || 'Без группы';
      const matchesGroup = filterGroup === 'ALL' || stGroup === filterGroup;
      const matchesCourse =
        filterCourse === 'ALL' ||
        (filterCourse === 'NONE'
          ? !item.courseId
          : String(item.courseId) === String(filterCourse));
      return matchesStatus && matchesSearch && matchesGroup && matchesCourse;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'deadline') {
        if (!a.deadline && !b.deadline) return 0;
        if (!a.deadline) return 1;
        if (!b.deadline) return -1;
        return new Date(a.deadline) - new Date(b.deadline);
      }
      if (sortBy === 'grade_desc') {
        return (b.grade ?? -1) - (a.grade ?? -1);
      }
      if (sortBy === 'grade_asc') {
        return (a.grade ?? 999) - (b.grade ?? 999);
      }
      return new Date(b.createdAt) - new Date(a.createdAt);
    });
  }, [assignments, filterStatus, filterGroup, filterCourse, debouncedSearch, sortBy, studentMap]);

  // Экспорт ведомости в CSV (UTF-8 BOM для корректной кириллицы в Excel)
  const handleExportCSV = () => {
    if (filteredAssignments.length === 0) {
      alert('Нет данных для выгрузки');
      return;
    }

    const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;

    const headers = [
      'ID',
      'Дисциплина',
      'Группа',
      'Студент (Email)',
      'Задание',
      'Статус',
      'Оценка',
      'Дедлайн',
      'Опоздание'
    ];

    const rows = filteredAssignments.map((a) => {
      const st = studentMap[a.studentId];
      const courseStr = a.course ? a.course.code || a.course.name : 'Без дисциплины';
      const deadlineStr = a.deadline
        ? new Date(a.deadline).toLocaleString('ru-RU')
        : 'Без срока';
      const lateStr = a.isLate ? 'Да' : 'Нет';

      return [
        a.id,
        courseStr,
        st?.group || 'Без группы',
        st?.email || `ID ${a.studentId}`,
        a.title,
        a.status,
        a.grade ?? '',
        deadlineStr,
        lateStr
      ]
        .map(escapeCsv)
        .join(';');
    });

    const csvContent = '\uFEFF' + [headers.map(escapeCsv).join(';'), ...rows].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `vedomost_campus_emerald_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  if (id) {
    if (loading) {
      return (
        <div className="py-20 text-center text-slate-400 text-sm">
          Загрузка задания...
        </div>
      );
    }

    if (!activeAssignment) {
      return (
        <div className="max-w-xl mx-auto py-20 px-4 text-center">
          <p className="text-slate-600 font-medium mb-4">Задание не найдено</p>
          <button
            onClick={() => navigate('/')}
            className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
          >
            Вернуться к списку
          </button>
        </div>
      );
    }

    return (
      <Suspense
        fallback={
          <div className="py-20 text-center text-slate-400 text-sm">
            Загрузка карточки задания...
          </div>
        }
      >
        <AssignmentDetail
          assignment={activeAssignment}
          userRole="moderator"
          onBack={() => navigate('/')}
          onRefresh={fetchData}
        />
      </Suspense>
    );
  }

  const toggleStudentSelection = (studentId) => {
    setSelectedStudentIds((prev) =>
      prev.includes(studentId) ? prev.filter((sId) => sId !== studentId) : [...prev, studentId]
    );
  };

  const selectAllStudents = () => {
    if (selectedStudentIds.length === students.length) {
      setSelectedStudentIds([]);
    } else {
      setSelectedStudentIds(students.map((s) => s.id));
    }
  };

  // Массовый выбор / снятие студентов конкретной учебной группы
  const toggleGroupSelection = (groupName) => {
    const groupIds = students.filter((s) => s.group === groupName).map((s) => s.id);
    const allSelected = groupIds.every((gId) => selectedStudentIds.includes(gId));

    if (allSelected) {
      setSelectedStudentIds((prev) => prev.filter((sId) => !groupIds.includes(sId)));
    } else {
      setSelectedStudentIds((prev) => Array.from(new Set([...prev, ...groupIds])));
    }
  };

  const handleCreateAssignment = async (e) => {
    e.preventDefault();
    if (selectedStudentIds.length === 0) {
      alert('Выберите хотя бы одного студента');
      return;
    }

    setCreateSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('title', newTitle);
      formData.append('description', newDescription);
      formData.append('studentIds', JSON.stringify(selectedStudentIds));
      if (newDeadline) {
        formData.append('deadline', new Date(newDeadline).toISOString());
      }
      if (newCourseId) {
        formData.append('courseId', newCourseId);
      }

      for (let i = 0; i < attachedFiles.length; i++) {
        formData.append('materials', attachedFiles[i]);
      }

      await api.post('/assignments', formData);

      setShowCreateModal(false);
      setNewTitle('');
      setNewDescription('');
      setNewDeadline('');
      setNewCourseId('');
      setSelectedStudentIds([]);
      setAttachedFiles([]);
      fetchData();
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.error || 'Ошибка при создании задания');
    } finally {
      setCreateSubmitting(false);
    }
  };

  const renderStatusBadge = (status) => {
    if (status === 'Оценено') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
          Оценено
        </span>
      );
    }
    if (status === 'Отправлено на оценку') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-sky-50 text-sky-700 border border-sky-200">
          <Send className="w-3 h-3 text-sky-600" />
          На проверке
        </span>
      );
    }
    if (status === 'На доработке') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
          <RotateCcw className="w-3 h-3 text-rose-600" />
          На доработке
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
        <Clock className="w-3.5 h-3.5 text-amber-600" />
        Выдано
      </span>
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fadeIn">
      {/* Заголовок и кнопки действий */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
            Панель управления преподавателя
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Выдача заданий по группам, контроль дедлайнов, проверка и выгрузка ведомостей
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => setShowCourseModal(true)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 font-semibold text-xs shadow-sm transition-all"
          >
            <BookOpen className="w-4 h-4 text-emerald-600" />
            Дисциплины ({courses.length})
          </button>

          <button
            onClick={handleExportCSV}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 font-semibold text-xs shadow-sm transition-all"
          >
            <Download className="w-4 h-4 text-emerald-600" />
            Экспорт ведомости (CSV)
          </button>

          <button
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm shadow-lg shadow-emerald-600/20 active:scale-95 transition-all"
          >
            <Plus className="w-5 h-5" />
            Выдать новое задание
          </button>
        </div>
      </div>

      {/* Мини-аналитика преподавателя */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium mb-1">
            <span>Всего выдано</span>
            <BarChart3 className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-2xl font-bold text-slate-900">{stats.total}</div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-sky-700 font-medium mb-1">
            <span>Ждут проверки</span>
            <Send className="w-4 h-4 text-sky-500" />
          </div>
          <div className="text-2xl font-bold text-sky-700">{stats.waitingReview}</div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-emerald-700 font-medium mb-1">
            <span>Средний балл</span>
            <Award className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold text-emerald-700">
            {stats.avgGrade !== null ? `${stats.avgGrade} / 100` : '—'}
          </div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-rose-700 font-medium mb-1">
            <span>Просрочено / с опозданием</span>
            <AlertTriangle className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-2xl font-bold text-rose-700">{stats.overdueCount}</div>
        </div>
      </div>

      {/* Поиск, фильтры по статусам, группам, дисциплинам и сортировка */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-4 mb-6 shadow-sm space-y-3">
        <div className="flex flex-col lg:flex-row gap-3 justify-between items-center">
          <div className="relative w-full lg:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Поиск по названию..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 bg-slate-50/50 text-sm focus:outline-none focus:border-emerald-600 focus:bg-white transition-all placeholder:text-slate-400"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
            {courses.length > 0 && (
              <select
                value={filterCourse}
                onChange={(e) => setFilterCourse(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 focus:outline-none focus:border-emerald-600"
              >
                <option value="ALL">Все дисциплины</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code ? `${c.code} — ` : ''}
                    {c.name}
                  </option>
                ))}
                <option value="NONE">Без дисциплины</option>
              </select>
            )}

            {availableGroups.length > 0 && (
              <select
                value={filterGroup}
                onChange={(e) => setFilterGroup(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 focus:outline-none focus:border-emerald-600"
              >
                <option value="ALL">Все группы</option>
                {availableGroups.map((g) => (
                  <option key={g} value={g}>
                    Группа: {g}
                  </option>
                ))}
                <option value="Без группы">Без группы</option>
              </select>
            )}

            <div className="flex items-center gap-1.5">
              <ArrowUpDown className="w-4 h-4 text-slate-400 hidden sm:block" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 focus:outline-none focus:border-emerald-600"
              >
                <option value="newest">Сначала новые</option>
                <option value="deadline">По ближайшему дедлайну</option>
                <option value="grade_desc">По убыванию оценки</option>
                <option value="grade_asc">По возрастанию оценки</option>
              </select>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
          <Filter className="w-4 h-4 text-slate-400 mr-1 hidden sm:block" />
          {['ALL', 'Выдано', 'Отправлено на оценку', 'На доработке', 'Оценено'].map((status) => (
            <button
              key={status}
              onClick={() => setFilterStatus(status)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                filterStatus === status
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {status === 'ALL' ? 'Все статусы' : status}
            </button>
          ))}
        </div>
      </div>

      {/* Список заданий */}
      {loading ? (
        <div className="py-20 text-center text-slate-400 text-sm">
          Загрузка списка заданий...
        </div>
      ) : error ? (
        <div className="py-12 px-6 text-center bg-red-50 border border-red-200 rounded-2xl text-red-700 text-sm">
          <p className="font-semibold mb-3">{error}</p>
          <button
            onClick={fetchData}
            className="px-4 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700"
          >
            Повторить попытку
          </button>
        </div>
      ) : filteredAssignments.length === 0 ? (
        <div className="py-20 text-center bg-white border border-dashed border-slate-200 rounded-2xl">
          <FileText className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <p className="text-slate-500 font-medium text-sm">Заданий не найдено</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredAssignments.map((assignment) => {
            const student = studentMap[assignment.studentId];
            const hasGrade = assignment.grade !== null && assignment.grade !== undefined;
            const isOverdue =
              assignment.deadline &&
              new Date() > new Date(assignment.deadline) &&
              assignment.status !== 'Оценено';

            return (
              <div
                key={assignment.id}
                onClick={() => navigate(`/assignments/${assignment.id}`)}
                className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm hover:shadow-md hover:border-emerald-400 cursor-pointer transition-all flex flex-col justify-between group"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    {renderStatusBadge(assignment.status)}

                    {hasGrade ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                        <Award className="w-3.5 h-3.5" />
                        {assignment.grade} / 100
                      </span>
                    ) : (
                      <span className="text-xs text-slate-400 italic">Без оценки</span>
                    )}
                  </div>

                  {assignment.course && (
                    <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-100 text-[11px] font-semibold mb-2">
                      <BookOpen className="w-3 h-3" />
                      <span className="truncate">
                        {assignment.course.code || assignment.course.name}
                      </span>
                    </div>
                  )}

                  <h3 className="font-bold text-slate-900 text-base mb-3 group-hover:text-emerald-700 transition-colors">
                    {assignment.title}
                  </h3>

                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-xs text-slate-600 mb-2 flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 truncate">
                      <Users className="w-4 h-4 text-slate-400 shrink-0" />
                      <b className="truncate">{student?.email || `ID ${assignment.studentId}`}</b>
                    </span>
                    {student?.group && (
                      <span className="px-2 py-0.5 rounded-md bg-slate-200/70 text-slate-700 font-semibold text-[11px] shrink-0">
                        {student.group}
                      </span>
                    )}
                  </div>

                  {assignment.deadline && (
                    <div
                      className={`text-xs mb-2 flex items-center gap-1.5 ${
                        isOverdue ? 'text-rose-600 font-semibold' : 'text-slate-500'
                      }`}
                    >
                      <Calendar className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        Срок: {new Date(assignment.deadline).toLocaleDateString('ru-RU')}
                        {isOverdue && ' • Просрочено'}
                      </span>
                    </div>
                  )}

                  {assignment.isLate && (
                    <div className="text-xs text-rose-600 font-semibold mb-2 flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      <span>Сдано с опозданием</span>
                    </div>
                  )}

                  {assignment.materials && assignment.materials.length > 0 && (
                    <div className="text-xs text-slate-500 mb-2 flex items-center gap-1.5">
                      <Paperclip className="w-3.5 h-3.5 text-emerald-600" />
                      <span>
                        Материалов: <b>{assignment.materials.length}</b>
                      </span>
                    </div>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-slate-900 group-hover:text-emerald-700 transition-colors">
                  <span>Проверить / Оценить</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Модальное окно выдачи нового задания */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-5">
              <h3 className="text-lg font-bold text-slate-900">Выдача нового задания</h3>
              <button
                onClick={() => setShowCreateModal(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateAssignment} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                    Тема задания
                  </label>
                  <input
                    type="text"
                    required
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="Лабораторная работа №2"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                    Дедлайн (необязательно)
                  </label>
                  <input
                    type="datetime-local"
                    value={newDeadline}
                    onChange={(e) => setNewDeadline(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-emerald-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                  Учебная дисциплина (необязательно)
                </label>
                <select
                  value={newCourseId}
                  onChange={(e) => setNewCourseId(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:border-emerald-600"
                >
                  <option value="">Без привязки к дисциплине</option>
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code ? `[${c.code}] ` : ''}
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Описание и критерии (Markdown)
                  </label>
                  <button
                    type="button"
                    onClick={() => setPreviewMarkdown(!previewMarkdown)}
                    className="flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
                  >
                    {previewMarkdown ? (
                      <EyeOff className="w-3.5 h-3.5" />
                    ) : (
                      <Eye className="w-3.5 h-3.5" />
                    )}
                    {previewMarkdown ? 'Вернуться к редактору' : 'Предпросмотр Markdown'}
                  </button>
                </div>

                {previewMarkdown ? (
                  <div className="w-full min-h-[140px] p-4 rounded-xl border border-slate-200 bg-slate-50 text-sm overflow-y-auto max-h-60">
                    {newDescription ? (
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>{newDescription}</ReactMarkdown>
                    ) : (
                      <span className="text-slate-400 italic">Описание пока пустое...</span>
                    )}
                  </div>
                ) : (
                  <div>
                    <textarea
                      rows={5}
                      value={newDescription}
                      onChange={(e) => setNewDescription(e.target.value)}
                      placeholder="# Требования к работе&#10;- Шаг 1&#10;- Шаг 2&#10;`npm test`"
                      className="w-full px-3.5 py-2 font-mono text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-emerald-600 resize-none leading-relaxed"
                    />
                    <span className="text-[11px] text-slate-400 mt-1 block">
                      После выдачи условия задания фиксируются и не подлежат изменению.
                    </span>
                  </div>
                )}
              </div>

              {/* Выбор студентов + быстрый выбор по учебным группам */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Студенты ({selectedStudentIds.length} выбрано)
                  </label>
                  <button
                    type="button"
                    onClick={selectAllStudents}
                    className="text-xs font-semibold text-emerald-700 hover:text-emerald-800"
                  >
                    {selectedStudentIds.length === students.length ? 'Снять всех' : 'Выбрать всех'}
                  </button>
                </div>

                {availableGroups.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 mb-2">
                    <span className="text-[11px] text-slate-400 mr-1">Выбрать группу:</span>
                    {availableGroups.map((groupName) => {
                      const groupIds = students
                        .filter((s) => s.group === groupName)
                        .map((s) => s.id);
                      const isGroupSelected =
                        groupIds.length > 0 &&
                        groupIds.every((gId) => selectedStudentIds.includes(gId));

                      return (
                        <button
                          key={groupName}
                          type="button"
                          onClick={() => toggleGroupSelection(groupName)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-all ${
                            isGroupSelected
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                          }`}
                        >
                          {groupName} ({groupIds.length})
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="border border-slate-200 rounded-xl p-2.5 max-h-40 overflow-y-auto space-y-1 bg-slate-50/50">
                  {students.map((student) => (
                    <label
                      key={student.id}
                      className="flex items-center justify-between gap-2 p-1.5 rounded-lg hover:bg-white text-xs cursor-pointer select-none"
                    >
                      <span className="flex items-center gap-2 truncate">
                        <input
                          type="checkbox"
                          checked={selectedStudentIds.includes(student.id)}
                          onChange={() => toggleStudentSelection(student.id)}
                          className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 h-4 w-4"
                        />
                        <span className="font-medium text-slate-700 truncate">{student.email}</span>
                      </span>
                      {student.group && (
                        <span className="px-2 py-0.5 rounded bg-slate-200/70 text-[11px] font-semibold text-slate-600 shrink-0">
                          {student.group}
                        </span>
                      )}
                    </label>
                  ))}
                </div>
              </div>

              {/* Загрузка методичек */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                  Материалы и файлы условий
                </label>
                <div className="border border-dashed border-slate-300 rounded-xl p-4 text-center bg-slate-50 hover:bg-slate-100 transition-colors">
                  <input
                    type="file"
                    multiple
                    id="teacher-material-files"
                    className="hidden"
                    onChange={(e) => setAttachedFiles(Array.from(e.target.files))}
                  />
                  <label htmlFor="teacher-material-files" className="cursor-pointer block">
                    <UploadCloud className="w-7 h-7 text-emerald-600 mx-auto mb-1" />
                    <span className="text-xs font-semibold text-emerald-700 block">
                      Выбрать файлы
                    </span>
                    <span className="text-[11px] text-slate-400">PDF, ZIP, DOCX</span>
                  </label>
                </div>
                {attachedFiles.length > 0 && (
                  <div className="mt-2 text-xs text-slate-600">
                    Выбрано: <b>{attachedFiles.length}</b> (
                    {attachedFiles.map((f) => f.name).join(', ')})
                  </div>
                )}
              </div>

              <div className="pt-2 flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-semibold text-xs hover:bg-slate-50 transition-colors"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  disabled={createSubmitting}
                  className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs shadow-md shadow-emerald-600/20 transition-all disabled:opacity-60"
                >
                  {createSubmitting ? 'Создание...' : 'Выдать студентам'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Модальное окно управления учебными дисциплинами (CRUD) */}
      {showCourseModal && (
        <Suspense fallback={null}>
          <CourseManagerModal
            courses={courses}
            onClose={() => setShowCourseModal(false)}
            onChanged={fetchData}
          />
        </Suspense>
      )}
    </div>
  );
}