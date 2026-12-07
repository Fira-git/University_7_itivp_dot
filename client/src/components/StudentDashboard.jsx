import React, { useState, useEffect, useMemo, lazy, Suspense } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  FileText,
  CheckCircle2,
  Clock,
  Paperclip,
  Search,
  Filter,
  BookOpen,
  Award,
  ArrowRight,
  Send,
  Calendar,
  RotateCcw,
  AlertTriangle,
  ArrowUpDown
} from 'lucide-react';
import api from '../api';

const AssignmentDetail = lazy(() => import('./AssignmentDetail'));

export default function StudentDashboard() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [filterStatus, setFilterStatus] = useState('ALL');
  const [filterCourse, setFilterCourse] = useState('ALL');
  const [sortBy, setSortBy] = useState('newest');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const fetchAssignments = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await api.get('/assignments');
      setAssignments(res.data);
    } catch (err) {
      console.error(err);
      setError('Не удалось загрузить задания. Проверьте соединение с сервером.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAssignments();
  }, []);

  // Личная мини-аналитика студента
  const stats = useMemo(() => {
    const total = assignments.length;
    const completed = assignments.filter((a) => a.status === 'Оценено').length;
    const needsRevision = assignments.filter((a) => a.status === 'На доработке').length;
    const graded = assignments.filter((a) => a.grade !== null && a.grade !== undefined);
    const avgGrade =
      graded.length > 0
        ? Math.round(graded.reduce((acc, cur) => acc + Number(cur.grade), 0) / graded.length)
        : null;

    const upcoming = assignments
      .filter(
        (a) =>
          a.deadline &&
          a.status !== 'Оценено' &&
          a.status !== 'Отправлено на оценку' &&
          new Date(a.deadline) > new Date()
      )
      .sort((a, b) => new Date(a.deadline) - new Date(b.deadline))[0];

    return { total, completed, needsRevision, avgGrade, nearestDeadline: upcoming?.deadline || null };
  }, [assignments]);

  const activeAssignment = useMemo(() => {
    if (!id) return null;
    return assignments.find((a) => String(a.id) === String(id)) || null;
  }, [id, assignments]);

  const availableCourses = useMemo(() => {
    const map = new Map();
    assignments.forEach((a) => {
      if (a.course) map.set(a.course.id, a.course);
    });
    return Array.from(map.values());
  }, [assignments]);

  const filteredAssignments = useMemo(() => {
    const list = assignments.filter((item) => {
      const matchesCourse =
        filterCourse === 'ALL' || String(item.courseId) === String(filterCourse);
      const matchesStatus = filterStatus === 'ALL' || item.status === filterStatus;
      const matchesSearch = item.title.toLowerCase().includes(debouncedSearch.toLowerCase());
      return matchesStatus && matchesSearch && matchesCourse;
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
      return new Date(b.createdAt) - new Date(a.createdAt);
    });
  }, [assignments, filterStatus, filterCourse, debouncedSearch, sortBy]);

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
          userRole="user"
          onBack={() => navigate('/')}
          onRefresh={fetchAssignments}
        />
      </Suspense>
    );
  }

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
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Мои учебные задания</h2>
        <p className="text-sm text-slate-500 mt-1">
          Следите за сроками сдачи, скачивайте материалы и загружайте выполненные работы
        </p>
      </div>

      {/* Мини-аналитика студента */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium mb-1">
            <span>Завершено</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {stats.completed} <span className="text-sm font-normal text-slate-400">/ {stats.total}</span>
          </div>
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
            <span>На доработке</span>
            <RotateCcw className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-2xl font-bold text-rose-700">{stats.needsRevision}</div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-amber-700 font-medium mb-1">
            <span>Ближайший дедлайн</span>
            <Calendar className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-base font-bold text-slate-900 mt-1">
            {stats.nearestDeadline
              ? new Date(stats.nearestDeadline).toLocaleDateString('ru-RU')
              : 'Нет активных'}
          </div>
        </div>
      </div>

      {/* Поиск, сортировка и фильтры */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-4 mb-6 shadow-sm space-y-3">
        <div className="flex flex-col md:flex-row gap-3 justify-between items-center">
          <div className="relative w-full md:w-96">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Поиск по теме задания..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 bg-slate-50/50 text-sm focus:outline-none focus:border-emerald-600 focus:bg-white transition-all placeholder:text-slate-400"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
            {availableCourses.length > 0 && (
              <select
                value={filterCourse}
                onChange={(e) => setFilterCourse(e.target.value)}
                className="w-full md:w-auto px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 focus:outline-none focus:border-emerald-600"
              >
                <option value="ALL">Все дисциплины</option>
                {availableCourses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code ? `${c.code} — ` : ''}
                    {c.name}
                  </option>
                ))}
              </select>
            )}

            <div className="flex items-center gap-1.5 w-full md:w-auto">
              <ArrowUpDown className="w-4 h-4 text-slate-400 hidden sm:block" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="w-full md:w-auto px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 focus:outline-none focus:border-emerald-600"
              >
                <option value="newest">Сначала новые</option>
                <option value="deadline">По ближайшему дедлайну</option>
                <option value="grade_desc">По оценке</option>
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
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {status === 'ALL' ? 'Все' : status}
            </button>
          ))}
        </div>
      </div>

      {/* Сетка заданий */}
      {loading ? (
        <div className="py-20 text-center text-slate-400 text-sm">Загрузка заданий...</div>
      ) : error ? (
        <div className="py-12 px-6 text-center bg-red-50 border border-red-200 rounded-2xl text-red-700 text-sm">
          <p className="font-semibold mb-3">{error}</p>
          <button
            onClick={fetchAssignments}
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
                        <Award className="w-3.5 h-3.5 text-emerald-600" />
                        {assignment.grade} / 100
                      </span>
                    ) : (
                      <span className="text-xs text-slate-400">Без оценки</span>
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

                  <h3 className="font-bold text-slate-900 text-base mb-2 group-hover:text-emerald-700 transition-colors">
                    {assignment.title}
                  </h3>

                  {assignment.deadline && (
                    <div
                      className={`text-xs mb-2 flex items-center gap-1.5 ${
                        isOverdue ? 'text-rose-600 font-semibold' : 'text-slate-500'
                      }`}
                    >
                      <Calendar className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        Дедлайн: {new Date(assignment.deadline).toLocaleDateString('ru-RU')}
                        {isOverdue && ' • Просрочено'}
                      </span>
                    </div>
                  )}

                  {assignment.isLate && (
                    <div className="text-xs text-rose-600 font-semibold mb-2 flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      <span>Сдано после срока</span>
                    </div>
                  )}

                  {assignment.materials && assignment.materials.length > 0 && (
                    <div className="text-xs text-slate-500 flex items-center gap-1.5 mb-2">
                      <Paperclip className="w-3.5 h-3.5 text-emerald-600" />
                      <span>
                        Материалов: <b>{assignment.materials.length}</b>
                      </span>
                    </div>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-emerald-700 group-hover:translate-x-1 transition-transform">
                  <span>Открыть задание</span>
                  <ArrowRight className="w-4 h-4" />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}