import React, { useState } from 'react';
import { api } from '../services/api';
import { useI18n } from '../i18n';
import { useAuth } from '../context/AuthContext';

const Login = ({ setCurrentPage }) => {
  const { t } = useI18n();
  const { persistUser } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotMessage, setForgotMessage] = useState('');
  const [forgotError, setForgotError] = useState('');

  const handleLogin = async () => {
    try {
      const data = await api.login({ email, password });
      if (data.error) {
        setError(data.error);
      } else {
        setError('');
        persistUser(data.user, data.token);
        
        // Redirect based on user role
        if (data.user.role === 'admin' || data.user.role === 'super_admin') {
          if (setCurrentPage) setCurrentPage('admin', { silent: true });
        } else {
          if (setCurrentPage) setCurrentPage('dashboard', { silent: true });
        }
      }
    } catch (err) {
      console.error('Login error:', err);
      setError(t('FailedToConnect') || 'Something went wrong. Please try again.');
    }
  };

  const handleForgotPassword = async () => {
    if (!forgotEmail.trim()) {
      setForgotError(t('PleaseEnterEmail') || 'Please enter your email address');
      return;
    }

    setForgotLoading(true);
    setForgotError('');
    setForgotMessage('');

    try {
      const data = await api.forgotPassword({ email: forgotEmail });
      if (data.error) {
        setForgotError(data.error);
      } else {
        setForgotMessage(data.message || t('ResetLinkSent'));
        setForgotEmail('');
        setTimeout(() => {
          setShowForgotPassword(false);
          setForgotMessage('');
        }, 3000);
      }
    } catch (err) {
      console.error('Forgot password error:', err);
      setForgotError(t('FailedToConnect') || 'Failed to send reset email. Please try again.');
    } finally {
      setForgotLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-brand">
          <i className="bi bi-lightning-charge-fill"></i>
          <span>QuizMaker</span>
        </div>
        <h1>{t('WelcomeBack')}</h1>
        <p className="text-muted">{t('SignInToContinue')}</p>

        <div className="form-group">
          <label>{t('EmailAddress')}</label>
          <input type="email" value={email} onChange={(e)=>setEmail(e.target.value)} />
        </div>
        <div className="form-group">
          <label>{t('Password')}</label>
          <input type="password" value={password} onChange={(e)=>setPassword(e.target.value)} />
        </div>
        <div className="d-flex justify-content-end mb-3">
          <a href="#" className="text-primary" style={{ fontSize: '0.9rem' }} onClick={(e) => { e.preventDefault(); setShowForgotPassword(true); }}>
            {t('ForgotPassword')}
          </a>
        </div>
        <div className="auth-actions">
          <button className="btn btn-primary" onClick={handleLogin}>
            <i className="bi bi-box-arrow-in-right"></i> {t('Login')}
          </button>
          {error && <p className="text-danger mt-2">{error}</p>}
        </div>
        <div className="auth-footer">
          {t('NoAccountPrompt')} <a href="#" onClick={(e) => { e.preventDefault(); setCurrentPage('register'); }}>{t('SignUp')}</a>
        </div>
      </div>

      {/* Forgot Password Modal */}
      {showForgotPassword && (
        <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">{t('ResetPasswordTitle')}</h5>
                <button type="button" className="btn-close" onClick={() => { setShowForgotPassword(false); setForgotError(''); setForgotMessage(''); }}></button>
              </div>
              <div className="modal-body">
                <p className="text-muted mb-3">{t('ResetPasswordLead')}</p>
                <div className="form-group">
                  <label>{t('EmailAddress')}</label>
                  <input 
                    type="email" 
                    className="form-control" 
                    value={forgotEmail} 
                    onChange={(e) => setForgotEmail(e.target.value)}
                    disabled={forgotLoading}
                    placeholder={t('EnterYourEmail')}
                  />
                </div>
                {forgotError && <div className="alert alert-danger mt-2">{forgotError}</div>}
                {forgotMessage && <div className="alert alert-success mt-2">{forgotMessage}</div>}
              </div>
              <div className="modal-footer">
                <button 
                  type="button" 
                  className="btn btn-secondary" 
                  onClick={() => { setShowForgotPassword(false); setForgotError(''); setForgotMessage(''); }}
                  disabled={forgotLoading}
                >
                  {t('Cancel')}
                </button>
                <button 
                  type="button" 
                  className="btn btn-primary" 
                  onClick={handleForgotPassword}
                  disabled={forgotLoading}
                >
                  {forgotLoading ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                      {t('Sending')}
                    </>
                  ) : (
                    t('SendResetLink')
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Login;
