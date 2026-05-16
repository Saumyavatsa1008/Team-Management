import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { formatDate, isOverdue, getStatusLabel, getPriorityLabel } from '../utils/helpers';

export default function ProjectDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [userRole, setUserRole] = useState('member');
  const [loading, setLoading] = useState(true);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [showMemberModal, setShowMemberModal] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [taskForm, setTaskForm] = useState({ title: '', description: '', assignedTo: '', priority: 'medium', dueDate: '', status: 'todo' });
  const [memberEmail, setMemberEmail] = useState('');
  const [saving, setSaving] = useState(false);

  const isAdmin = userRole === 'admin';

  const fetchProject = async () => {
    try {
      const res = await api.get(`/projects/${id}`);
      setProject(res.data);
      setTasks(res.data.tasks || []);
      setUserRole(res.data.userRole);
    } catch (err) {
      toast.error('Failed to load project');
      navigate('/projects');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchProject(); }, [id]);

  const columns = [
    { key: 'todo', label: 'To Do', color: 'var(--info)' },
    { key: 'in_progress', label: 'In Progress', color: 'var(--warning)' },
    { key: 'done', label: 'Done', color: 'var(--success)' }
  ];

  const openCreateTask = () => {
    setEditingTask(null);
    setTaskForm({ title: '', description: '', assignedTo: '', priority: 'medium', dueDate: '', status: 'todo' });
    setShowTaskModal(true);
  };

  const openEditTask = (task) => {
    setEditingTask(task);
    setTaskForm({
      title: task.title,
      description: task.description || '',
      assignedTo: task.assignedTo?._id || '',
      priority: task.priority,
      dueDate: task.dueDate ? task.dueDate.split('T')[0] : '',
      status: task.status
    });
    setShowTaskModal(true);
  };

  const handleTaskSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingTask) {
        const res = await api.put(`/projects/${id}/tasks/${editingTask._id}`, taskForm);
        setTasks(tasks.map(t => t._id === editingTask._id ? res.data : t));
        toast.success('Task updated!');
      } else {
        const res = await api.post(`/projects/${id}/tasks`, taskForm);
        setTasks([res.data, ...tasks]);
        toast.success('Task created!');
      }
      setShowTaskModal(false);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save task');
    } finally {
      setSaving(false);
    }
  };

  const updateStatus = async (taskId, status) => {
    try {
      const res = await api.put(`/projects/${id}/tasks/${taskId}`, { status });
      setTasks(tasks.map(t => t._id === taskId ? res.data : t));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update status');
    }
  };

  const deleteTask = async (taskId) => {
    if (!confirm('Delete this task?')) return;
    try {
      await api.delete(`/projects/${id}/tasks/${taskId}`);
      setTasks(tasks.filter(t => t._id !== taskId));
      toast.success('Task deleted');
    } catch (err) {
      toast.error('Failed to delete task');
    }
  };

  const addMember = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post(`/projects/${id}/members`, { email: memberEmail });
      setProject(res.data);
      setMemberEmail('');
      toast.success('Member added!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add member');
    }
  };

  const removeMember = async (userId) => {
    if (!confirm('Remove this member?')) return;
    try {
      const res = await api.delete(`/projects/${id}/members/${userId}`);
      setProject(res.data);
      toast.success('Member removed');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to remove member');
    }
  };

  const deleteProject = async () => {
    if (!confirm('Delete this project and all its tasks? This cannot be undone.')) return;
    try {
      await api.delete(`/projects/${id}`);
      toast.success('Project deleted');
      navigate('/projects');
    } catch (err) {
      toast.error('Failed to delete project');
    }
  };

  if (loading) return <div className="loader-container"><div className="loader"></div></div>;
  if (!project) return null;

  return (
    <>
      <div className="page-header">
        <div>
          <h1>{project.name}</h1>
          {project.description && <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: 4 }}>{project.description}</p>}
        </div>
        <div className="project-actions">
          {isAdmin && <button className="btn btn-primary" onClick={openCreateTask}>+ Add Task</button>}
          {isAdmin && <button className="btn btn-secondary" onClick={() => setShowMemberModal(true)}>👥 Members</button>}
          {isAdmin && <button className="btn btn-danger btn-sm" onClick={deleteProject}>🗑</button>}
          <button className="btn btn-secondary btn-sm" onClick={() => navigate('/projects')}>← Back</button>
        </div>
      </div>

      <div className="page-body fade-in">
        {/* Members Bar */}
        <div className="members-section">
          <h3>Team Members ({project.members?.length || 0})</h3>
          <div className="members-list">
            {project.members?.map(m => (
              <div className="member-chip" key={m.user?._id}>
                <img className="avatar avatar-sm" src={m.user?.avatar} alt={m.user?.name} />
                {m.user?.name}
                <span className={`badge badge-${m.role}`} style={{ marginLeft: 4 }}>{m.role}</span>
                {isAdmin && m.user?._id !== user?._id && (
                  <button className="remove" onClick={() => removeMember(m.user._id)}>×</button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Kanban Board */}
        <div className="task-board">
          {columns.map(col => {
            const colTasks = tasks.filter(t => t.status === col.key);
            return (
              <div className="task-column" key={col.key}>
                <div className="task-column-header">
                  <span style={{ color: col.color }}>{col.label}</span>
                  <span className="count">{colTasks.length}</span>
                </div>
                <div className="task-column-body">
                  {colTasks.length === 0 ? (
                    <div className="empty-state" style={{ padding: '20px', fontSize: '0.8rem' }}><p>No tasks</p></div>
                  ) : (
                    colTasks.map(task => (
                      <div className="task-card" key={task._id} onClick={() => openEditTask(task)}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                          <span className={`badge badge-${task.priority}`}>{getPriorityLabel(task.priority)}</span>
                          {isAdmin && (
                            <button className="remove" onClick={(e) => { e.stopPropagation(); deleteTask(task._id); }} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '0.9rem' }}>🗑</button>
                          )}
                        </div>
                        <div className="task-card-title">{task.title}</div>
                        <div className="task-card-meta">
                          {task.assignedTo ? (
                            <img className="avatar avatar-sm" src={task.assignedTo.avatar} alt={task.assignedTo.name} title={task.assignedTo.name} />
                          ) : <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Unassigned</span>}
                          {task.dueDate && (
                            <span className={`due ${isOverdue(task.dueDate) && task.status !== 'done' ? 'overdue' : ''}`}>
                              📅 {formatDate(task.dueDate)}
                            </span>
                          )}
                        </div>
                        {/* Quick status change buttons */}
                        <div style={{ display: 'flex', gap: 4, marginTop: 8 }}>
                          {columns.filter(c => c.key !== task.status).map(c => (
                            <button key={c.key} className="btn btn-secondary btn-sm" style={{ fontSize: '0.65rem', padding: '3px 8px' }}
                              onClick={(e) => { e.stopPropagation(); updateStatus(task._id, c.key); }}>
                              → {c.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Task Create/Edit Modal */}
      {showTaskModal && (
        <div className="modal-overlay" onClick={() => setShowTaskModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editingTask ? 'Edit Task' : 'Create Task'}</h2>
              <button className="btn-icon" onClick={() => setShowTaskModal(false)}>✕</button>
            </div>
            <form onSubmit={handleTaskSubmit}>
              <div className="modal-body">
                {isAdmin ? (
                  <>
                    <div className="input-group">
                      <label>Title</label>
                      <input className="input" value={taskForm.title} onChange={e => setTaskForm({ ...taskForm, title: e.target.value })} required />
                    </div>
                    <div className="input-group">
                      <label>Description</label>
                      <textarea className="input" value={taskForm.description} onChange={e => setTaskForm({ ...taskForm, description: e.target.value })} />
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                      <div className="input-group">
                        <label>Priority</label>
                        <select className="input" value={taskForm.priority} onChange={e => setTaskForm({ ...taskForm, priority: e.target.value })}>
                          <option value="low">Low</option>
                          <option value="medium">Medium</option>
                          <option value="high">High</option>
                          <option value="critical">Critical</option>
                        </select>
                      </div>
                      <div className="input-group">
                        <label>Status</label>
                        <select className="input" value={taskForm.status} onChange={e => setTaskForm({ ...taskForm, status: e.target.value })}>
                          <option value="todo">To Do</option>
                          <option value="in_progress">In Progress</option>
                          <option value="done">Done</option>
                        </select>
                      </div>
                    </div>
                    <div className="input-group">
                      <label>Assign To</label>
                      <select className="input" value={taskForm.assignedTo} onChange={e => setTaskForm({ ...taskForm, assignedTo: e.target.value })}>
                        <option value="">Unassigned</option>
                        {project.members?.map(m => (
                          <option key={m.user?._id} value={m.user?._id}>{m.user?.name} ({m.user?.email})</option>
                        ))}
                      </select>
                    </div>
                    <div className="input-group">
                      <label>Due Date</label>
                      <input type="date" className="input" value={taskForm.dueDate} onChange={e => setTaskForm({ ...taskForm, dueDate: e.target.value })} />
                    </div>
                  </>
                ) : (
                  /* Members can only update status */
                  <div className="input-group">
                    <label>Update Status</label>
                    <select className="input" value={taskForm.status} onChange={e => setTaskForm({ ...taskForm, status: e.target.value })}>
                      <option value="todo">To Do</option>
                      <option value="in_progress">In Progress</option>
                      <option value="done">Done</option>
                    </select>
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowTaskModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Member Modal */}
      {showMemberModal && (
        <div className="modal-overlay" onClick={() => setShowMemberModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Manage Members</h2>
              <button className="btn-icon" onClick={() => setShowMemberModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <form onSubmit={addMember} style={{ display: 'flex', gap: 8 }}>
                <input className="input" style={{ flex: 1 }} placeholder="Enter email to invite" value={memberEmail}
                  onChange={e => setMemberEmail(e.target.value)} required type="email" />
                <button className="btn btn-primary" type="submit">Add</button>
              </form>
              <div style={{ marginTop: 16 }}>
                {project.members?.map(m => (
                  <div key={m.user?._id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border-color)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <img className="avatar" src={m.user?.avatar} alt={m.user?.name} />
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{m.user?.name}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{m.user?.email}</div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span className={`badge badge-${m.role}`}>{m.role}</span>
                      {m.user?._id !== user?._id && (
                        <button className="btn btn-danger btn-sm" onClick={() => removeMember(m.user._id)}>Remove</button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
