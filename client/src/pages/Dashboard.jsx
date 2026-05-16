import { useState, useEffect } from 'react';
import api from '../services/api';
import { formatDate, isOverdue, getStatusLabel } from '../utils/helpers';

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/dashboard').then(res => setStats(res.data)).catch(console.error).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loader-container"><div className="loader"></div></div>;
  if (!stats) return null;

  const maxTasks = Math.max(...(stats.tasksPerUser?.map(u => u.total) || [1]), 1);

  return (
    <>
      <div className="page-header"><h1>📊 Dashboard</h1></div>
      <div className="page-body fade-in">
        <div className="stats-grid">
          <div className="stat-card"><div className="stat-icon">📋</div><div className="stat-value">{stats.totalTasks}</div><div className="stat-label">Total Tasks</div></div>
          <div className="stat-card"><div className="stat-icon">📝</div><div className="stat-value" style={{ color: 'var(--info)' }}>{stats.tasksByStatus.todo}</div><div className="stat-label">To Do</div></div>
          <div className="stat-card"><div className="stat-icon">🔄</div><div className="stat-value" style={{ color: 'var(--warning)' }}>{stats.tasksByStatus.in_progress}</div><div className="stat-label">In Progress</div></div>
          <div className="stat-card"><div className="stat-icon">✅</div><div className="stat-value" style={{ color: 'var(--success)' }}>{stats.tasksByStatus.done}</div><div className="stat-label">Done</div></div>
        </div>

        <div className="dashboard-grid">
          <div className="dashboard-section">
            <h3>👥 Team Workload</h3>
            {stats.tasksPerUser?.length > 0 ? (
              <div className="chart-bar-container">
                {stats.tasksPerUser.map(u => (
                  <div className="chart-bar-item" key={u._id}>
                    <span className="chart-bar-label">{u.user.name}</span>
                    <div className="chart-bar-track">
                      <div className="chart-bar-fill" style={{ width: `${(u.total / maxTasks) * 100}%`, background: 'var(--gradient-2)' }}></div>
                    </div>
                    <span className="chart-bar-value">{u.total}</span>
                  </div>
                ))}
              </div>
            ) : <div className="empty-state"><p>No tasks assigned yet</p></div>}
          </div>

          <div className="dashboard-section">
            <h3>⚠️ Overdue Tasks</h3>
            {stats.overdueTasks?.length > 0 ? (
              <div className="overdue-list">
                {stats.overdueTasks.map(t => (
                  <div className="overdue-item" key={t._id}>
                    <span className="task-name">{t.title}</span>
                    <span className="due-date">Due {formatDate(t.dueDate)}</span>
                  </div>
                ))}
              </div>
            ) : <div className="empty-state" style={{ padding: '30px' }}><p>🎉 No overdue tasks!</p></div>}
          </div>

          <div className="dashboard-section" style={{ gridColumn: '1 / -1' }}>
            <h3>🕐 Recent Activity</h3>
            {stats.recentTasks?.length > 0 ? (
              <div className="overdue-list">
                {stats.recentTasks.map(t => (
                  <div className="overdue-item" key={t._id} style={{ background: 'var(--bg-input)', borderColor: 'var(--border-color)' }}>
                    <span className="task-name">{t.title}</span>
                    <span className={`badge badge-${t.status}`}>{getStatusLabel(t.status)}</span>
                    <span className="due-date" style={{ color: 'var(--text-muted)' }}>{t.project?.name}</span>
                  </div>
                ))}
              </div>
            ) : <div className="empty-state" style={{ padding: '30px' }}><p>No recent tasks</p></div>}
          </div>
        </div>
      </div>
    </>
  );
}
