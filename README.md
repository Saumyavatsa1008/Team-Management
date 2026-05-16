# TaskFlow — Team Task Manager

A full-stack collaborative Team Task Management application built with the MERN stack (MongoDB, Express.js, React, Node.js).

## Features

- **User Authentication** — Signup/Login with JWT tokens
- **Project Management** — Create projects, add/remove members
- **Task Management** — Kanban board with To Do, In Progress, Done columns
- **Role-Based Access** — Admin (full control) vs Member (view & update assigned tasks)
- **Dashboard** — Task stats, team workload, overdue tasks, recent activity
- **Responsive Design** — Works on desktop and mobile

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Vite, React Router v6, Axios |
| Backend | Node.js, Express.js, Mongoose, JWT, bcryptjs |
| Database | MongoDB Atlas |
| Deployment | Railway |

## Setup Instructions

### Prerequisites
- Node.js (v18+)
- MongoDB Atlas account (free tier works)

### 1. Clone & Install

```bash
git clone <repo-url>
cd Team-Management

# Install backend dependencies
cd server
npm install

# Install frontend dependencies
cd ../client
npm install
```

### 2. Environment Variables

Create `server/.env`:

```env
PORT=5000
MONGO_URI=mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/team-task-manager
JWT_SECRET=your_secret_key_here
NODE_ENV=development
```

### 3. Run Locally

```bash
# Terminal 1 — Backend
cd server
npm run dev

# Terminal 2 — Frontend
cd client
npm run dev
```

Frontend runs on `http://localhost:3000`, backend on `http://localhost:5000`.

### 4. Build for Production

```bash
cd client
npm run build
```

The backend serves the built frontend in production mode.

## Deployment (Railway)

1. Push code to GitHub
2. Create new project on [Railway](https://railway.app)
3. Connect your GitHub repository
4. Add environment variables in Railway dashboard:
   - `MONGO_URI` — your MongoDB Atlas connection string
   - `JWT_SECRET` — a secure random string
   - `NODE_ENV=production`
5. Set build command: `cd client && npm install && npm run build`
6. Set start command: `cd server && npm start`
7. Deploy!

## API Endpoints

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/api/auth/signup` | Public | Register |
| POST | `/api/auth/login` | Public | Login |
| GET | `/api/auth/me` | Auth | Current user |
| GET | `/api/projects` | Auth | List projects |
| POST | `/api/projects` | Auth | Create project |
| GET | `/api/projects/:id` | Member | Project detail |
| PUT | `/api/projects/:id` | Admin | Update project |
| DELETE | `/api/projects/:id` | Admin | Delete project |
| POST | `/api/projects/:id/members` | Admin | Add member |
| DELETE | `/api/projects/:id/members/:uid` | Admin | Remove member |
| GET | `/api/projects/:pid/tasks` | Member | List tasks |
| POST | `/api/projects/:pid/tasks` | Admin | Create task |
| PUT | `/api/projects/:pid/tasks/:tid` | Member* | Update task |
| DELETE | `/api/projects/:pid/tasks/:tid` | Admin | Delete task |
| GET | `/api/dashboard` | Auth | Dashboard stats |

*Members can only update status of their assigned tasks.
