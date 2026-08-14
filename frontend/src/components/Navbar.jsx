import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="navbar-brand">
          StoreRatings
        </Link>
        <div className="navbar-actions">
          <span style={{ fontSize: '0.875rem', color: '#64748b' }}>
            {user?.name?.slice(0, 25)}
            {user?.name?.length > 25 ? '…' : ''} ({user?.role})
          </span>
          <Link to="/update-password" className="btn btn-secondary btn-sm">
            Change Password
          </Link>
          <button onClick={handleLogout} className="btn btn-danger btn-sm">
            Logout
          </button>
        </div>
      </div>
    </nav>
  );
}
