import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { useI18n } from '../i18n';

const UsersPage = () => {
  const { t } = useI18n();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    try {
      const data = await api.getUsers();
      setUsers(Array.isArray(data) ? data : []);
      setError('');
    } catch (err) {
      console.error('Failed to load users:', err);
      setError('Failed to load users from server');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="dashboard-page">
      <div className="dashboard-header">
        <h1>All Users</h1>
        <p className="dashboard-subtitle">View all registered users in the system</p>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}
      
      {loading ? (
        <div className="text-center p-4">
          <i className="bi bi-hourglass-split" style={{fontSize: '2rem'}}></i>
          <p>Loading users...</p>
        </div>
      ) : users.length === 0 ? (
        <div className="text-center p-4">
          <i className="bi bi-people" style={{fontSize: '2rem', color: '#999'}}></i>
          <p className="text-muted">No users found</p>
        </div>
      ) : (
        <div className="recent-activities">
          <div className="activities-table">
            <div className="table-header">
              <div className="col-title">Username</div>
              <div className="col-type">Email</div>
              <div className="col-created">Date of Birth</div>
              <div className="col-participants">Role</div>
            </div>
            <div className="table-body">
              {users.map((user) => (
                <div key={user.id || user.user_id || `user-${user.username}`} className="table-row">
                  <div className="col-title">
                    <i className="bi bi-person-circle" style={{marginRight: '0.5rem'}}></i>
                    {user.username}
                  </div>
                  <div className="col-type">{user.email}</div>
                  <div className="col-created">
                    {user.dob ? new Date(user.dob).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : 'Not provided'}
                  </div>
                  <div className="col-participants">
                    <span className={`badge ${
                      user.role === 'super_admin' ? 'bg-danger' :
                      user.role === 'admin' ? 'bg-warning text-dark' :
                      user.role === 'teacher' ? 'badge-primary' : 
                      'badge-secondary'
                    }`}>
                      {user.role === 'super_admin' ? 'SUPER ADMIN' :
                       user.role === 'admin' ? 'ADMIN' :
                       user.role === 'teacher' ? 'TEACHER' :
                       user.role || 'STUDENT'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
          
          <div className="mt-4 p-3" style={{background: '#f9fafb', borderRadius: '12px'}}>
            <h4 style={{marginBottom: '1rem'}}>Statistics</h4>
            <div className="stats-grid" style={{gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))'}}>
              <div className="stat-card">
                <div className="stat-icon">
                  <i className="bi bi-people-fill"></i>
                </div>
                <div className="stat-content">
                  <p className="stat-label">Total Users</p>
                  <h3 className="stat-value">{users.length}</h3>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon">
                  <i className="bi bi-shield-lock-fill" style={{color: '#dc3545'}}></i>
                </div>
                <div className="stat-content">
                  <p className="stat-label">Admins</p>
                  <h3 className="stat-value">{users.filter(u => u.role === 'admin' || u.role === 'super_admin').length}</h3>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon">
                  <i className="bi bi-person-badge-fill"></i>
                </div>
                <div className="stat-content">
                  <p className="stat-label">Teachers</p>
                  <h3 className="stat-value">{users.filter(u => u.role === 'teacher').length}</h3>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon">
                  <i className="bi bi-mortarboard-fill"></i>
                </div>
                <div className="stat-content">
                  <p className="stat-label">Students</p>
                  <h3 className="stat-value">{users.filter(u => u.role === 'student' || !u.role).length}</h3>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UsersPage;
