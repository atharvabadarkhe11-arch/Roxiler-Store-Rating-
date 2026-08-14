import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import Loading from '../../components/Loading';

export default function StoreOwnerDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/store-owner/dashboard')
      .then((res) => setData(res.data))
      .catch((err) => setError(err.response?.data?.error || 'Failed to load dashboard'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loading />;

  if (error) {
    return (
      <div className="container" style={{ paddingTop: '2rem' }}>
        <div className="alert alert-error">{error}</div>
      </div>
    );
  }

  return (
    <div className="container" style={{ paddingTop: '2rem', paddingBottom: '3rem' }}>
      <div className="page-header">
        <h1>Store Owner Dashboard</h1>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <h3>Store Name</h3>
          <div className="value" style={{ fontSize: '1.25rem' }}>
            {data.store?.name}
          </div>
        </div>
        <div className="stat-card">
          <h3>Average Rating</h3>
          <div className="value rating-stars">{data.averageRating ?? '—'}</div>
        </div>
        <div className="stat-card">
          <h3>Total Ratings</h3>
          <div className="value">{data.totalRatings ?? 0}</div>
        </div>
      </div>

      <div className="card">
        <h2 style={{ fontSize: '1.125rem', marginBottom: '1rem' }}>Users who rated your store</h2>
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Address</th>
                <th>Rating</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {data.raters?.length === 0 ? (
                <tr>
                  <td colSpan={5} className="empty-state">
                    No ratings yet
                  </td>
                </tr>
              ) : (
                data.raters.map((r) => (
                  <tr key={r.id + r.ratedAt}>
                    <td>{r.name}</td>
                    <td>{r.email}</td>
                    <td style={{ maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {r.address}
                    </td>
                    <td className="rating-stars">{r.rating} ★</td>
                    <td>{new Date(r.ratedAt).toLocaleDateString()}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
