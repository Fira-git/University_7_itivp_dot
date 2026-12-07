import React, { useState } from 'react';
import { BookOpen, Plus, Pencil, Trash2, X, Check, AlertCircle } from 'lucide-react';
import api from '../api';

export default function CourseManagerModal({ courses, onClose, onChanged }) {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const resetForm = () => {
    setName('');
    setCode('');
    setDescription('');
    setEditingId(null);
    setError(null);
  };

  const handleEditStart = (course) => {
    setEditingId(course.id);
    setName(course.name || '');
    setCode(course.code || '');
    setDescription(course.description || '');
    setError(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const payload = { name, code, description };
      if (editingId) {
        await api.put(`/courses/${editingId}`, payload);
      } else {
        await api.post('/courses', payload);
      }
      resetForm();
      await onChanged();
    } catch (err) {
      setError(err.response?.data?.error || 'Не удалось сохранить дисциплину');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (course) => {
    if (!window.confirm(`Удалить дисциплину «${course.name}»? Связанные задания останутся без дисциплины.`)) {
      return;
    }

    setError(null);
    try {
      await api.delete(`/courses/${course.id}`);
      if (editingId === course.id) resetForm();
      await onChanged();
    } catch (err) {
      setError(err.response?.data?.error || 'Ошибка при удалении дисциплины');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-5">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-emerald-600" />
            <h3 className="text-lg font-bold text-slate-900">Управление учебными дисциплинами</h3>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Форма создания / редактирования */}
        <form onSubmit={handleSubmit} className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 mb-5 space-y-3">
          <div className="text-xs font-bold text-slate-700 uppercase tracking-wider">
            {editingId ? 'Редактирование дисциплины' : 'Новая дисциплина'}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <input
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Название (например, Веб-программирование)"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:border-emerald-600"
              />
            </div>
            <div>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Код (ИТиВП)"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:border-emerald-600"
              />
            </div>
          </div>

          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Краткое описание дисциплины (необязательно)"
            className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs focus:outline-none focus:border-emerald-600 resize-none"
          />

          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-all disabled:opacity-60"
            >
              {editingId ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              {submitting ? 'Сохранение...' : editingId ? 'Сохранить изменения' : 'Добавить дисциплину'}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 text-xs font-semibold"
              >
                Отмена
              </button>
            )}
          </div>
        </form>

        {/* Список существующих дисциплин */}
        <div className="space-y-2.5">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Список дисциплин ({courses.length})
          </div>

          {courses.length === 0 ? (
            <div className="py-8 text-center border border-dashed border-slate-200 rounded-xl text-xs text-slate-400">
              Дисциплины ещё не добавлены
            </div>
          ) : (
            courses.map((course) => (
              <div
                key={course.id}
                className="flex items-start justify-between gap-3 p-3.5 rounded-xl bg-white border border-slate-200 hover:border-emerald-300 transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-sm text-slate-900">{course.name}</span>
                    {course.code && (
                      <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-semibold">
                        {course.code}
                      </span>
                    )}
                  </div>
                  {course.description && (
                    <p className="text-xs text-slate-500 mt-1">{course.description}</p>
                  )}
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleEditStart(course)}
                    className="p-2 rounded-lg text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 transition-colors"
                    title="Редактировать"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(course)}
                    className="p-2 rounded-lg text-slate-500 hover:text-rose-700 hover:bg-rose-50 transition-colors"
                    title="Удалить"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}