import React from 'react';
import { useI18n } from '../i18n';
import { useAuth } from '../context/AuthContext';
import SpeakingWidget from './SpeakingWidget';

const Navigation = ({ currentPage, setCurrentPage, isDarkMode, setIsDarkMode, lang, setLang, searchQuery, setSearchQuery }) => {
  const { t } = useI18n();
  const { user, role, isAuthenticated, logout } = useAuth();
  const [isSearchExpanded, setIsSearchExpanded] = React.useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false);
  const [isSpeakingOpen, setIsSpeakingOpen] = React.useState(false);
  const searchInputRef = React.useRef(null);
  const userAvatar = user?.avatar || localStorage.getItem('userAvatar');
  const userRole = role;

  const handleLogout = () => {
    logout();
    setCurrentPage('home');
  };

  const isLoggedIn = isAuthenticated;

  const closeMobileMenu = () => setIsMobileMenuOpen(false);

  const go = (page) => {
    closeMobileMenu();
    setCurrentPage(page);
  };

  return (
    <nav className="navbar">
      <div className="navbar-container">
        <div className="navbar-brand" onClick={() => setCurrentPage('home')}>
          <i className="bi bi-lightning-charge-fill"></i>
          <span>QuizMaker</span>
        </div>

        <button
          type="button"
          className="navbar-mobile-toggle"
          aria-label={t('OpenMenu')}
          onClick={() => setIsMobileMenuOpen(true)}
        >
          <i className="bi bi-list"></i>
        </button>

        <div className="navbar-actions">
          <button 
            className="btn-speaking"
            onClick={() => setIsSpeakingOpen(true)}
            title={t('SpeakWithAI') || 'Speak with AI'}
          >
            <i className="bi bi-mic-fill"></i>
          </button>
          <button 
            className="btn-theme-toggle"
            onClick={() => setIsDarkMode(!isDarkMode)}
            title={isDarkMode ? t('LightMode') : t('DarkMode')}
          >
            <i className={`bi ${isDarkMode ? 'bi-sun-fill' : 'bi-moon-fill'}`}></i>
          </button>
          <div className="language-selector">
            <button className="btn-language" title={t('Language')}>
              <i className="bi bi-translate"></i>
            </button>
            <div className="language-dropdown">
              <button onClick={() => setLang('en')} className={lang === 'en' ? 'active' : ''}>
                <span className="flag">🇬🇧</span> English
              </button>
              <button onClick={() => setLang('vi')} className={lang === 'vi' ? 'active' : ''}>
                <span className="flag">🇻🇳</span> Tiếng Việt
              </button>
              <button onClick={() => setLang('ja')} className={lang === 'ja' ? 'active' : ''}>
                <span className="flag">🇯🇵</span> 日本語
              </button>
              <button onClick={() => setLang('zh')} className={lang === 'zh' ? 'active' : ''}>
                <span className="flag">🇨🇳</span> 中文
              </button>
            </div>
          </div>
          <button 
            className="btn btn-primary"
            onClick={() => setCurrentPage('create')}
          >
            <i className="bi bi-plus-lg"></i>
            {t('CreateActivityCTA')}
          </button>
          <button 
            className="btn-upgrade"
            onClick={() => setCurrentPage('payment')}
          >
            <i className="bi bi-credit-card"></i> {t('Subscription')}
          </button>
          {!isLoggedIn ? (
            <>
              <button className="btn-signin" onClick={() => setCurrentPage('login')}>
                {t('SignIn')}
              </button>
              <button className="btn-signup" onClick={() => setCurrentPage('register')}>
                {t('SignUp')}
              </button>
            </>
          ) : (
            <div className="account-dropdown-container">
              <button className="btn-user" title={t('MyProfile')}>
                {userAvatar ? (
                  <img src={userAvatar} alt="Profile" style={{width: '32px', height: '32px', borderRadius: '50%', objectFit: 'cover'}} />
                ) : (
                  <i className="bi bi-person-circle"></i>
                )}
              </button>
              <div className="account-dropdown">
                <button onClick={() => setCurrentPage('profile')}>
                  <i className="bi bi-person"></i> {t('MyProfile')}
                </button>
                <button onClick={() => setCurrentPage('dashboard')}>
                  <i className="bi bi-file-earmark-text"></i> {t('MyActivities')}
                </button>
                <button onClick={() => setCurrentPage('results')}>
                  <i className="bi bi-graph-up"></i> {t('MyResults')}
                </button>
                {(userRole === 'admin' || userRole === 'super_admin') && (
                  <>
                    <div className="dropdown-divider"></div>
                    <button onClick={() => setCurrentPage('admin')} style={{color: '#dc3545', fontWeight: '600'}}>
                      <i className="bi bi-shield-lock-fill"></i> {t('AdminPanelLabel')}
                    </button>
                  </>
                )}
                <div className="dropdown-divider"></div>
                <button onClick={handleLogout} className="logout-btn">
                  <i className="bi bi-box-arrow-right"></i> {t('Logout')}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {isMobileMenuOpen && (
        <div className="navbar-mobile-overlay" onClick={closeMobileMenu}>
          <div className="navbar-mobile-drawer" onClick={(e) => e.stopPropagation()}>
            <div className="navbar-mobile-header">
              <div className="navbar-mobile-title">{t('Menu')}</div>
              <button type="button" className="navbar-mobile-close" onClick={closeMobileMenu} aria-label={t('CloseMenu')}>
                <i className="bi bi-x-lg"></i>
              </button>
            </div>

            <div className="navbar-mobile-section">
              <button className={`nav-link ${currentPage === 'home' ? 'active' : ''}`} onClick={() => go('home')}>
                <i className="bi bi-house-fill"></i>
                {t('Home')}
              </button>
              <button className={`nav-link ${currentPage === 'community' ? 'active' : ''}`} onClick={() => go('community')}>
                <i className="bi bi-people-fill"></i>
                {t('Community')}
              </button>
              <button className={`nav-link ${currentPage === 'dashboard' ? 'active' : ''}`} onClick={() => go('dashboard')}>
                <i className="bi bi-grid-fill"></i>
                {t('Dashboard')}
              </button>
              <button className={`nav-link ${currentPage === 'game' ? 'active' : ''}`} onClick={() => go('game')}>
                <i className="bi bi-controller"></i>
                {t('Game')}
              </button>
              <button className={`nav-link ${currentPage === 'play' ? 'active' : ''}`} onClick={() => go('play')}>
                <i className="bi bi-book-fill"></i>
                {t('Library')}
              </button>
              <button className={`nav-link ${currentPage === 'results' ? 'active' : ''}`} onClick={() => go('results')}>
                <i className="bi bi-bar-chart-fill"></i>
                {t('Results') || 'Results'}
              </button>
              <button className={`nav-link ${currentPage === 'todolist' ? 'active' : ''}`} onClick={() => go('todolist')}>
                <i className="bi bi-calendar3"></i>
                {t('Calendar') || 'Calendar'}
              </button>
              <button className={`nav-link ${currentPage === 'create' ? 'active' : ''}`} onClick={() => go('create')}>
                <i className="bi bi-plus-circle-fill"></i>
                {t('CreateActivityCTA')}
              </button>
              <button className={`nav-link ${currentPage === 'speaking' ? 'active' : ''}`} onClick={() => go('speaking')}>
                <i className="bi bi-mic-fill"></i>
                {t('Speaking Practice') || 'Speaking Practice'}
              </button>
              <button className={`nav-link ${currentPage === 'payment' ? 'active' : ''}`} onClick={() => go('payment')}>
                <i className="bi bi-credit-card"></i>
                {t('Subscription') || 'Subscription'}
              </button>
              <button className={`nav-link ${currentPage === 'profile' ? 'active' : ''}`} onClick={() => go('profile')}>
                <i className="bi bi-person-circle"></i>
                {t('MyProfile')}
              </button>
              <button className={`nav-link ${currentPage === 'settings' ? 'active' : ''}`} onClick={() => go('settings')}>
                <i className="bi bi-gear-fill"></i>
                {t('Settings')}
              </button>
              <button className={`nav-link ${currentPage === 'help' ? 'active' : ''}`} onClick={() => go('help')}>
                <i className="bi bi-question-circle"></i>
                {t('Help') || 'Help'}
              </button>
            </div>

            <div className="navbar-mobile-section">
              <button className="nav-link" onClick={() => setIsDarkMode(!isDarkMode)}>
                <i className={`bi ${isDarkMode ? 'bi-sun-fill' : 'bi-moon-fill'}`}></i>
                {isDarkMode ? 'Light mode' : 'Dark mode'}
              </button>

              <div className="navbar-mobile-lang">
                <div className="navbar-mobile-subtitle">{t('Language') || 'Language'}</div>
                <div className="navbar-mobile-lang-buttons">
                  <button type="button" className={`btn btn-sm ${lang === 'en' ? 'btn-primary' : 'btn-outline-primary'}`} onClick={() => setLang('en')}>EN</button>
                  <button type="button" className={`btn btn-sm ${lang === 'vi' ? 'btn-primary' : 'btn-outline-primary'}`} onClick={() => setLang('vi')}>VI</button>
                  <button type="button" className={`btn btn-sm ${lang === 'ja' ? 'btn-primary' : 'btn-outline-primary'}`} onClick={() => setLang('ja')}>JA</button>
                  <button type="button" className={`btn btn-sm ${lang === 'zh' ? 'btn-primary' : 'btn-outline-primary'}`} onClick={() => setLang('zh')}>ZH</button>
                </div>
              </div>
            </div>

            <div className="navbar-mobile-section">
              {!isLoggedIn ? (
                <>
                  <button className="btn btn-primary w-100 mb-2" onClick={() => go('login')}>{t('SignIn')}</button>
                  <button className="btn btn-outline-primary w-100" onClick={() => go('register')}>{t('SignUp')}</button>
                </>
              ) : (
                <>
                  <button className="btn btn-outline-primary w-100 mb-2" onClick={() => go('profile')}>
                    <i className="bi bi-person me-2"></i>
                    {t('MyProfile')}
                  </button>
                  {(userRole === 'admin' || userRole === 'super_admin') && (
                    <button className="btn btn-outline-danger w-100 mb-2" onClick={() => go('admin')}>
                      <i className="bi bi-shield-lock-fill me-2"></i>
                      Admin Panel
                    </button>
                  )}
                  <button className="btn btn-danger w-100" onClick={handleLogout}>
                    <i className="bi bi-box-arrow-right me-2"></i>
                    {t('Logout')}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Speaking Widget */}
      <SpeakingWidget isOpen={isSpeakingOpen} onClose={() => setIsSpeakingOpen(false)} />
    </nav>
  );
};

export default Navigation;
