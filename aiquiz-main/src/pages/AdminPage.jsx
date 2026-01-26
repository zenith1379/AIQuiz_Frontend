import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { useI18n } from '../i18n';
import { useAuth } from '../context/AuthContext';
import AdminQuizApproval from '../components/AdminQuizApproval';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { API_URL } from '../config';

const API_BASE = `${API_URL}/api`;

const AdminPage = () => {
  const { t } = useI18n();
  const { isAdmin, role } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editingUser, setEditingUser] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState('users');
  const [moderationQueue, setModerationQueue] = useState([]);
  const [feedbackQueue, setFeedbackQueue] = useState([]);
  const [trainingBatches, setTrainingBatches] = useState([]);
  const [selectedFeedbackIds, setSelectedFeedbackIds] = useState([]);
  const [batchName, setBatchName] = useState('');
  const [minFeedbackRating, setMinFeedbackRating] = useState('');
  const [quizTypesData, setQuizTypesData] = useState({
    multiple_choice: 0,
    true_false: 0,
    fill_blank: 0,
    matching: 0,
    other: 0
  });

  useEffect(() => {
    if (isAdmin) {
      loadUsers();
    }
  }, [isAdmin]);

  useEffect(() => {
    if (!isAdmin) return;
    if (activeTab === 'moderation') {
      loadModerationQueue();
    }
    if (activeTab === 'training') {
      loadFeedbackQueue();
      loadTrainingBatches();
    }
  }, [activeTab, isAdmin]);

  useEffect(() => {
    if (!isAdmin) return;
    if (activeTab !== 'training') return;
    loadFeedbackQueue();
  }, [minFeedbackRating, activeTab, isAdmin]);

  // Users array normalization
  let safeUsers = [];
  if (Array.isArray(users)) {
    safeUsers = users;
  } else if (users && typeof users === 'object') {
    const values = Object.values(users);
    if (values.every(u => typeof u === 'object' && (u.user_id || u.username))) {
      safeUsers = values;
    } else if (users.hasOwnProperty('user_id') || users.hasOwnProperty('username')) {
      safeUsers = [users];
    } else {
      safeUsers = [];
    }
  }

  const loadUsers = async () => {
    try {
      setLoading(true);
      const data = await api.getUsersWithStats();
      setUsers(data);
      setError('');
      // Load quiz types statistics
      await loadQuizTypesData();
    } catch (err) {
      setError('Failed to load users: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const loadQuizTypesData = async () => {
    try {
      // Fetch all quizzes from all users
      const response = await api.getAllQuizzes();
      console.log('Quiz Types - Raw API response:', response);
      const allQuizzes = Array.isArray(response) ? response : [];
      console.log('Quiz Types - Total quizzes found:', allQuizzes.length);
      
      // Count quiz types
      const typeCounts = {
        multiple_choice: 0,
        true_false: 0,
        fill_blank: 0,
        matching: 0,
        other: 0
      };
      
      allQuizzes.forEach((quiz, index) => {
        if (quiz.questions && Array.isArray(quiz.questions)) {
          console.log(`Quiz ${index + 1} - Questions found:`, quiz.questions.length);
          quiz.questions.forEach(q => {
            const type = (q.question_type || '').toLowerCase();
            console.log(`  - Question type: "${type}"`);
            if (type === 'multiple_choice' || type === 'multiple choice') {
              typeCounts.multiple_choice++;
            } else if (type === 'true_false' || type === 'true/false') {
              typeCounts.true_false++;
            } else if (type === 'fill_blank' || type === 'fill in the blank') {
              typeCounts.fill_blank++;
            } else if (type === 'matching') {
              typeCounts.matching++;
            } else if (type) {
              typeCounts.other++;
            }
          });
        } else {
          console.log(`Quiz ${index + 1} - No questions array found`);
        }
      });
      
      console.log('Quiz Types - Final counts:', typeCounts);
      setQuizTypesData(typeCounts);
    } catch (err) {
      console.error('Failed to load quiz types data:', err);
      console.error('Error details:', err.message, err.stack);
    }
  };

  const loadModerationQueue = async () => {
    try {
      setLoading(true);
      const data = await api.getCommunityModerationQueue();
      setModerationQueue(Array.isArray(data) ? data : []);
      setError('');
    } catch (err) {
      setError('Failed to load moderation queue: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const loadFeedbackQueue = async () => {
    try {
      const params = {};
      if (minFeedbackRating !== '') params.minRating = minFeedbackRating;
      const data = await api.getFeedbackQueue(params);
      setFeedbackQueue(Array.isArray(data) ? data : []);
    } catch (err) {
      console.warn('Failed to load feedback queue:', err);
      setFeedbackQueue([]);
    }
  };

  const loadTrainingBatches = async () => {
    try {
      const data = await api.getTrainingBatches();
      setTrainingBatches(Array.isArray(data) ? data : []);
    } catch (err) {
      console.warn('Failed to load training batches:', err);
      setTrainingBatches([]);
    }
  };

  const toggleFeedbackSelection = (id) => {
    setSelectedFeedbackIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const handleCreateBatch = async () => {
    try {
      if (!selectedFeedbackIds.length) {
        alert('Select at least 1 feedback item');
        return;
      }

      await api.createTrainingBatch({
        name: batchName || `batch_${new Date().toISOString()}`,
        feedbackIds: selectedFeedbackIds
      });

      setSelectedFeedbackIds([]);
      setBatchName('');
      await loadTrainingBatches();
      alert('Training batch created');
    } catch (err) {
      alert('Failed to create training batch: ' + err.message);
    }
  };

  const handleRoleChange = async (userId, newRole) => {
    try {
      const user = users.find(u => u.user_id === userId);
      await api.updateUser(userId, {
        username: user.username,
        email: user.email,
        dob: user.dob,
        role: newRole,
        avatar: user.avatar
      });
      setUsers(prev => prev.map(u => 
        u.user_id === userId ? { ...u, role: newRole } : u
      ));
      alert(t('ProfileUpdated') || 'Role updated successfully!');
    } catch (err) {
      alert('Failed to update role: ' + err.message);
    }
  };

  const handleDeleteUser = async (userId) => {
    if (!window.confirm(t('ConfirmDelete') || 'Are you sure you want to delete this user?')) {
      return;
    }

    try {
      await api.deleteUser(userId);
      setUsers(prev => prev.filter(u => u.user_id !== userId));
      alert('User deleted successfully!');
    } catch (err) {
      alert('Failed to delete user: ' + err.message);
    }
  };

  const filteredUsers = safeUsers.filter(u => 
    (u.username || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (u.email || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (!isAdmin) {
    return (
      <div className="dashboard-page">
        <div className="alert alert-warning">
          <i className="bi bi-shield-lock fs-1 text-warning"></i>
          <h3>Access Restricted</h3>
          <p>You need admin privileges to access dev tools.</p>
          <p>Current role: {role}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-page">
      {/* Modern Gradient Header */}
      <div style={{ 
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        borderRadius: '24px',
        padding: '2.5rem',
        marginBottom: '2rem',
        color: 'white',
        boxShadow: '0 20px 60px rgba(102, 126, 234, 0.3)',
        position: 'relative',
        overflow: 'hidden'
      }}>
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'url(\'data:image/svg+xml,<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 1440 320\"><path fill=\"%23ffffff\" fill-opacity=\"0.1\" d=\"M0,96L48,112C96,128,192,160,288,160C384,160,480,128,576,122.7C672,117,768,139,864,138.7C960,139,1056,117,1152,101.3C1248,85,1344,75,1392,69.3L1440,64L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z\"></path></svg>\') repeat-x bottom',
          opacity: 0.3
        }}></div>
        <div style={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '70px',
            height: '70px',
            background: 'rgba(255, 255, 255, 0.2)',
            borderRadius: '50%',
            backdropFilter: 'blur(10px)'
          }}>
            <i className="bi bi-tools" style={{ fontSize: '2rem' }}></i>
          </div>
          <div>
            <h1 style={{ margin: 0, fontWeight: '700', fontSize: '2rem', textShadow: '0 2px 10px rgba(0,0,0,0.2)' }}>
              {t('DevTools') || 'Dev Tools'}
            </h1>
            <p style={{ margin: '0.5rem 0 0 0', fontSize: '1rem', opacity: 0.95 }}>Development and debugging utilities</p>
          </div>
        </div>
      </div>

      {/* Modern Tab Navigation */}
      <div style={{ 
        background: 'white',
        borderRadius: '16px',
        padding: '1rem',
        marginBottom: '2rem',
        boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)',
        border: '1px solid rgba(0, 0, 0, 0.05)'
      }}>
        <div className="btn-group" role="group" style={{ width: '100%', flexWrap: 'wrap', gap: '0.5rem', display: 'flex' }}>
          <button
            className={`btn ${activeTab === 'users' ? 'btn-primary' : 'btn-outline-primary'}`}
            onClick={() => setActiveTab('users')}
            style={{ 
              flex: '1 1 auto', 
              minWidth: '160px',
              borderRadius: '12px',
              fontWeight: '600',
              padding: '0.75rem 1rem',
              transition: 'all 0.3s ease',
              background: activeTab === 'users' ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' : 'transparent',
              border: activeTab === 'users' ? 'none' : '2px solid rgba(102, 126, 234, 0.3)',
              color: activeTab === 'users' ? 'white' : '#667eea'
            }}
          >
            <i className="bi bi-people-fill me-2"></i> User Management
          </button>
          <button
            className={`btn ${activeTab === 'quiz-approval' ? 'btn-primary' : 'btn-outline-primary'}`}
            onClick={() => setActiveTab('quiz-approval')}
            style={{ 
              flex: '1 1 auto', 
              minWidth: '160px',
              borderRadius: '12px',
              fontWeight: '600',
              padding: '0.75rem 1rem',
              transition: 'all 0.3s ease',
              background: activeTab === 'quiz-approval' ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' : 'transparent',
              border: activeTab === 'quiz-approval' ? 'none' : '2px solid rgba(102, 126, 234, 0.3)',
              color: activeTab === 'quiz-approval' ? 'white' : '#667eea'
            }}
          >
            <i className="bi bi-clipboard-check me-2"></i> Quiz Approval
          </button>
          <button
            className={`btn ${activeTab === 'training' ? 'btn-primary' : 'btn-outline-primary'}`}
            onClick={() => setActiveTab('training')}
            style={{ 
              flex: '1 1 auto', 
              minWidth: '140px',
              borderRadius: '12px',
              fontWeight: '600',
              padding: '0.75rem 1rem',
              transition: 'all 0.3s ease',
              background: activeTab === 'training' ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' : 'transparent',
              border: activeTab === 'training' ? 'none' : '2px solid rgba(102, 126, 234, 0.3)',
              color: activeTab === 'training' ? 'white' : '#667eea'
            }}
          >
            <i className="bi bi-cpu me-2"></i> AI Training
          </button>
        </div>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      {/* User Management Tab */}
      {activeTab === 'users' && (
        <div className="card" style={{ padding: '2rem' }}>
          <div style={{ marginBottom: '1.5rem', display: 'flex', gap: '1rem', alignItems: 'center' }}>
            <input
              type="text"
              className="form-control"
              placeholder={t('SearchUsers') || 'Search users...'}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{ maxWidth: '400px' }}
            />
            <button className="btn btn-primary" onClick={loadUsers}>
              <i className="bi bi-arrow-clockwise"></i> {t('Refresh') || 'Refresh'}
            </button>
          </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px' }}>
            <div className="spinner-border text-primary" role="status">
              <span className="visually-hidden">Loading...</span>
            </div>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="table table-hover">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>{t('Avatar') || 'Avatar'}</th>
                  <th>{t('Username')}</th>
                  <th>{t('Email')}</th>
                  <th>{t('Role')}</th>
                  <th>Quizzes</th>
                  <th>Last Activity</th>
                  <th>{t('CreatedAt') || 'Joined'}</th>
                  <th>{t('Actions') || 'Actions'}</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map(user => (
                  <tr key={user.user_id}>
                    <td>{user.user_id}</td>
                    <td>
                      {user.avatar ? (
                        <img 
                          src={user.avatar} 
                          alt={user.username}
                          style={{
                            width: '40px',
                            height: '40px',
                            borderRadius: '50%',
                            objectFit: 'cover'
                          }}
                        />
                      ) : (
                        <div style={{
                          width: '40px',
                          height: '40px',
                          borderRadius: '50%',
                          background: '#e5e7eb',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}>
                          <span aria-hidden="true">
                            {(user.username || '?').charAt(0).toUpperCase()}
                          </span>
                        </div>
                      )}
                    </td>
                    <td><strong>{user.username}</strong></td>
                    <td>{user.email}</td>
                    <td>
                      <select
                        className="form-select form-select-sm"
                        value={user.role}
                        onChange={(e) => handleRoleChange(user.user_id, e.target.value)}
                        style={{ width: '120px' }}
                      >
                        <option value="student">{t('Student') || 'Student'}</option>
                        <option value="teacher">{t('Teacher') || 'Teacher'}</option>
                      </select>
                    </td>
                    <td>
                      <span className="badge bg-primary" style={{ fontSize: '0.9rem' }}>
                        {user.quiz_count || 0}
                      </span>
                    </td>
                    <td>
                      {user.last_activity ? (
                        <small style={{ color: '#6b7280' }}>
                          {new Date(user.last_activity).toLocaleDateString()}
                        </small>
                      ) : (
                        <small style={{ color: '#9ca3af' }}>Never</small>
                      )}
                    </td>
                    <td>
                      <small style={{ color: '#6b7280' }}>
                        {new Date(user.created_at).toLocaleDateString()}
                      </small>
                    </td>
                    <td>
                      <button
                        className="btn btn-sm btn-danger"
                        onClick={() => handleDeleteUser(user.user_id)}
                        title={t('Delete') || 'Delete'}
                      >
                        {t('Delete') || 'Delete'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {filteredUsers.length === 0 && (
              <div style={{ textAlign: 'center', padding: '40px', color: '#9ca3af' }}>
                <i className="bi bi-inbox" style={{ fontSize: '48px' }}></i>
                <p>{t('NoUsersFound') || 'No users found'}</p>
              </div>
            )}
          </div>
        )}

        <div style={{ marginTop: '2rem' }}>
          <div className="row g-3">
            <div className="col-md-3">
              <div className="card" style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', color: 'white', border: 'none', borderRadius: '16px' }}>
                <div className="card-body">
                  <h6 style={{ opacity: 0.9, marginBottom: '0.5rem' }}>{t('TotalUsers') || 'Total Users'}</h6>
                  <h2 style={{ margin: 0, fontWeight: 'bold' }}>{users.length}</h2>
                </div>
              </div>
            </div>
            <div className="col-md-3">
              <div className="card" style={{ background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)', color: 'white', border: 'none', borderRadius: '16px' }}>
                <div className="card-body">
                  <h6 style={{ opacity: 0.9, marginBottom: '0.5rem' }}>{t('Students') || 'Students'}</h6>
                  <h2 style={{ margin: 0, fontWeight: 'bold' }}>{users.filter(u => u.role === 'student').length}</h2>
                </div>
              </div>
            </div>
            <div className="col-md-3">
              <div className="card" style={{ background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)', color: 'white', border: 'none', borderRadius: '16px' }}>
                <div className="card-body">
                  <h6 style={{ opacity: 0.9, marginBottom: '0.5rem' }}>{t('Teachers') || 'Teachers'}</h6>
                  <h2 style={{ margin: 0, fontWeight: 'bold' }}>{users.filter(u => u.role === 'teacher').length}</h2>
                </div>
              </div>
            </div>
            <div className="col-md-3">
              <div className="card" style={{ background: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)', color: 'white', border: 'none', borderRadius: '16px' }}>
                <div className="card-body">
                  <h6 style={{ opacity: 0.9, marginBottom: '0.5rem' }}>{t('ActiveUsers') || 'Active Users'}</h6>
                  <h2 style={{ margin: 0, fontWeight: 'bold' }}>
                    {users.filter(u => {
                      const daysSince = u.last_activity 
                        ? Math.floor((Date.now() - new Date(u.last_activity).getTime()) / (1000 * 60 * 60 * 24))
                        : 999;
                      return daysSince <= 7;
                    }).length}
                  </h2>
                </div>
              </div>
            </div>
          </div>
          
          {/* Quiz Types Distribution Chart */}
          <div className="row g-3 mt-3">
            <div className="col-12">
              <div className="card" style={{ borderRadius: '16px', padding: '1.5rem', background: 'linear-gradient(135deg, rgba(102, 126, 234, 0.05) 0%, rgba(118, 75, 162, 0.05) 100%)' }}>
                <h5 style={{ marginBottom: '1.5rem', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <i className="bi bi-pie-chart-fill" style={{ color: '#667eea', fontSize: '1.5rem' }}></i>
                  Quiz Types Distribution
                  {Object.values(quizTypesData).reduce((a, b) => a + b, 0) === 0 && (
                    <span style={{ fontSize: '0.85rem', fontWeight: '400', color: '#888', marginLeft: '0.5rem' }}>
                      (No data yet)
                    </span>
                  )}
                </h5>
                {Object.values(quizTypesData).reduce((a, b) => a + b, 0) > 0 ? (
                  <ResponsiveContainer width="100%" height={350}>
                    <PieChart>
                      <Pie
                        data={[
                          { name: 'Multiple Choice', value: quizTypesData.multiple_choice, color: '#6366f1' },
                          { name: 'True/False', value: quizTypesData.true_false, color: '#8b5cf6' },
                          { name: 'Fill in Blank', value: quizTypesData.fill_blank, color: '#ec4899' },
                          { name: 'Matching', value: quizTypesData.matching, color: '#f59e0b' },
                          { name: 'Other', value: quizTypesData.other, color: '#10b981' }
                        ].filter(item => item.value > 0)}
                        cx="50%"
                        cy="50%"
                        startAngle={90}
                        endAngle={450}
                        labelLine={false}
                        label={({ name, value, percent }) => `${name}: ${value} (${(percent * 100).toFixed(0)}%)`}
                        outerRadius={120}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {[
                          { name: 'Multiple Choice', value: quizTypesData.multiple_choice, color: '#6366f1' },
                          { name: 'True/False', value: quizTypesData.true_false, color: '#8b5cf6' },
                          { name: 'Fill in Blank', value: quizTypesData.fill_blank, color: '#ec4899' },
                          { name: 'Matching', value: quizTypesData.matching, color: '#f59e0b' },
                          { name: 'Other', value: quizTypesData.other, color: '#10b981' }
                        ].filter(item => item.value > 0).map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#fff',
                          border: '1px solid #e5e7eb',
                          borderRadius: '12px',
                          boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
                        }}
                      />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div style={{ 
                    height: '350px', 
                    display: 'flex', 
                    flexDirection: 'column',
                    justifyContent: 'center', 
                    alignItems: 'center',
                    color: '#888'
                  }}>
                    <i className="bi bi-pie-chart" style={{ fontSize: '4rem', opacity: '0.3', marginBottom: '1rem' }}></i>
                    <p style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>No quiz data available</p>
                    <p style={{ fontSize: '0.9rem', opacity: '0.7' }}>Create some quizzes to see statistics</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
        </div>
      )}

      {/* Backend Test Tab */}
      {activeTab === 'backend' && (
        <div className="card" style={{ padding: '2rem' }}>
          <h4 className="mb-4">🔌 Backend Connection Test</h4>
          <div className="row g-3">
            <div className="col-md-6">
              <div className="card bg-light">
                <div className="card-body">
                  <h6><i className="bi bi-server"></i> API Base URL</h6>
                  <code>{api.API_URL || 'http://localhost:5000'}</code>
                  <button 
                    className="btn btn-sm btn-primary mt-2"
                    onClick={async () => {
                      try {
                        const data = await api.getUsers();
                        alert(`Backend connected! Fetched ${data.length} users.`);
                      } catch (err) {
                        alert(`Backend error: ${err.message}`);
                      }
                    }}
                  >
                    Test Connection
                  </button>
                </div>
              </div>
            </div>
            <div className="col-md-6">
              <div className="card bg-light">
                <div className="card-body">
                  <h6><i className="bi bi-person-badge"></i> Current Session</h6>
                  <p className="mb-1"><strong>User ID:</strong> {localStorage.getItem('userId')}</p>
                  <p className="mb-1"><strong>Role:</strong> {role}</p>
                  <p className="mb-1"><strong>Token:</strong> {localStorage.getItem('token') ? 'Present' : 'Missing'}</p>
                </div>
              </div>
            </div>
            <div className="col-12">
              <div className="card bg-light">
                <div className="card-body">
                  <h6><i className="bi bi-database"></i> LocalStorage State</h6>
                  <pre style={{ fontSize: '0.85rem', maxHeight: '300px', overflow: 'auto', background: '#f8f9fa', padding: '1rem', borderRadius: '4px' }}>
                    {JSON.stringify({
                      userId: localStorage.getItem('userId'),
                      username: localStorage.getItem('username'),
                      userRole: localStorage.getItem('userRole'),
                      userAvatar: localStorage.getItem('userAvatar') ? '[base64 data]' : null,
                      token: localStorage.getItem('token') ? '[JWT present]' : null
                    }, null, 2)}
                  </pre>
                  <button 
                    className="btn btn-sm btn-danger mt-2"
                    onClick={() => {
                      if (window.confirm('Clear all localStorage? You will be logged out.')) {
                        localStorage.clear();
                        window.location.reload();
                      }
                    }}
                  >
                    Clear LocalStorage
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Moderation Queue Tab */}
      {activeTab === 'moderation' && (
        <div className="card" style={{ padding: '2rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h4 className="mb-0">🧑‍🏫 Community Moderation Queue</h4>
            <button className="btn btn-sm btn-outline-primary" onClick={loadModerationQueue}>
              <i className="bi bi-arrow-clockwise"></i> Refresh
            </button>
          </div>
          <p style={{ color: '#6b7280' }}>
            Only Admin/SuperAdmin can approve and publish community submissions.
          </p>

          {loading ? (
            <div style={{ textAlign: 'center', padding: '40px' }}>
              <div className="spinner-border text-primary" role="status"></div>
            </div>
          ) : moderationQueue.length ? (
            <div className="table-responsive">
              <table className="table table-hover">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Question</th>
                    <th>Category</th>
                    <th>Difficulty</th>
                    <th>Submitted</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {moderationQueue.map((item) => {
                    const id = item.submission_id || item.id || item.queue_id;
                    return (
                      <tr key={id}>
                        <td>{id}</td>
                        <td style={{ maxWidth: 420 }}>
                          <div style={{ fontWeight: 600 }}>{item.text || item.question_text || item.question || '(no text)'}</div>
                          {Array.isArray(item.tags) && item.tags.length ? (
                            <div style={{ marginTop: 6 }}>
                              {item.tags.slice(0, 6).map(tag => (
                                <span key={tag} className="badge bg-secondary me-1">{tag}</span>
                              ))}
                            </div>
                          ) : null}
                        </td>
                        <td>{item.category || '-'}</td>
                        <td>{item.difficulty || '-'}</td>
                        <td>{item.submittedAt ? new Date(item.submittedAt).toLocaleString() : '-'}</td>
                        <td style={{ whiteSpace: 'nowrap' }}>
                          <button
                            className="btn btn-sm btn-success me-2"
                            onClick={async () => {
                              try {
                                await api.approveCommunityQuestion(id);
                                await loadModerationQueue();
                              } catch (err) {
                                alert('Approve failed: ' + err.message);
                              }
                            }}
                          >
                            Approve
                          </button>
                          <button
                            className="btn btn-sm btn-outline-danger"
                            onClick={async () => {
                              const reason = window.prompt('Reject reason (optional):') || '';
                              try {
                                await api.rejectCommunityQuestion(id, reason);
                                await loadModerationQueue();
                              } catch (err) {
                                alert('Reject failed: ' + err.message);
                              }
                            }}
                          >
                            Reject
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="alert alert-info">
              <i className="bi bi-inbox me-2"></i>
              No pending community submissions.
            </div>
          )}
        </div>
      )}

      {/* Quiz Approval Tab */}
      {activeTab === 'quiz-approval' && <AdminQuizApproval />}

      {/* AI Training Tab */}
      {activeTab === 'training' && (
        <div className="card" style={{ padding: '2rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h4 className="mb-0">HITL Feedback → Training Batches</h4>
            <button
              className="btn btn-sm btn-outline-primary"
              onClick={async () => {
                await loadFeedbackQueue();
                await loadTrainingBatches();
              }}
            >
              <i className="bi bi-arrow-clockwise"></i> Refresh
            </button>
          </div>

          <div className="row g-3" style={{ marginBottom: '1rem' }}>
            <div className="col-lg-3 col-md-4">
              <label className="form-label" style={{ fontSize: '0.9rem', color: '#374151' }}>
                Min rating (1–10)
              </label>
              <select
                className="form-select"
                value={minFeedbackRating}
                onChange={async (e) => {
                  const v = e.target.value;
                  setMinFeedbackRating(v);
                  setSelectedFeedbackIds([]);
                }}
              >
                <option value="">All</option>
                {Array.from({ length: 10 }, (_, i) => i + 1).map(v => (
                  <option key={v} value={String(v)}>{v}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="row g-3">
            <div className="col-lg-7">
              <div className="card bg-light">
                <div className="card-body">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                    <h6 className="mb-0">Feedback items ({feedbackQueue.length})</h6>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button
                        className="btn btn-sm btn-outline-primary"
                        onClick={() => {
                          if (selectedFeedbackIds.length === feedbackQueue.length) {
                            setSelectedFeedbackIds([]);
                          } else {
                            setSelectedFeedbackIds(feedbackQueue.map(item => item.feedback_id || item.id));
                          }
                        }}
                      >
                        {selectedFeedbackIds.length === feedbackQueue.length ? 'Deselect All' : 'Select All'}
                      </button>
                      {selectedFeedbackIds.length > 0 && (
                        <button
                          className="btn btn-sm btn-outline-danger"
                          onClick={async () => {
                            if (!confirm(`Delete ${selectedFeedbackIds.length} feedback items?`)) return;
                            try {
                              await Promise.all(
                                selectedFeedbackIds.map(id => 
                                  fetch(`${API_BASE}/admin/ai/feedback/${id}`, {
                                    method: 'DELETE',
                                    headers: api.getHeaders(),
                                  })
                                )
                              );
                              setSelectedFeedbackIds([]);
                              await loadFeedbackQueue();
                            } catch (error) {
                              console.error('Failed to delete feedback:', error);
                              alert('Failed to delete feedback items');
                            }
                          }}
                        >
                          Delete ({selectedFeedbackIds.length})
                        </button>
                      )}
                    </div>
                  </div>
                  {feedbackQueue.length ? (
                    <div style={{ maxHeight: 420, overflow: 'auto' }}>
                      {feedbackQueue.map(item => {
                        const id = item.feedback_id || item.id;
                        return (
                          <label key={id} className="d-flex gap-2 align-items-start" style={{ padding: '0.5rem 0', borderBottom: '1px solid #e5e7eb' }}>
                            <input
                              type="checkbox"
                              checked={selectedFeedbackIds.includes(id)}
                              onChange={() => toggleFeedbackSelection(id)}
                              style={{ marginTop: 4 }}
                            />
                            <div style={{ flex: 1 }}>
                              <div style={{ fontWeight: 600 }}>{item.question_text || '(no text)'}</div>
                              <div style={{ fontSize: '0.85rem', color: '#6b7280' }}>
                                Rating: {item.rating ?? '-'} / 10 • Type: {item.question_type || '-'}
                              </div>
                              {Array.isArray(item.tags) && item.tags.length ? (
                                <div style={{ marginTop: 6 }}>
                                  {item.tags.slice(0, 8).map(tag => (
                                    <span key={tag} className="badge bg-secondary me-1">{tag}</span>
                                  ))}
                                </div>
                              ) : null}
                              {item.notes ? (
                                <div style={{ marginTop: 6, fontSize: '0.85rem', color: '#374151' }}>{item.notes}</div>
                              ) : null}
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="alert alert-info mb-0">
                      No feedback items (or backend endpoint not implemented yet).
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="col-lg-5">
              <div className="card bg-light">
                <div className="card-body">
                  <h6 className="mb-3">Create training batch</h6>
                  <div className="mb-2">
                    <input
                      className="form-control"
                      placeholder="Batch name (optional)"
                      value={batchName}
                      onChange={(e) => setBatchName(e.target.value)}
                    />
                  </div>
                  <button className="btn btn-primary w-100" onClick={handleCreateBatch}>
                    <i className="bi bi-box-seam me-2"></i>
                    Package selected ({selectedFeedbackIds.length})
                  </button>
                </div>
              </div>

              <div className="card bg-light mt-3">
                <div className="card-body">
                  <h6 className="mb-3">Existing batches</h6>
                  {trainingBatches.length ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                      {trainingBatches.map(batch => {
                        const id = batch.batch_id || batch.id;
                        return (
                          <div key={id} style={{ border: '1px solid #e5e7eb', borderRadius: 8, padding: '0.75rem', background: 'white' }}>
                            <div style={{ fontWeight: 700 }}>{batch.name || id}</div>
                            <div style={{ fontSize: '0.85rem', color: '#6b7280' }}>
                              Items: {batch.item_count ?? batch.items?.length ?? '-'} • Status: {batch.status || 'draft'}
                            </div>
                            <div style={{ marginTop: 8, display: 'flex', gap: 8 }}>
                              <button
                                className="btn btn-sm btn-outline-success"
                                onClick={async () => {
                                  try {
                                    const response = await fetch(`${API_BASE}/admin/ai/training-batches/${id}/export`, {
                                      headers: api.getHeaders(),
                                    });
                                    if (!response.ok) throw new Error('Export failed');
                                    
                                    const blob = await response.blob();
                                    const url = window.URL.createObjectURL(blob);
                                    const a = document.createElement('a');
                                    a.href = url;
                                    a.download = `batch_${id}_${batch.name || 'export'}.csv`;
                                    document.body.appendChild(a);
                                    a.click();
                                    window.URL.revokeObjectURL(url);
                                    document.body.removeChild(a);
                                  } catch (err) {
                                    alert('Export failed: ' + err.message);
                                  }
                                }}
                              >
                                <i className="bi bi-download"></i> Export CSV
                              </button>
                              <button
                                className="btn btn-sm btn-outline-primary"
                                onClick={async () => {
                                  try {
                                    await api.approveTrainingBatch(id);
                                    await loadTrainingBatches();
                                  } catch (err) {
                                    alert('Approve failed: ' + err.message);
                                  }
                                }}
                              >
                                <i className="bi bi-check2-circle"></i> Approve
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="alert alert-info mb-0">No training batches yet.</div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Console Logs Tab */}
      {activeTab === 'logs' && (
        <div className="card" style={{ padding: '2rem' }}>
          <h4 className="mb-4">📄 Browser Console Viewer</h4>
          <div className="alert alert-info">
            <i className="bi bi-info-circle"></i> Open browser DevTools (F12) to view full console logs.
            This tab shows environment info.
          </div>
          <div className="card bg-light">
            <div className="card-body">
              <h6>Environment Variables</h6>
              <pre style={{ fontSize: '0.85rem', background: '#f8f9fa', padding: '1rem', borderRadius: '4px' }}>
                {JSON.stringify({
                  NODE_ENV: import.meta.env.MODE,
                  API_URL: import.meta.env.VITE_API_URL || 'http://localhost:5000',
                  BASE_URL: import.meta.env.BASE_URL
                }, null, 2)}
              </pre>
            </div>
          </div>
          <div className="card bg-light mt-3">
            <div className="card-body">
              <h6>Quick Actions</h6>
              <button 
                className="btn btn-sm btn-primary me-2"
                onClick={() => console.log('🔵 Manual log test from DevTools tab')}
              >
                Log to Console
              </button>
              <button 
                className="btn btn-sm btn-warning me-2"
                onClick={() => console.warn('Manual warning test from DevTools tab')}
              >
                Warn to Console
              </button>
              <button 
                className="btn btn-sm btn-danger"
                onClick={() => console.error('Manual error test from DevTools tab')}
              >
                Error to Console
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminPage;
