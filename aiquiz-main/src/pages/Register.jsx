import React, { useMemo, useEffect, useState } from 'react';
import { api } from '../services/api';
import { useI18n } from '../i18n';

const Register = ({ setCurrentPage }) => {
  const { t } = useI18n();
  const [username, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [repeatPassword, setRepeatPassword] = useState('');
  const [role, setRole] = useState('student');
  const [dob, setDob] = useState('');
  const [subscribe, setSubscribe] = useState(false);

  const age = useMemo(() => {
    if (!dob) return null;
    const birth = new Date(dob);
    const now = new Date();
    let a = now.getFullYear() - birth.getFullYear();
    const m = now.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) a--;
    return a;
  }, [dob]);

  useEffect(() => { if (age !== null && age < 18) setRole('student'); }, [age]);

  const validatePassword = (pwd) => {
    if (pwd.length < 6) return t('PasswordMinLength');
    if (!/[^A-Za-z0-9]/.test(pwd)) return t('PasswordSpecialChar');
    if (!(/[A-Z]/.test(pwd) || /\d/.test(pwd))) return t('PasswordUpperOrDigit');
    return null;
  };

  const handleRegister = async () => {
    if (password !== repeatPassword) { alert(t('PasswordsDoNotMatch') || 'Passwords do not match'); return; }
    const pwError = validatePassword(password); if (pwError) { alert(pwError); return; }
    const computedRole = age !== null && age < 18 ? 'student' : role;
    try {
      const data = await api.register({ username, email, password, role: computedRole, dob });
      if (data.error) throw new Error(data.error);
      alert(t('RegistrationSuccessful') || data.message || 'Registration successful!');
      if (setCurrentPage) setCurrentPage('login');
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-brand">
          <i className="bi bi-person-plus-fill"></i>
          <span>{t('CreateAccount')}</span>
        </div>
        <div className="grid-2">
          <div className="form-group"><label>{t('YourName')}</label><input value={username} onChange={(e)=>setName(e.target.value)} /></div>
          <div className="form-group"><label>{t('YourEmail')}</label><input type="email" value={email} onChange={(e)=>setEmail(e.target.value)} /></div>
          <div className="form-group"><label>{t('DateOfBirth')}</label><input type="date" value={dob} onChange={(e)=>setDob(e.target.value)} /></div>
          <div className="form-group"><label>{t('RoleLabel')}</label>
            <select value={role} onChange={(e)=>setRole(e.target.value)}>
              <option value="student">{t('StudentRole')}</option>
              <option value="teacher">{t('TeacherRole')}</option>
            </select>
          </div>
          <div className="form-group"><label>{t('Password')}</label><input type="password" value={password} onChange={(e)=>setPassword(e.target.value)} /></div>
          <div className="form-group"><label>{t('RepeatPassword')}</label><input type="password" value={repeatPassword} onChange={(e)=>setRepeatPassword(e.target.value)} /></div>
          <div className="form-check"><input type="checkbox" checked={subscribe} onChange={(e)=>setSubscribe(e.target.checked)} /> <span>{t('SubscribeUpdates')}</span></div>
        </div>
        <div className="auth-actions"><button className="btn btn-primary" onClick={handleRegister}><i className="bi bi-person-plus-fill"></i> {t('Register')}</button></div>
        <div className="auth-footer">
          {t('HaveAccountPrompt')} <a href="#" onClick={(e) => { e.preventDefault(); setCurrentPage('login'); }}>{t('SignIn')}</a>
        </div>
      </div>
    </div>
  );
}

export default Register;
