import React, { useState } from 'react';
import { useI18n } from '../i18n';
import { useAuth } from '../context/AuthContext';
import './MobileMenu.css';

const MobileMenu = ({ currentPage, setCurrentPage, isDarkMode, setIsDarkMode, lang, setLang }) => {
  const { t } = useI18n();
  const { user, role, isAuthenticated, logout } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const userAvatar = user?.avatar || localStorage.getItem('userAvatar');

  const handleLogout = () => {
    logout();
    setCurrentPage('home');
    setIsOpen(false);
  };

  const go = (page) => {
    setCurrentPage(page);
    setIsOpen(false);
  };

  const MENU_ITEMS = [
    { id: 'home', label: t('Home'), icon: 'bi-house-fill', color: '#667eea' },
    { id: 'community', label: t('Community'), icon: 'bi-people-fill', color: '#4facfe' },
    { id: 'play', label: t('Library'), icon: 'bi-building', color: '#43e97b' },
    { id: 'game', label: t('Game'), icon: 'bi-controller', color: '#fa709a' },
    { id: 'dashboard', label: t('Dashboard'), icon: 'bi-graph-up', color: '#764ba2' },
    { id: 'todolist', label: t('Calendar') || 'Calendar', icon: 'bi-calendar3', color: '#f093fb' },
    { id: 'speaking', label: t('Speaking Practice') || 'Speaking Practice', icon: 'bi-mic-fill', color: '#4facfe' },
    { id: 'results', label: t('Results'), icon: 'bi-bar-chart-fill', color: '#00f2fe' },
    { id: 'ai', label: t('AICreate'), icon: 'bi-cpu-fill', color: '#667eea', highlight: true },
    { id: 'create', label: t('CreateActivity'), icon: 'bi-plus-circle-fill', color: '#38f9d7' },
    { id: 'profile', label: t('MyProfile'), icon: 'bi-person-circle', color: '#fee140' },
    { id: 'settings', label: t('Settings'), icon: 'bi-gear-fill', color: '#9ca3af' },
    { id: 'help', label: t('Help'), icon: 'bi-question-circle-fill', color: '#6b7280' }
  ];

  const ADMIN_ITEMS = [
    { id: 'dev', label: t('DevTools'), icon: 'bi-tools', allowedRoles: ['admin', 'super_admin'] },
    { id: 'search', label: t('UserDirectory') || 'User Directory', icon: 'bi-people-fill', allowedRoles: ['admin', 'super_admin'] },
    { id: 'admin', label: t('AdminPanel') || 'Admin Panel', icon: 'bi-shield-lock-fill', allowedRoles: ['super_admin'] }
  ];

  const canSeeRole = (allowedRoles) => {
    if (!allowedRoles || allowedRoles.length === 0) return true;
    return allowedRoles.includes(role);
  };

  return (
    <>
      {/* Hamburger Button - Fixed Position */}
      <button 
        className="mobile-menu-trigger"
        onClick={() => setIsOpen(true)}
        aria-label="Open Menu"
      >
        <i className="bi bi-list"></i>
      </button>

      {/* Mobile Menu Overlay */}
      {isOpen && (
        <div className="mobile-menu-overlay" onClick={() => setIsOpen(false)}>
          <div className="mobile-menu-drawer" onClick={(e) => e.stopPropagation()}>
            
            {/* Header */}
            <div className="mobile-menu-header">
              <div className="mobile-menu-profile">
                {isAuthenticated ? (
                  <>
                    <div className="profile-avatar">
                      {userAvatar ? (
                        <img src={userAvatar} alt="Profile" />
                      ) : (
                        <i className="bi bi-person-circle"></i>
                      )}
                    </div>
                    <div className="profile-info">
                      <div className="profile-name">{user?.username || 'User'}</div>
                      <div className="profile-role">{role || 'member'}</div>
                    </div>
                  </>
                ) : (
                  <div className="profile-guest">
                    <i className="bi bi-person-circle"></i>
                    <span>Guest</span>
                  </div>
                )}
              </div>
              <button 
                className="mobile-menu-close"
                onClick={() => setIsOpen(false)}
                aria-label="Close Menu"
              >
                <i className="bi bi-x-lg"></i>
              </button>
            </div>

            {/* Menu Items */}
            <div className="mobile-menu-content">
              <div className="mobile-menu-section">
                {MENU_ITEMS.map(item => (
                  <button
                    key={item.id}
                    className={`mobile-menu-item ${currentPage === item.id ? 'active' : ''} ${item.highlight ? 'highlight' : ''}`}
                    onClick={() => go(item.id)}
                    style={{ '--item-color': item.color }}
                  >
                    <div className="menu-item-icon">
                      <i className={`bi ${item.icon}`}></i>
                    </div>
                    <span className="menu-item-label">{item.label}</span>
                    {item.highlight && <i className="bi bi-stars menu-item-sparkle"></i>}
                    {currentPage === item.id && (
                      <div className="menu-item-indicator"></div>
                    )}
                  </button>
                ))}
              </div>

              {/* Admin Section */}
              {isAuthenticated && (role === 'admin' || role === 'super_admin') && (
                <div className="mobile-menu-section admin-section">
                  <div className="section-divider">
                    <span>ADMIN</span>
                  </div>
                  {ADMIN_ITEMS.filter(item => canSeeRole(item.allowedRoles)).map(item => (
                    <button
                      key={item.id}
                      className={`mobile-menu-item ${currentPage === item.id ? 'active' : ''}`}
                      onClick={() => go(item.id)}
                    >
                      <div className="menu-item-icon">
                        <i className={`bi ${item.icon}`}></i>
                      </div>
                      <span className="menu-item-label">{item.label}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="mobile-menu-footer">
              {/* Quick Actions */}
              <div className="footer-actions">
                <button 
                  className="footer-action-btn"
                  onClick={() => setIsDarkMode(!isDarkMode)}
                  title={isDarkMode ? t('LightMode') : t('DarkMode')}
                >
                  <i className={`bi ${isDarkMode ? 'bi-sun-fill' : 'bi-moon-fill'}`}></i>
                </button>
                <div className="language-dropdown-mobile">
                  <button className="footer-action-btn" title={t('Language')}>
                    <i className="bi bi-translate"></i>
                  </button>
                  <div className="language-options">
                    <button onClick={() => setLang('en')} className={lang === 'en' ? 'active' : ''}>
                      🇬🇧 EN
                    </button>
                    <button onClick={() => setLang('vi')} className={lang === 'vi' ? 'active' : ''}>
                      🇻🇳 VI
                    </button>
                    <button onClick={() => setLang('ja')} className={lang === 'ja' ? 'active' : ''}>
                      🇯🇵 JA
                    </button>
                    <button onClick={() => setLang('zh')} className={lang === 'zh' ? 'active' : ''}>
                      🇨🇳 ZH
                    </button>
                  </div>
                </div>
              </div>

              {/* Auth Buttons */}
              {isAuthenticated ? (
                <button className="footer-logout-btn" onClick={handleLogout}>
                  <i className="bi bi-box-arrow-right"></i>
                  {t('Logout')}
                </button>
              ) : (
                <div className="footer-auth-buttons">
                  <button className="btn-signin-mobile" onClick={() => go('login')}>
                    {t('SignIn')}
                  </button>
                  <button className="btn-signup-mobile" onClick={() => go('register')}>
                    {t('SignUp')}
                  </button>
                </div>
              )}
            </div>

          </div>
        </div>
      )}
    </>
  );
};

export default MobileMenu;
