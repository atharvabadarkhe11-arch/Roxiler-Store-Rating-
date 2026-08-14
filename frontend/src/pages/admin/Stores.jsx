import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import Loading from '../../components/Loading';

export default function AdminStores() {
  const [stores, setStores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ name: '', email: '', address: '' });
  const [sortBy, setSortBy] = useState('name');
  const [sortOrder, setSortOrder] = useState('asc');
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({
    name: '',
    email: '',
    address: '',
    ownerName: '',
    ownerEmail: '',
    ownerPassword: '',
    ownerAddress: '',
  });
  const [error, setError] = useState('');

  const fetchStores = () => {
    setLoading(true);
    const params = { ...filters, sortBy, sortOrder };
    Object.keys(params).forEach((k) => !params[k] && delete params[k]);
    api
      .get('/admin/stores', { params })
      .then((res) => setStores(res.data.stores))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchStores();
  }, [sortBy, sortOrder]);

  const handleFilter = (e) => {
    e.preventDefault();
    fetchStores();
  };

  const handleSort = (field) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/admin/stores', form);
      setShowModal(false);
      setForm({
        name: '',
        email: '',
        address: '',
        ownerName: '',
        ownerEmail: '',
        ownerPassword: '',
        ownerAddress: '',
      });
      fetchStores();
    } catch (err) {
      setError(err.response?.data?.error || err.response?.data?.errors?.[0]?.msg || 'Failed');
    }
  };

  return (
    <div className="container" style={{ paddingTop: '2rem', paddingBottom: '3rem' }}>
      <div className="page-header">
        <h1>Stores</h1>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <Link to="/admin" className="btn btn-secondary">
            Dashboard
          </Link>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>
            Add Store
          </button>
        </div>
      </div>

      <form className="filters" onSubmit={handleFilter}>
        <input
          placeholder="Filter by name"
          value={filters.name}
          onChange={(e) => setFilters({ ...filters, name: e.target.value })}
        />
        <input
          placeholder="Filter by email"
          value={filters.email}
          onChange={(e) => setFilters({ ...filters, email: e.target.value })}
        />
        <input
          placeholder="Filter by address"
          value={filters.address}
          onChange={(e) => setFilters({ ...filters, address: e.target.value })}
        />
        <button type="submit" className="btn btn-primary btn-sm">
          Apply
        </button>
      </form>

      {loading ? (
        <Loading />
      ) : (
        <div className="card table-wrapper">
          <table>
            <thead>
              <tr>
                <th onClick={() => handleSort('name')}>
                  Name {sortBy === 'name' && (sortOrder === 'asc' ? '↑' : '↓')}
                </th>
                <th onClick={() => handleSort('email')}>
                  Email {sortBy === 'email' && (sortOrder === 'asc' ? '↑' : '↓')}
                </th>
                <th onClick={() => handleSort('address')}>
                  Address {sortBy === 'address' && (sortOrder === 'asc' ? '↑' : '↓')}
                </th>
                <th>Rating</th>
                <th>Owner</th>
              </tr>
            </thead>
            <tbody>
              {stores.length === 0 ? (
                <tr>
                  <td colSpan={5} className="empty-state">
                    No stores found
                  </td>
                </tr>
              ) : (
                stores.map((s) => (
                  <tr key={s.id}>
                    <td>{s.name}</td>
                    <td>{s.email}</td>
                    <td style={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {s.address}
                    </td>
                    <td className="rating-stars">{s.rating ?? '—'}</td>
                    <td>{s.owner?.name || '—'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 520 }}>
            <h2>Add Store + Owner</h2>
            {error && <div className="alert alert-error">{error}</div>}
            <form onSubmit={handleCreate}>
              <h3 style={{ fontSize: '0.9375rem', marginBottom: '0.75rem', color: '#475569' }}>
                Store Details
              </h3>
              <div className="form-group">
                <label>Store Name (20–60 chars)</label>
                <input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                  minLength={20}
                  maxLength={60}
                />
              </div>
              <div className="form-group">
                <label>Store Email</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label>Store Address</label>
                <textarea
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  required
                  maxLength={400}
                  rows={2}
                />
              </div>
              <h3 style={{ fontSize: '0.9375rem', margin: '1.25rem 0 0.75rem', color: '#475569' }}>
                Owner Details (new Store Owner)
              </h3>
              <div className="form-group">
                <label>Owner Name (20–60 chars)</label>
                <input
                  value={form.ownerName}
                  onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
                  required
                  minLength={20}
                  maxLength={60}
                />
              </div>
              <div className="form-group">
                <label>Owner Email</label>
                <input
                  type="email"
                  value={form.ownerEmail}
                  onChange={(e) => setForm({ ...form, ownerEmail: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label>Owner Password</label>
                <input
                  type="password"
                  value={form.ownerPassword}
                  onChange={(e) => setForm({ ...form, ownerPassword: e.target.value })}
                  required
                  minLength={8}
                  maxLength={16}
                />
              </div>
              <div className="form-group">
                <label>Owner Address</label>
                <textarea
                  value={form.ownerAddress}
                  onChange={(e) => setForm({ ...form, ownerAddress: e.target.value })}
                  required
                  maxLength={400}
                  rows={2}
                />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Store
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
