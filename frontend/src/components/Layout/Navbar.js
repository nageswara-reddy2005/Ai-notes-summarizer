import React from 'react';
import { Link, useLocation } from 'react-router-dom';

const Navbar = ({ user, onLogout }) => {
  const location = useLocation();

  const isActive = (path) => {
    return location.pathname === path ? 'nav-link active' : 'nav-link';
  };

  return (
    <nav className="navbar">
      <Link to="/dashboard" className="navbar-brand">
        📝 Meeting Notes
      </Link>
      
      <div className="navbar-nav">
        <Link to="/dashboard" className={isActive('/dashboard')}>
          Dashboard
        </Link>
        <Link to="/upload" className={isActive('/upload')}>
          Upload
        </Link>
        <Link to="/summary" className={isActive('/summary')}>
          Summarize
        </Link>
        
        <div style={{ marginLeft: '20px', display: 'flex', alignItems: 'center', gap: '15px' }}>
          <span style={{ color: '#adb5bd' }}>
            Welcome, {user.name}
          </span>
          <button 
            onClick={onLogout}
            className="btn btn-outline"
            style={{ padding: '6px 12px', fontSize: '14px' }}
          >
            Logout
          </button>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
