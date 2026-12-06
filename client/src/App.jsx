import React, { useState, useEffect, lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import api from './api';

// Ленивая загрузка страниц (Code Splitting)
const Auth = lazy(() => import('./components/Auth'));
const TeacherDashboard = lazy(() => import('./components/TeacherDashboard'));
const StudentDashboard = lazy(() => import('./components/StudentDashboard'));

export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const verifySession = async () => {
      const savedToken = localStorage.getItem('token');
      const savedUser = localStorage.getItem('user');

      if (savedToken && savedUser) {
        try {
          const res = await api.get('/auth/me');
          setUser(res.data);
          localStorage.setItem('user', JSON.stringify(res.data));
        } catch (err) {
          console.warn('Сессия недействительна или истекла, требуется повторный вход');
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          setUser(null);
        }
      }
      setLoading(false);
    };

    verifySession();
  }, []);

  const handleLoginSuccess = (userData) => {
    setUser(userData);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center text-slate-500 text-sm">
        Инициализация Campus Emerald...
      </div>
    );
  }

  const isTeacher = user && (user.role === 'moderator' || user.role === 'admin');

  return (
    <BrowserRouter>
      <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
        <Navbar user={user} onLogout={handleLogout} />

        <main className="flex-1">
          <Suspense
            fallback={
              <div className="py-20 text-center text-slate-400 text-sm">
                Загрузка модуля...
              </div>
            }
          >
            {!user ? (
              <Routes>
                <Route path="*" element={<Auth onLoginSuccess={handleLoginSuccess} />} />
              </Routes>
            ) : (
              <Routes>
                <Route
                  path="/"
                  element={isTeacher ? <TeacherDashboard /> : <StudentDashboard />}
                />
                <Route
                  path="/assignments/:id"
                  element={isTeacher ? <TeacherDashboard /> : <StudentDashboard />}
                />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            )}
          </Suspense>
        </main>
      </div>
    </BrowserRouter>
  );
}