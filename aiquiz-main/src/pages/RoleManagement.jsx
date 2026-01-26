import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import './RoleManagement.css';

const RoleManagement = () => {
  const { isSuperAdmin } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterRole, setFilterRole] = useState('all');
  const [updating, setUpdating] = useState(null);

  const roles = ['user', 'teacher', 'admin', 'super_admin'];

  useEffect(() => {
    if (isSuperAdmin) {
      loadUsers();
    }
  }, [isSuperAdmin]);

  const loadUsers = async () => {
    try {
      setLoading(true);
      setError('');
      // Use same endpoint as UsersPage which works
      const data = await api.getUsers();
      
      // Load quiz counts for each user
      const usersWithQuizzes = await Promise.all(
        (Array.isArray(data) ? data : []).map(async (user) => {
          try {
            const quizzes = await api.getQuizzes(user.user_id || user.id);
            return {
              ...user,
              quiz_count: Array.isArray(quizzes) ? quizzes.length : 0
            };
          } catch (err) {
            return { ...user, quiz_count: 0 };
          }
        })
      );
      
      setUsers(usersWithQuizzes);
    } catch (err) {
      console.error('Load users error:', err);
      setError('Failed to load users. Please try again.');
      setUsers([]); // Set empty array on error
    } finally {
      setLoading(false);
    }
  };

  const handleRoleChange = async (userId, newRole) => {
    if (!window.confirm(`Change user role to "${newRole}"?`)) {
      return;
    }

    setUpdating(userId);
    try {
      await api.updateUserRole(userId, newRole);
      setUsers(prev => prev.map(u => 
        u.user_id === userId ? { ...u, role: newRole } : u
      ));
      alert('Role updated successfully!');
    } catch (err) {
      console.error('Update role error:', err);
      alert('Failed to update role: ' + err.message);
    } finally {
      setUpdating(null);
    }
  };

  const handleDeleteUser = async (userId, username) => {
    if (!window.confirm(`Are you sure you want to deactivate user "${username}"? This will set their role to 'inactive'.`)) {
      return;
    }

    setUpdating(userId);
    try {
      // User deactivation
      await api.updateUser(userId, { role: 'inactive', active: false });
      setUsers(prev => prev.filter(u => (u.user_id || u.id) !== userId));
      alert('User deactivated successfully!');
    } catch (err) {
      console.error('Delete user error:', err);
      alert('Failed to deactivate user: ' + err.message);
    } finally {
      setUpdating(null);
    }
  };

  const filteredUsers = Array.isArray(users) ? users.filter(user => {
    const matchesSearch = user.username?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         user.email?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRole = filterRole === 'all' || user.role === filterRole;
    return matchesSearch && matchesRole;
  }) : [];

  const getRoleBadgeClass = (role) => {
    const classes = {
      'super_admin': 'badge bg-danger',
      'admin': 'badge bg-warning',
      'teacher': 'badge bg-info',
      'user': 'badge bg-secondary'
    };
    return classes[role] || 'badge bg-secondary';
  };

  if (!isSuperAdmin) {
    return (
      <div className="text-center py-5">
        <i className="bi bi-shield-lock fs-1 text-warning"></i>
        <h3 className="mt-3">Restricted Area</h3>
        <p className="text-muted">Only super admins can manage roles.</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="text-center py-5">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
        <p className="mt-3">Loading users...</p>
      </div>
    );
  }

  return (
    <div className="role-management">      {/* Back Button */}
      <button 
        className="btn-back-home-role" 
        onClick={() => window.location.href = '/'}
      >
        <i className="bi bi-arrow-left"></i>
        Back to Home
      </button>
      {/* Modern Header */}
      <div className="role-management-header">
        <div className="role-management-header-content">
          <div className="role-header-icon">
            <i className="bi bi-shield-shaded"></i>
          </div>
          <div className="role-header-text">
            <h1>Role Management</h1>
            <p>Manage user roles and permissions across the platform</p>
          </div>
        </div>
      </div>

      {error && (
        <div className="alert alert-danger alert-dismissible fade show" role="alert">
          <i className="bi bi-exclamation-triangle me-2"></i>
          {error}
          <button type="button" className="btn-close" onClick={() => setError('')}></button>
        </div>
      )}

      {/* Modern Filters */}
      <div className="filter-card-modern">
        <div className="row g-3">
          <div className="col-md-8">
            <div className="input-group">
              <span className="input-group-text">
                <i className="bi bi-search"></i>
              </span>
              <input
                type="text"
                className="form-control"
                placeholder="Search by username or email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{ borderRadius: '0 10px 10px 0' }}
              />
            </div>
          </div>
          <div className="col-md-4">
            <select
              className="form-select"
              value={filterRole}
              onChange={(e) => setFilterRole(e.target.value)}
              style={{ borderRadius: '10px' }}
            >
              <option value="all">All Roles</option>
              {roles.map(role => (
                <option key={role} value={role}>
                  {role.replace('_', ' ').toUpperCase()}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Modern Statistics Cards */}
      <div className="stats-grid">
        <div className="stat-card-modern">
          <div className="stat-number">{users.length}</div>
          <div className="stat-label">Total Users</div>
        </div>
        {roles.map(role => (
          <div key={role} className="stat-card-modern">
            <div className="stat-number">{users.filter(u => u.role === role).length}</div>
            <div className="stat-label">{role.replace('_', ' ')}</div>
          </div>
        ))}
      </div>

      {/* Modern Users Table */}
      <div className="table-card-modern">
        <div className="table-responsive">
          <table className="table-modern">
            <thead>
              <tr>
                <th style={{ width: '60px' }}>ID</th>
                <th>User</th>
                <th>Email</th>
                <th style={{ width: '150px' }}>Role</th>
                <th style={{ width: '200px' }}>Change Role</th>
                <th style={{ width: '100px' }}>Quizzes</th>
                <th style={{ width: '80px' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan="7" className="text-center py-5">
                    <i className="bi bi-inbox fs-1 text-muted d-block mb-3"></i>
                    <p className="text-muted">No users found matching your criteria</p>
                  </td>
                </tr>
              ) : (
                filteredUsers.map(user => {
                  const userId = user.user_id || user.id;
                  return (
                  <tr key={userId}>
                    <td><strong>#{userId}</strong></td>
                    <td>
                      <div className="user-info-modern">
                        {user.avatar ? (
                          <img src={user.avatar} alt={user.username} className="avatar-modern" style={{ objectFit: 'cover' }} />
                        ) : (
                          <div className="avatar-modern">
                            {user.username?.charAt(0).toUpperCase()}
                          </div>
                        )}
                        <span className="user-name-modern">{user.username}</span>
                      </div>
                    </td>
                    <td>{user.email}</td>
                    <td>
                      <span className={`badge-modern badge-${user.role?.replace('_', '-')}`}>
                        {user.role?.replace('_', ' ')}
                      </span>
                    </td>
                    <td>
                      <select
                        className="select-modern"
                        value={user.role}
                        onChange={(e) => handleRoleChange(userId, e.target.value)}
                        disabled={updating === userId}
                      >
                        {roles.map(role => (
                          <option key={role} value={role}>
                            {role.replace('_', ' ').toUpperCase()}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <span className="badge bg-light text-dark" style={{ padding: '0.4rem 0.8rem', borderRadius: '20px', fontWeight: '600' }}>
                        {user.quiz_count || 0}
                      </span>
                    </td>
                    <td>
                      {updating === userId ? (
                        <div className="spinner-border spinner-border-sm text-primary" role="status">
                          <span className="visually-hidden">Updating...</span>
                        </div>
                      ) : (
                        <button
                          className="btn-action-modern btn-action-danger"
                          onClick={() => handleDeleteUser(userId, user.username)}
                          title="Deactivate User"
                        >
                          <i className="bi bi-trash"></i>
                        </button>
                      )}
                    </td>
                  </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modern Role Descriptions */}
      <div className="role-descriptions-modern">
        <h6>
          <i className="bi bi-info-circle-fill me-2"></i>
          Role Descriptions & Permissions
        </h6>
        <div className="row g-3">
          <div className="col-md-6">
            <div className="role-description-item">
              <span className="badge-modern badge-user">USER</span>
              <small className="text-muted">Can create and manage their own quizzes</small>
            </div>
          </div>
          <div className="col-md-6">
            <div className="role-description-item">
              <span className="badge-modern badge-teacher">TEACHER</span>
              <small className="text-muted">Can create quizzes and view student analytics</small>
            </div>
          </div>
          <div className="col-md-6">
            <div className="role-description-item">
              <span className="badge-modern badge-admin">ADMIN</span>
              <small className="text-muted">Can manage users and moderate content</small>
            </div>
          </div>
          <div className="col-md-6">
            <div className="role-description-item">
              <span className="badge-modern badge-super-admin">SUPER ADMIN</span>
              <small className="text-muted">Full system access and control</small>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RoleManagement;
