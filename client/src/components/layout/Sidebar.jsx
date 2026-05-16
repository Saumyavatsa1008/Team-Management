import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function Sidebar({ isOpen, onClose }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const navTo = (path) => { navigate(path); onClose(); };
  const isActive = (path) => location.pathname === path || location.pathname.startsWith(path + '/');

  return (
    <>
      {isOpen && <div className="modal-overlay" style={{ zIndex: 99 }} onClick={onClose}></div>}
      <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <span style={{ fontSize: '1.5rem' }}>⚡</span>
          <span className="sidebar-logo gradient-text">TaskFlow</span>
        </div>

        <nav className="sidebar-nav">
          <div className="sidebar-section">Main</div>
          <button className={`sidebar-nav-item ${isActive('/dashboard') ? 'active' : ''}`} onClick={() => navTo('/dashboard')}>
            📊 Dashboard
          </button>
          <button className={`sidebar-nav-item ${isActive('/projects') ? 'active' : ''}`} onClick={() => navTo('/projects')}>
            📁 Projects
          </button>
        </nav>

        <div className="sidebar-footer">
          <img className="avatar" src={user?.avatar || `https://ui-avatars.com/api/?name=${user?.name}&background=6366f1&color=fff`} alt={user?.name} />
          <div className="sidebar-user-info">
            <div className="name">{user?.name}</div>
            <div className="email">{user?.email}</div>
          </div>
          <button className="btn-icon" onClick={logout} title="Logout">↗</button>
        </div>
      </aside>
    </>
  );
}
