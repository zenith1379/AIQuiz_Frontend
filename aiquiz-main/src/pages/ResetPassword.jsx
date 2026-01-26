import React, { useState, useEffect } from 'react';
import { api } from '../services/api';

const ResetPassword = ({ setCurrentPage }) => {
  const [token, setToken] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    // Extract token from query parameters
    const params = new URLSearchParams(window.location.search);
    const tokenParam = params.get('token');
    if (tokenParam) {
      setToken(tokenParam);
    } else {
      setError('Invalid or missing reset token');
    }
  }, []);

  const handleResetPassword = async () => {
    setError('');

    if (!token) {
      setError('Invalid or missing reset token');
      return;
    }

    if (!password.trim() || !confirmPassword.trim()) {
      setError('Please enter both password fields');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters long');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);

    try {
      const data = await api.resetPassword({ token, password });
      if (data.error) {
        setError(data.error);
      } else {
        setSuccess(true);
        setTimeout(() => {
          setCurrentPage('login');
        }, 3000);
      }
    } catch (err) {
      console.error('Reset password error:', err);
      setError('Failed to reset password. The link may have expired.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-brand">
          <i className="bi bi-lightning-charge-fill"></i>
          <span>QuizMaker</span>
        </div>
        <h1>Reset Password</h1>
        <p className="text-muted">Enter your new password below</p>

        {success ? (
          <div className="alert alert-success">
            <i className="bi bi-check-circle me-2"></i>
            Password reset successful! Redirecting to login...
          </div>
        ) : (
          <>
            <div className="form-group">
              <label>New Password</label>
              <input 
                type="password" 
                className="form-control"
                value={password} 
                onChange={(e) => setPassword(e.target.value)}
                disabled={loading || !token}
                placeholder="Enter new password"
              />
            </div>
            <div className="form-group">
              <label>Confirm Password</label>
              <input 
                type="password" 
                className="form-control"
                value={confirmPassword} 
                onChange={(e) => setConfirmPassword(e.target.value)}
                disabled={loading || !token}
                placeholder="Confirm new password"
              />
            </div>
            {error && <div className="alert alert-danger mt-2">{error}</div>}
            <div className="auth-actions">
              <button 
                className="btn btn-primary w-100" 
                onClick={handleResetPassword}
                disabled={loading || !token}
              >
                {loading ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                    Resetting...
                  </>
                ) : (
                  <>
                    <i className="bi bi-check-circle me-2"></i>
                    Reset Password
                  </>
                )}
              </button>
            </div>
          </>
        )}

        <div className="auth-footer mt-3">
          Remember your password? <a href="#" onClick={(e) => { e.preventDefault(); setCurrentPage('login'); }}>Sign In</a>
        </div>
      </div>
    </div>
  );
};

export default ResetPassword;
