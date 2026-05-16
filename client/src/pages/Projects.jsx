import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useToast } from '../context/ToastContext';

export default function Projects() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ name: '', description: '' });
  const [creating, setCreating] = useState(false);
  const navigate = useNavigate();
  const toast = useToast();

  useEffect(() => {
    api.get('/projects').then(res => setProjects(res.data)).catch(console.error).finally(() => setLoading(false));
  }, []);

  const createProject = async (e) => {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await api.post('/projects', form);
      setProjects([res.data, ...projects]);
      setShowModal(false);
      setForm({ name: '', description: '' });
      toast.success('Project created!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create project');
    } finally {
      setCreating(false);
    }
  };

  if (loading) return <div className="loader-container"><div className="loader"></div></div>;

  return (
    <>
      <div className="page-header">
        <h1>📁 Projects</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ New Project</button>
      </div>
      <div className="page-body fade-in">
        {projects.length === 0 ? (
          <div className="empty-state">
            <div className="icon">📁</div>
            <h3>No Projects Yet</h3>
            <p>Create your first project to get started</p>
            <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Create Project</button>
          </div>
        ) : (
          <div className="projects-grid">
            {projects.map(p => (
              <div className="project-card" key={p._id} onClick={() => navigate(`/projects/${p._id}`)}>
                <div className="project-card-header">
                  <h3>{p.name}</h3>
                  <span className="badge badge-admin">{p.members?.length || 0} members</span>
                </div>
                <p className="description">{p.description || 'No description'}</p>
                <div className="project-card-footer">
                  <div className="project-card-stats">
                    <span>📋 {p.taskCounts?.total || 0}</span>
                    <span style={{ color: 'var(--success)' }}>✓ {p.taskCounts?.done || 0}</span>
                    <span style={{ color: 'var(--warning)' }}>⟳ {p.taskCounts?.in_progress || 0}</span>
                  </div>
                  <div className="avatar-stack">
                    {p.members?.slice(0, 3).map(m => (
                      <img key={m.user?._id} className="avatar avatar-sm" src={m.user?.avatar} alt={m.user?.name} title={m.user?.name} />
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Create New Project</h2>
              <button className="btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={createProject}>
              <div className="modal-body">
                <div className="input-group">
                  <label>Project Name</label>
                  <input className="input" placeholder="My Awesome Project" value={form.name}
                    onChange={e => setForm({ ...form, name: e.target.value })} required />
                </div>
                <div className="input-group">
                  <label>Description (optional)</label>
                  <textarea className="input" placeholder="What is this project about?" value={form.description}
                    onChange={e => setForm({ ...form, description: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={creating}>
                  {creating ? 'Creating...' : 'Create Project'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
