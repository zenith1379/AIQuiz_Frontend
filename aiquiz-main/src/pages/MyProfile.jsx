import React, { useState, useEffect } from 'react';
import { useI18n } from '../i18n';
import { api } from '../services/api';

const MyProfile = () => {
  const { t } = useI18n();
  const [user, setUser] = useState(null);
  const [editing, setEditing] = useState(false);
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    dob: '',
    role: '',
    avatar: ''
  });

  useEffect(() => {
    loadUserData();
  }, []);

  const loadUserData = async () => {
    try {
      const userId = localStorage.getItem('userId');
      if (!userId) {
        console.log('No userId found');
        return;
      }

      // Try to get fresh data from server
      const userData = await api.getUser(userId);
      if (userData) {
        setUser(userData);
        setFormData({
          username: userData.username || '',
          email: userData.email || '',
          dob: userData.dob || '',
          role: userData.role || 'student',
          avatar: userData.avatar || ''
        });
        if (userData.avatar) {
          setAvatarPreview(userData.avatar);
        }
        // Update localStorage with fresh data
        localStorage.setItem('user', JSON.stringify(userData));
      } else {
        // Fallback to localStorage if server fails
        const localUser = localStorage.getItem('user');
        if (localUser) {
          const parsed = JSON.parse(localUser);
          setUser(parsed);
          setFormData({
            username: parsed.username || '',
            email: parsed.email || '',
            dob: parsed.dob || '',
            role: parsed.role || 'student',
            avatar: parsed.avatar || ''
          });
          if (parsed.avatar) {
            setAvatarPreview(parsed.avatar);
          }
        }
      }
    } catch (err) {
      console.error('Failed to load user data:', err);
      // Fallback to localStorage
      const localUser = localStorage.getItem('user');
      if (localUser) {
        const parsed = JSON.parse(localUser);
        setUser(parsed);
        setFormData({
          username: parsed.username || '',
          email: parsed.email || '',
          dob: parsed.dob || '',
          role: parsed.role || 'student',
          avatar: parsed.avatar || ''
        });
        if (parsed.avatar) {
          setAvatarPreview(parsed.avatar);
        }
      }
    }
  };

  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setAvatarFile(file);
      // Create preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setAvatarPreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSave = async () => {
    try {
      const userId = localStorage.getItem('userId');
      
      // If avatar file exists, convert to base64 and include in formData
      let dataToSend = { ...formData };
      if (avatarFile) {
        const reader = new FileReader();
        reader.onloadend = async () => {
          dataToSend.avatar = reader.result;
          const response = await api.updateUser(userId, dataToSend);
          const updatedUser = response.user || { ...user, ...dataToSend, user_id: userId };
          setUser(updatedUser);
          localStorage.setItem('user', JSON.stringify(updatedUser));
          localStorage.setItem('userAvatar', updatedUser.avatar || '');
          setEditing(false);
          setAvatarFile(null);
          alert(t('ProfileUpdated') || 'Profile updated successfully!');
        };
        reader.readAsDataURL(avatarFile);
      } else {
        const response = await api.updateUser(userId, dataToSend);
        const updatedUser = response.user || { ...user, ...dataToSend, user_id: userId };
        setUser(updatedUser);
        localStorage.setItem('user', JSON.stringify(updatedUser));
        localStorage.setItem('userAvatar', updatedUser.avatar || '');
        setEditing(false);
        alert(t('ProfileUpdated') || 'Profile updated successfully!');
      }
    } catch (e) {
      alert(t('FailedToUpdate') || 'Failed to update profile');
    }
  };

  if (!user) {
    return (
      <div className="profile-page">
        <div className="profile-card">
          <p>{t('PleaseLogin') || 'Please login to view your profile'}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="profile-page">
      <div className="profile-container">
        {/* Profile Header Card */}
        <div className="profile-card profile-header-card">
          <div className="profile-avatar-section">
            <div className="profile-avatar-large">
              {avatarPreview ? (
                <img src={avatarPreview} alt="Avatar" />
              ) : (
                <i className="bi bi-person-circle"></i>
              )}
            </div>
            {editing && (
              <div className="avatar-upload">
                <label className="avatar-upload-btn">
                  <i className="bi bi-camera-fill"></i>
                  <span>Change Photo</span>
                  <input 
                    type="file" 
                    accept="image/*"
                    onChange={handleAvatarChange}
                    style={{display: 'none'}}
                  />
                </label>
              </div>
            )}
          </div>
          <div className="profile-info">
            <h1>{user.username}</h1>
            <p className="profile-email">
              <i className="bi bi-envelope"></i>
              {user.email}
            </p>
            <span className={`role-badge ${user.role}`}>
              {user.role === 'teacher' ? 'Teacher' : 'Student'}
            </span>
          </div>
          {!editing && (
            <button className="btn-edit-profile" onClick={() => setEditing(true)}>
              <i className="bi bi-pencil-fill"></i>
              Edit Profile
            </button>
          )}
        </div>

        {/* Profile Details Card */}
        <div className="profile-card profile-details-card">
          <button className="btn-back-home" onClick={() => window.location.href = '/'}>
            <i className="bi bi-arrow-left"></i>
            Back to Home
          </button>
          <h2 className="section-title">
            <i className="bi bi-person-badge"></i>
            Personal Information
          </h2>
          
          <div className="profile-grid">
            <div className="profile-field">
              <label>
                <i className="bi bi-person"></i>
                Username
              </label>
              {editing ? (
                <input 
                  type="text" 
                  className="form-input" 
                  value={formData.username}
                  onChange={(e) => setFormData({...formData, username: e.target.value})}
                  placeholder="Enter username"
                />
              ) : (
                <div className="field-value">{user.username}</div>
              )}
            </div>

            <div className="profile-field">
              <label>
                <i className="bi bi-envelope"></i>
                Email
              </label>
              <div className="field-value readonly">{user.email}</div>
            </div>

            <div className="profile-field">
              <label>
                <i className="bi bi-calendar"></i>
                Date of Birth
              </label>
              {editing ? (
                <input 
                  type="date" 
                  className="form-input" 
                  value={formData.dob}
                  onChange={(e) => setFormData({...formData, dob: e.target.value})}
                />
              ) : (
                <div className="field-value">{user.dob || 'Not set'}</div>
              )}
            </div>

            <div className="profile-field">
              <label>
                Role
              </label>
              {editing ? (
                <select 
                  className="form-input" 
                  value={formData.role}
                  onChange={(e) => setFormData({...formData, role: e.target.value})}
                >
                  <option value="student">Student</option>
                  <option value="teacher">Teacher</option>
                </select>
              ) : (
                <div className="field-value-plain">{user.role}</div>
              )}
            </div>
          </div>

          {editing && (
            <div className="profile-actions">
              <button className="btn btn-cancel" onClick={() => {
                setEditing(false);
                setAvatarPreview(user.avatar);
                setAvatarFile(null);
              }}>
                <i className="bi bi-x-lg"></i>
                Cancel
              </button>
              <button className="btn btn-save" onClick={handleSave}>
                <i className="bi bi-check-lg"></i>
                Save Changes
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MyProfile;
