import React, { useState, useEffect, useMemo } from 'react';
import { MessageSquare, Send, Pencil, Trash2, Check, X } from 'lucide-react';
import api from '../api';

export default function CommentsSection({ assignmentId, userRole }) {
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [newContent, setNewContent] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [editContent, setEditContent] = useState('');

  const currentUser = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem('user') || 'null');
    } catch {
      return null;
    }
  }, []);

  const fetchComments = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await api.get(`/comments/assignment/${assignmentId}`);
      setComments(res.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Не удалось загрузить комментарии');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (assignmentId) {
      fetchComments();
    }
  }, [assignmentId]);

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!newContent.trim()) return;

    setSubmitting(true);
    try {
      const res = await api.post('/comments', {
        assignmentId,
        content: newContent.trim()
      });
      setComments((prev) => [...prev, res.data]);
      setNewContent('');
    } catch (err) {
      alert(err.response?.data?.error || 'Ошибка при добавлении комментария');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveEdit = async (commentId) => {
    if (!editContent.trim()) return;
    try {
      const res = await api.put(`/comments/${commentId}`, {
        content: editContent.trim()
      });
      setComments((prev) => prev.map((c) => (c.id === commentId ? res.data : c)));
      setEditingId(null);
      setEditContent('');
    } catch (err) {
      alert(err.response?.data?.error || 'Ошибка при редактировании комментария');
    }
  };

  const handleDelete = async (commentId) => {
    if (!window.confirm('Удалить этот комментарий?')) return;
    try {
      await api.delete(`/comments/${commentId}`);
      setComments((prev) => prev.filter((c) => c.id !== commentId));
    } catch (err) {
      alert(err.response?.data?.error || 'Ошибка при удалении комментария');
    }
  };

  const formatTime = (iso) =>
    new Date(iso).toLocaleString('ru-RU', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

  return (
    <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm mt-6">
      <div className="flex items-center gap-2 mb-4">
        <MessageSquare className="w-4 h-4 text-emerald-600" />
        <h3 className="text-sm font-bold text-slate-900">
          Обсуждение задания ({comments.length})
        </h3>
      </div>

      {loading ? (
        <p className="text-xs text-slate-400 py-4">Загрузка комментариев...</p>
      ) : error ? (
        <p className="text-xs text-rose-600 py-2">{error}</p>
      ) : comments.length === 0 ? (
        <p className="text-xs text-slate-400 py-4">
          Комментариев пока нет. Задайте вопрос или оставьте уточнение по работе.
        </p>
      ) : (
        <div className="space-y-3 mb-5">
          {comments.map((comment) => {
            const isOwner = currentUser && Number(comment.authorId) === Number(currentUser.id);
            const canEdit = isOwner || userRole === 'admin';
            const canDelete = isOwner || userRole === 'moderator' || userRole === 'admin';
            const isStaffAuthor =
              comment.author?.role === 'moderator' || comment.author?.role === 'admin';

            return (
              <div
                key={comment.id}
                className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80"
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold text-slate-800">
                      {comment.author?.email || `Пользователь #${comment.authorId}`}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        isStaffAuthor
                          ? 'bg-purple-100 text-purple-800'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {isStaffAuthor ? 'Преподаватель' : 'Студент'}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {formatTime(comment.createdAt)}
                    </span>
                  </div>

                  {editingId !== comment.id && (
                    <div className="flex items-center gap-1">
                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(comment.id);
                            setEditContent(comment.content);
                          }}
                          className="p-1 text-slate-400 hover:text-emerald-700 rounded"
                          title="Редактировать"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => handleDelete(comment.id)}
                          className="p-1 text-slate-400 hover:text-rose-700 rounded"
                          title="Удалить"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {editingId === comment.id ? (
                  <div className="space-y-2 mt-2">
                    <textarea
                      rows={2}
                      value={editContent}
                      onChange={(e) => setEditContent(e.target.value)}
                      className="w-full p-2.5 rounded-lg border border-slate-300 bg-white text-xs focus:outline-none focus:border-emerald-600 resize-none"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleSaveEdit(comment.id)}
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                      >
                        <Check className="w-3.5 h-3.5" /> Сохранить
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(null);
                          setEditContent('');
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-300"
                      >
                        <X className="w-3.5 h-3.5" /> Отмена
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-slate-700 whitespace-pre-wrap leading-relaxed">
                    {comment.content}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      <form onSubmit={handleAddComment} className="flex flex-col sm:flex-row gap-2.5">
        <input
          type="text"
          value={newContent}
          onChange={(e) => setNewContent(e.target.value)}
          placeholder="Написать комментарий к заданию..."
          className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 text-xs focus:outline-none focus:border-emerald-600 focus:bg-white"
        />
        <button
          type="submit"
          disabled={submitting || !newContent.trim()}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-all disabled:opacity-50"
        >
          <Send className="w-3.5 h-3.5" />
          {submitting ? 'Отправка...' : 'Отправить'}
        </button>
      </form>
    </div>
  );
}