import React, { useState } from 'react';
import { useI18n } from '../i18n';
import './SettingsPage.css';

const SettingsPage = ({ isDarkMode, setIsDarkMode, lang, setLang }) => {
  const { t } = useI18n();
  const [notifications, setNotifications] = useState(true);
  const [dataSharing, setDataSharing] = useState(false);

  const handleSaveChanges = () => {
    // In a real app, you'd save these settings to a backend or local storage
    console.log('Settings saved:', {
      language: lang,
      theme: isDarkMode ? 'dark' : 'light',
      notifications,
      dataSharing,
    });
    alert(t('SettingsSaved'));
  };

  return (
    <div className="settings-page">
      {/* Modern Gradient Header */}
      <div className="settings-header">
        <div className="settings-header-content">
          <div className="settings-icon-wrapper">
            <i className="bi bi-gear-fill"></i>
          </div>
          <h1>{t('SettingsTitle')}</h1>
          <p>{t('SettingsSubtitle')}</p>
        </div>
      </div>

      {/* General Settings Card */}
      <div className="settings-card">
        <div className="settings-card-header">
          <i className="bi bi-sliders"></i>
          <h2>{t('General')}</h2>
        </div>
        <div className="settings-card-body">
          <div className="setting-item-modern">
            <div className="setting-label">
              <i className="bi bi-translate"></i>
              <label htmlFor="language">{t('Language')}</label>
            </div>
            <select 
              id="language" 
              name="language" 
              value={lang} 
              onChange={(e) => setLang(e.target.value)}
              className="modern-select"
            >
              <option value="en">🇺🇸 English</option>
              <option value="vi">🇻🇳 Tiếng Việt</option>
              <option value="ja">🇯🇵 日本語</option>
              <option value="zh">🇨🇳 中文</option>
            </select>
          </div>

          <div className="setting-item-modern">
            <div className="setting-label">
              <i className="bi bi-palette-fill"></i>
              <label htmlFor="theme">{t('Theme')}</label>
            </div>
            <select 
              id="theme" 
              name="theme" 
              value={isDarkMode ? 'dark' : 'light'} 
              onChange={(e) => setIsDarkMode(e.target.value === 'dark')}
              className="modern-select"
            >
              <option value="dark">{t('DarkMode')}</option>
              <option value="light">{t('LightMode')}</option>
            </select>
          </div>

          <div className="setting-item-modern">
            <div className="setting-label">
              <i className="bi bi-bell-fill"></i>
              <label htmlFor="notifications">{t('EnableNotifications')}</label>
            </div>
            <label className="modern-toggle">
              <input 
                type="checkbox" 
                id="notifications" 
                checked={notifications} 
                onChange={() => setNotifications(!notifications)} 
              />
              <span className="toggle-slider"></span>
            </label>
          </div>
        </div>
      </div>

      {/* Account Settings Card */}
      <div className="settings-card">
        <div className="settings-card-header">
          <i className="bi bi-person-circle"></i>
          <h2>{t('Account')}</h2>
        </div>
        <div className="settings-card-body">
          <div className="setting-item-modern">
            <div className="setting-label">
              <i className="bi bi-key-fill"></i>
              <label>{t('AccountActions')}</label>
            </div>
            <div className="setting-actions">
              <button className="btn-modern btn-modern-secondary">
                <i className="bi bi-shield-lock"></i>
                {t('ChangePassword')}
              </button>
              <button className="btn-modern btn-modern-danger">
                <i className="bi bi-trash3"></i>
                {t('DeleteAccount')}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Privacy Settings Card */}
      <div className="settings-card">
        <div className="settings-card-header">
          <i className="bi bi-shield-lock-fill"></i>
          <h2>{t('Privacy')}</h2>
        </div>
        <div className="settings-card-body">
          <div className="setting-item-modern">
            <div className="setting-label">
              <i className="bi bi-database-fill"></i>
              <label htmlFor="dataSharing">{t('AllowDataSharing')}</label>
            </div>
            <label className="modern-toggle">
              <input 
                type="checkbox" 
                id="dataSharing" 
                checked={dataSharing} 
                onChange={() => setDataSharing(!dataSharing)} 
              />
              <span className="toggle-slider"></span>
            </label>
          </div>
        </div>
      </div>

      {/* Save Button */}
      <button className="settings-save-btn-modern" onClick={handleSaveChanges}>
        <i className="bi bi-check-circle-fill"></i>
        {t('SaveChanges')}
      </button>
    </div>
  );
};

export default SettingsPage;
