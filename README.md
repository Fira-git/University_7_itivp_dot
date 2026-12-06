# Campus Emerald — Система управления учебными заданиями и контроля сдачи работ студентов

Полнофункциональное клиент-серверное веб-приложение (LMS) для организации выдачи практических заданий, приема решений студентов, контроля дедлайнов, возврата работ на доработку и аналитики успеваемости. Проект разработан в рамках курсового проектирования и индивидуальной практической работы №2 (БГУИР, ИТиВП).

---

## 🌐 Ссылки на продакшен-окружение

* **Frontend (Vercel):** [https://university-7-itivp-dot.vercel.app](https://university-7-itivp-dot.vercel.app)
* **Backend API (Render):** [https://university-7-itivp-dot.onrender.com](https://university-7-itivp-dot.onrender.com)
* **Проверка состояния сервера (Healthcheck):** [https://university-7-itivp-dot.onrender.com/health](https://university-7-itivp-dot.onrender.com/health)
* **Дашборд метрик процесса (Metrics JSON):** [https://university-7-itivp-dot.onrender.com/metrics](https://university-7-itivp-dot.onrender.com/metrics)

---

## 📊 Дашборды мониторинга, логирования и сбора ошибок

* **Мониторинг доступности (UptimeRobot):** [https://dashboard.uptimerobot.com/monitors](https://dashboard.uptimerobot.com/monitors) *(интервал проверки — 5 минут для Backend `/health` и Frontend)*
* **Централизованный сбор логов (Better Stack / Logtail):** [https://telemetry.betterstack.com](https://telemetry.betterstack.com) *(источник `Campus Emerald`, просмотр в Live tail)*
* **Отслеживание ошибок и исключений (Sentry):** [https://itivp.sentry.io/issues/?project=4512555290787920](https://itivp.sentry.io/issues/?project=4512555290787920) *(проект `campus-emerald-api`)*
* **CI/CD пайплайн (GitHub Actions):** [https://github.com/Fira-git/University_7_itivp_dot/actions](https://github.com/Fira-git/University_7_itivp_dot/actions)

---

## 📬 Контакты и уведомления

* **Telegram-бот уведомлений CI/CD:** [@Campus_Emerald_bot](https://t.me/Campus_Emerald_bot)
* **Репозиторий разработчика:** [https://github.com/Fira-git/University_7_itivp_dot](https://github.com/Fira-git/University_7_itivp_dot) *(рабочая ветка деплоя — `ipr22`)*

---

## 🛠 Технологический стек

* **Frontend:** React, Vite, React Router, CSS
* **Backend:** Node.js, Express, Sequelize ORM, Joi (валидация), Multer (работа с файлами)
* **База данных:** PostgreSQL (облачный хостинг **Neon**)
* **Безопасность:** JWT-аутентификация, `bcrypt` (хеширование паролей), ролевая модель (`student` / `teacher`) с защитой регистрации преподавателя инвайт-кодом (`TEACHER_INVITE_CODE`), `helmet`, `cors`, `express-rate-limit`
* **DevOps и Observability:** GitHub Actions, Render, Vercel, Sentry (`@sentry/node`), Winston + Better Stack (`@logtail/node`, `@logtail/winston`), UptimeRobot

---

## ✨ Основной функционал

1. **Разграничение прав доступа (RBAC):** отдельные рабочие кабинеты для преподавателя и студента; защита маршрутов на клиенте и сервере.
2. **Управление заданиями и группами:** создание учебных заданий, привязка к учебным группам, контроль сроков сдачи (дедлайнов) и защита исторической целостности опубликованных работ.
3. **Проверка и обратная связь:** отправка решений студентами, выставление оценок, комментарии преподавателя и отправка работ на доработку (статус *«На доработке»*).
4. **Аналитика и отчетность:** сводная статистика успеваемости по сдачам и выгрузка ведомостей в формат **CSV**.

---

## 🚀 Инструкция по локальному запуску

### Предварительные требования
* **Node.js** версии 20+
* Доступная база данных **PostgreSQL** (локальная или облачная строка подключения Neon)
* **Git**

### 1. Клонирование репозитория
```bash
git clone https://github.com/Fira-git/University_7_itivp_dot.git
cd University_7_itivp_dot
git checkout ipr22
```

### 2. Настройка переменных окружения (Backend)
Создайте файл `.env` в корне проекта и укажите параметры окружения:
```env
PORT=3000
NODE_ENV=development
DATABASE_URL=postgresql://user:password@host/dbname?sslmode=require
JWT_SECRET=your_jwt_secret_key
TEACHER_INVITE_CODE=your_teacher_invite_code
CLIENT_URL=http://localhost:5173

# Опционально (для мониторинга и логирования в продакшене):
SENTRY_DSN=
LOGTAIL_SOURCE_TOKEN=
LOGTAIL_ENDPOINT=
```

### 3. Установка зависимостей и запуск Backend
В первом терминале (из корня проекта):
```bash
npm install
npm start
```
Сервер запустится по адресу `http://localhost:3000`. Проверить статус можно по маршруту `http://localhost:3000/health`.

### 4. Настройка и запуск Frontend
Во втором терминале перейдите в каталог `client`:
```bash
cd client
npm install
```
При необходимости создайте файл `client/.env`:
```env
VITE_API_URL=http://localhost:3000
```
Запустите клиентское приложение:
```bash
npm run dev
```
Интерфейс приложения будет доступен в браузере по адресу `http://localhost:5173`.

---

## 📁 Структура проекта

```text
University_7_itivp_dot/
├── .github/workflows/deploy.yml  # CI/CD пайплайн GitHub Actions + уведомления в Telegram
├── client/                       # Клиентское приложение (React + Vite)
├── config/                       # Конфигурация подключения к БД PostgreSQL (Sequelize)
├── controllers/                  # Обработчики бизнес-логики API
├── middleware/                   # Проверки JWT, ролей и валидации
├── models/                       # ORM-модели данных
├── routes/                       # Маршруты REST API (/auth, /assignments)
├── utils/logger.js               # Настройка логирования Winston + Better Stack
├── server.js                     # Точка входа сервера, эндпоинты /health, /metrics и Sentry
└── package.json                  # Зависимости и скрипты серверной части
```