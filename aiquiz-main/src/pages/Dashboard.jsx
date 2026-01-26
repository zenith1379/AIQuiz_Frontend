import React, { useState, useEffect } from 'react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { quizData } from '../data/quizDataSet';
import { api } from '../services/api';

const Dashboard = ({ setCurrentPage, searchQuery }) => {
  const [timeRange] = useState('6months');
  const [quizzes, setQuizzes] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filteredQuizzes, setFilteredQuizzes] = useState([]);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (!searchQuery || searchQuery.trim() === '') {
      setFilteredQuizzes(quizzes);
    } else {
      const query = searchQuery.toLowerCase();
      const filtered = quizzes.filter(quiz => 
        quiz.title?.toLowerCase().includes(query) ||
        quiz.description?.toLowerCase().includes(query)
      );
      setFilteredQuizzes(filtered);
    }
  }, [searchQuery, quizzes]);

  const loadData = async () => {
    try {
      const userId = localStorage.getItem('userId');
      if (!userId) {
        setError('Please login first');
        setLoading(false);
        return;
      }

      // Only fetch current user's quizzes
      const [quizzesData, usersData] = await Promise.all([
        api.getQuizzes(userId),
        api.getUsers()
      ]);

      setQuizzes(Array.isArray(quizzesData) ? quizzesData : []);
      setUsers(Array.isArray(usersData) ? usersData : []);
      setError('');
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
      setError('Failed to load data from server');
    } finally {
      setLoading(false);
    }
  };

  const monthlyData = quizData.monthly.map(item => ({
    month: item.month.substring(0, 3),
    quizzes: item.quizzes,
    participants: item.participants
  }));

  const quizTypeData = quizData.quizTypes.map(item => ({
    name: item.name,
    value: item.value,
    color: item.color
  }));

  const statsCards = [
    { label: 'Total Quizzes Created', value: loading ? '...' : quizzes.length, icon: 'bi-file-earmark-text' },
    { label: 'Total Users', value: loading ? '...' : users.length, icon: 'bi-people-fill' },
    { label: 'Avg. Score', value: `${quizData.stats.averageScore.toFixed(0)}%`, icon: 'bi-graph-up' },
    { label: 'Active This Month', value: quizData.stats.activeThisMonth, icon: 'bi-calendar-check' }
  ];

  return (
    <div className="dashboard-page">
      <div className="dashboard-header">
        <h1>Dashboard</h1>
        <p className="dashboard-subtitle">Track your quiz creation and performance metrics</p>
      </div>

      {/* Stats Cards */}
      <div className="stats-grid">
        {statsCards.map((stat, index) => (
          <div key={index} className="stat-card">
            <div className="stat-icon">
              <i className={`bi ${stat.icon}`}></i>
            </div>
            <div className="stat-content">
              <p className="stat-label">{stat.label}</p>
              <h3 className="stat-value">{stat.value}</h3>
            </div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="charts-grid">
        {/* Monthly Quiz Creation Chart */}
        <div className="chart-card">
          <h2 className="chart-title">Quiz Creation Over Time</h2>
          <p className="chart-subtitle">Number of quizzes created per month (Last 6 months)</p>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={monthlyData} margin={{ top: 5, right: 30, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="month" stroke="#6b7280" />
              <YAxis stroke="#6b7280" />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#fff',
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px'
                }}
              />
              <Legend />
              <Line
                type="monotone"
                dataKey="quizzes"
                stroke="#6366f1"
                strokeWidth={3}
                dot={{ fill: '#6366f1', r: 5 }}
                activeDot={{ r: 7 }}
                name="Quizzes Created"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Participants Chart */}
        <div className="chart-card">
          <h2 className="chart-title">Participant Engagement</h2>
          <p className="chart-subtitle">Monthly participant count</p>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={monthlyData} margin={{ top: 5, right: 30, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="month" stroke="#6b7280" />
              <YAxis stroke="#6b7280" />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#fff',
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px'
                }}
              />
              <Legend />
              <Bar
                dataKey="participants"
                fill="#8b5cf6"
                radius={[8, 8, 0, 0]}
                name="Participants"
              />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Quiz Type Distribution */}
        <div className="chart-card">
          <h2 className="chart-title">Quiz Type Distribution</h2>
          <p className="chart-subtitle">Breakdown by activity type</p>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={quizTypeData}
                cx="50%"
                cy="50%"
                startAngle={90}
                endAngle={450}
                labelLine={false}
                label={({ name, value }) => `${name}: ${value}`}
                outerRadius={100}
                fill="#8884d8"
                dataKey="value"
              >
                {quizTypeData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  backgroundColor: '#fff',
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px'
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Recent Activities */}
      <div className="recent-activities">
        <h2>My Quizzes {searchQuery && `- "${searchQuery}"`}</h2>
        {error && <div className="alert alert-danger">{error}</div>}
        {loading ? (
          <div className="text-center p-4">
            <i className="bi bi-hourglass-split" style={{fontSize: '2rem'}}></i>
            <p>Loading...</p>
          </div>
        ) : filteredQuizzes.length === 0 ? (
          <div className="text-center p-4">
            <i className="bi bi-inbox" style={{fontSize: '2rem', color: '#999'}}></i>
            <p className="text-muted">
              {searchQuery ? `No quizzes found matching "${searchQuery}"` : 'No quizzes yet. Create your first quiz!'}
            </p>
            {!searchQuery && (
              <button className="btn btn-primary mt-2" onClick={() => setCurrentPage('create')}>
                <i className="bi bi-plus-lg"></i> Create Quiz
              </button>
            )}
          </div>
        ) : (
          <div className="activities-table">
            <div className="table-header">
              <div className="col-title">Quiz Title</div>
              <div className="col-type">Quiz ID</div>
              <div className="col-created">Created</div>
              <div className="col-participants">User ID</div>
              <div className="col-score">Actions</div>
            </div>
            <div className="table-body">
              {filteredQuizzes.map((quiz) => (
                <div key={quiz.id} className="table-row">
                  <div className="col-title">{quiz.title || 'Untitled Quiz'}</div>
                  <div className="col-type">
                    <span className="badge">#{quiz.id}</span>
                  </div>
                  <div className="col-created">
                    {quiz.created_at ? new Date(quiz.created_at).toLocaleDateString() : 'N/A'}
                  </div>
                  <div className="col-participants">{quiz.user_id}</div>
                  <div className="col-score">
                    <button 
                      className="btn btn-sm btn-primary"
                      onClick={async () => {
                        try {
                          const questions = await api.getQuestions(quiz.id);
                          console.log('Quiz questions:', questions);
                          alert(`Quiz has ${questions.length} questions`);
                        } catch (err) {
                          console.error('Failed to load questions:', err);
                        }
                      }}
                    >
                      <i className="bi bi-eye"></i> View
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
