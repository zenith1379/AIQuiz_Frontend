import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import '../pages/CommunityPage.css';
import './AdminQuizApproval.css';

const AdminQuizApproval = () => {
  const [pendingQuizzes, setPendingQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedQuiz, setSelectedQuiz] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');

  useEffect(() => {
    loadPendingQuizzes();
  }, []);

  const loadPendingQuizzes = async () => {
    try {
      setLoading(true);
      const data = await api.get('/admin/quizzes/pending');
      setPendingQuizzes(data.data || []);
      setError(null);
    } catch (err) {
      console.error('Error loading pending quizzes:', err);
      setError('Failed to load pending quizzes');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (quizId) => {
    if (!confirm('Are you sure you want to approve this quiz?')) return;

    try {
      await api.put(`/admin/quizzes/${quizId}/approve`);
      alert('Quiz approved successfully!');
      loadPendingQuizzes();
    } catch (err) {
      console.error('Error approving quiz:', err);
      alert('Failed to approve quiz');
    }
  };

  const handleReject = async (quizId) => {
    if (!rejectionReason.trim()) {
      alert('Please provide a rejection reason');
      return;
    }

    try {
      await api.put(`/admin/quizzes/${quizId}/reject`, { reason: rejectionReason });
      alert('Quiz rejected successfully!');
      setSelectedQuiz(null);
      setRejectionReason('');
      loadPendingQuizzes();
    } catch (err) {
      console.error('Error rejecting quiz:', err);
      alert('Failed to reject quiz');
    }
  };

  if (loading) {
    return (
      <div className="admin-approval-container">
        <div className="loading-spinner">Loading...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="admin-approval-container">
        <div className="error-message">{error}</div>
      </div>
    );
  }

  return (
    <div className="admin-approval-container">
      <div className="admin-approval-header">
        <h1>
          <i className="bi bi-clipboard-check"></i>
          Quiz Approval Management
        </h1>
        <p>Review and approve community quiz submissions</p>
      </div>

      {pendingQuizzes.length === 0 ? (
        <div className="no-pending">
          <i className="bi bi-check-circle"></i>
          <p>No pending quizzes to review</p>
        </div>
      ) : (
        <div className="community-grid">
          {pendingQuizzes.map((quiz) => (
            <div key={quiz.quiz_id} className="community-quiz-card">
              <div className="community-card-header">
                <span className="community-quiz-category">
                  <i className="bi bi-folder"></i>
                  {quiz.category || 'General'}
                </span>
                <span className="pending-badge">
                  <i className="bi bi-clock"></i>
                  Pending
                </span>
              </div>

              <h3 className="community-quiz-title">{quiz.title}</h3>

              <div className="community-quiz-meta">
                <div className="meta-item">
                  <i className="bi bi-person"></i>
                  <span>{quiz.username}</span>
                </div>
                <div className="meta-item">
                  <i className="bi bi-calendar"></i>
                  <span>{new Date(quiz.created_at).toLocaleDateString()}</span>
                </div>
              </div>

              {quiz.description && (
                <p className="community-quiz-desc">{quiz.description}</p>
              )}

              <div className="approval-actions">
                <button
                  className="btn-approve"
                  onClick={() => handleApprove(quiz.quiz_id)}
                >
                  <i className="bi bi-check-circle"></i>
                  Approve
                </button>
                <button
                  className="btn-reject"
                  onClick={() => setSelectedQuiz(quiz)}
                >
                  <i className="bi bi-x-circle"></i>
                  Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {selectedQuiz && (
        <div className="rejection-modal" onClick={() => setSelectedQuiz(null)}>
          <div className="rejection-modal-content" onClick={(e) => e.stopPropagation()}>
            <h3>Reject Quiz: {selectedQuiz.title}</h3>
            <textarea
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="Please provide a reason for rejection..."
              rows="5"
            />
            <div className="modal-actions">
              <button
                className="btn-confirm-reject"
                onClick={() => handleReject(selectedQuiz.quiz_id)}
              >
                Confirm Rejection
              </button>
              <button
                className="btn-cancel"
                onClick={() => {
                  setSelectedQuiz(null);
                  setRejectionReason('');
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminQuizApproval;
