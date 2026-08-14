import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import Loading from '../../components/Loading';

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/admin/dashboard')
      .then((res) => setStats(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loading />;

  return (
    <div className="container" style={{ paddingTop: '2rem', paddingBottom: '3rem' }}>
      <div className="page-header">
        <h1>Admin Dashboard</h1>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <Link to="/admin/users" className="btn btn-secondary">
            Manage Users
          </Link>
          <Link to="/admin/stores" className="btn btn-secondary">
            Manage Stores
          </Link>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <h3>Total Users</h3>
          <div className="value">{stats?.totalUsers ?? 0}</div>
        </div>
        <div className="stat-card">
          <h3>Total Stores</h3>
          <div className="value">{stats?.totalStores ?? 0}</div>
        </div>
        <div className="stat-card">
          <h3>Total Ratings</h3>
          <div className="value">{stats?.totalRatings ?? 0}</div>
        </div>
      </div>
    </div>
  );
}
