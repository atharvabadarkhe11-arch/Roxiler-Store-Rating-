import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import Loading from '../../components/Loading';

export default function UserStores() {
  const [stores, setStores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ name: '', address: '' });
  const [sortBy, setSortBy] = useState('name');
  const [sortOrder, setSortOrder] = useState('asc');
  const [ratingModal, setRatingModal] = useState(null); // { storeId, current, name }
  const [ratingValue, setRatingValue] = useState(5);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const fetchStores = () => {
    setLoading(true);
    const params = { ...filters, sortBy, sortOrder };
    Object.keys(params).forEach((k) => !params[k] && delete params[k]);
    api
      .get('/user/stores', { params })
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

  const openRating = (store) => {
    setRatingModal({ storeId: store.id, current: store.userRating, name: store.name });
    setRatingValue(store.userRating || 5);
    setError('');
    setSuccess('');
  };

  const submitRating = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await api.post('/user/ratings', {
        storeId: ratingModal.storeId,
        value: Number(ratingValue),
      });
      setSuccess(ratingModal.current ? 'Rating updated!' : 'Rating submitted!');
      setTimeout(() => {
        setRatingModal(null);
        fetchStores();
      }, 800);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to submit rating');
    }
  };

  return (
    <div className="container" style={{ paddingTop: '2rem', paddingBottom: '3rem' }}>
      <div className="page-header">
        <h1>Stores</h1>
      </div>

      <form className="filters" onSubmit={handleFilter}>
        <input
          placeholder="Search by name"
          value={filters.name}
          onChange={(e) => setFilters({ ...filters, name: e.target.value })}
        />
        <input
          placeholder="Search by address"
          value={filters.address}
          onChange={(e) => setFilters({ ...filters, address: e.target.value })}
        />
        <button type="submit" className="btn btn-primary btn-sm">
          Search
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
                  Store Name {sortBy === 'name' && (sortOrder === 'asc' ? '↑' : '↓')}
                </th>
                <th onClick={() => handleSort('address')}>
                  Address {sortBy === 'address' && (sortOrder === 'asc' ? '↑' : '↓')}
                </th>
                <th>Overall Rating</th>
                <th>Your Rating</th>
                <th>Action</th>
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
                    <td style={{ maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {s.address}
                    </td>
                    <td className="rating-stars">{s.overallRating ?? '—'}</td>
                    <td className="rating-stars">{s.userRating ?? 'Not rated'}</td>
                    <td>
                      <button className="btn btn-primary btn-sm" onClick={() => openRating(s)}>
                        {s.userRating ? 'Modify' : 'Rate'}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {ratingModal && (
        <div className="modal-overlay" onClick={() => setRatingModal(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>
              {ratingModal.current ? 'Update' : 'Submit'} Rating
            </h2>
            <p style={{ marginBottom: '1rem', color: '#64748b' }}>{ratingModal.name}</p>
            {error && <div className="alert alert-error">{error}</div>}
            {success && <div className="alert alert-success">{success}</div>}
            <form onSubmit={submitRating}>
              <div className="form-group">
                <label>Rating (1–5)</label>
                <select value={ratingValue} onChange={(e) => setRatingValue(e.target.value)}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      {n} ★
                    </option>
                  ))}
                </select>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setRatingModal(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Submit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
