import React, { useState, useEffect, useCallback } from 'react';
import 'bootstrap/dist/css/bootstrap.min.css';
import './App.css';
import Navigation from './components/Navigation';
import Sidebar from './components/Sidebar';
import MobileMenu from './components/MobileMenu';
import HomePage from './pages/HomePage';
import CreatePage from './pages/CreatePage';
import Dashboard from './pages/Dashboard';
import GamePage from './pages/GamePage';
import PlayQuizPage from './pages/PlayQuizPage';
import QuestionGenerator from './pages/QuestionGenerator';
import Login from './pages/Login';
import Register from './pages/Register';
import ResetPassword from './pages/ResetPassword';
import MyProfile from './pages/MyProfile';
import UsersPage from './pages/UsersPage';
import AdminPage from './pages/AdminPage';
import AdminLayout from './components/AdminLayout';
import RoleManagement from './pages/RoleManagement';
import SettingsPage from './pages/SettingsPage';
import HelpPage from './pages/HelpPage';
import PageRouter from './components/PageRouter';
import { I18nProvider } from './i18n';
import Footer from './components/Footer';
import ChatWidget from './components/ChatWidget';
import { useAuth } from './context/AuthContext';

const AUTH_REQUIRED_PAGES = new Set([
  'create',
  'game',
  'play',
  'ai',
  'profile',
  'dashboard',
  'search',
  'results',
  'dev',
  'todolist'
]);

function App() {
  const [currentPage, setCurrentPage] = useState('home');
  const [currentAdminPage, setCurrentAdminPage] = useState('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(window.innerWidth >= 1200);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [lang, setLang] = useState('en');
  const [isScrolled, setIsScrolled] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [quizData, setQuizData] = useState({
    title: '',
    description: '',
    image: null,
    questions: []
  });
  const { isReady, isAuthenticated, isAdmin, role } = useAuth();

  const goToPage = useCallback((nextPage, options = {}) => {
    const { silent = false } = options;
    const targetPage = nextPage || 'home';

    if (targetPage === 'admin') {
      if (!isAuthenticated && !silent) {
        alert('Please login first');
        setCurrentPage('login');
        return;
      }
      if (!isAdmin) {
        if (!silent) {
          alert('Access denied. Admin privileges required.');
        }
        setCurrentPage('home');
        return;
      }
      setCurrentPage('admin');
      setCurrentAdminPage('roles');
      return;
    }

    if (AUTH_REQUIRED_PAGES.has(targetPage) && !isAuthenticated) {
      if (!silent) {
        alert('Please login to continue.');
      }
      setCurrentPage('login');
      return;
    }

    setCurrentPage(targetPage);
  }, [isAuthenticated, isAdmin]);

  // Remove loading screen and set proper body classes
  useEffect(() => {
    // Hide loading screen when React mounts
    const loadingScreen = document.getElementById('loading-screen');
    if (loadingScreen) {
      loadingScreen.classList.remove('active');
      loadingScreen.classList.add('fade-out');
      setTimeout(() => {
        if (loadingScreen.parentNode) {
          loadingScreen.remove();
        }
      }, 300);
    }
    
    if (isDarkMode) {
      document.body.classList.add('dark-mode');
    }
    

  }, []);

  // Handle dark mode class on body
  useEffect(() => {
    if (isDarkMode) {
      document.body.classList.add('dark-mode');
    } else {
      document.body.classList.remove('dark-mode');
    }
  }, [isDarkMode]);

  useEffect(() => {
    let lastScrollY = window.scrollY;

    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      
      // Nếu scroll xuống và scroll > 100px
      if (currentScrollY > 100) {
        setIsScrolled(true);
        if (currentScrollY > lastScrollY && window.innerWidth >= 1200) {
          setIsSidebarOpen(false); // Thu nhỏ sidebar khi scroll xuống (chỉ trên desktop)
        }
      } else {
        setIsScrolled(false);
      }
      
      lastScrollY = currentScrollY;
    };

    const handleResize = () => {
      // Auto-collapse sidebar on small screens
      if (window.innerWidth < 1200) {
        setIsSidebarOpen(false);
      } else if (!isScrolled || window.scrollY < 100) {
        setIsSidebarOpen(true);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
    };
  }, [isScrolled]);

  // Handle /dev, /reset-password, and /admin routes
  useEffect(() => {
    if (!isReady) {
      return;
    }
    const path = window.location.pathname;
    if (path === '/dev') {
      goToPage('dev', { silent: true });
    } else if (path === '/reset-password') {
      goToPage('reset-password', { silent: true });
    } else if (path.startsWith('/admin')) {
      goToPage('admin', { silent: true });
    }
  }, [goToPage, isReady]);

  // Debug logging
  useEffect(() => {
    console.log('Current page:', currentPage);
    console.log('User role:', role);
    console.log('Has admin access:', isAdmin);
  }, [currentPage, role, isAdmin]);

  if (!isReady) {
    return (
      <div className="app-loading-state">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    );
  }

  return (
    <I18nProvider lang={lang}>
    <div className={`app-wrapper ${isDarkMode ? 'dark-mode' : ''}`}>
      {/* Admin Panel - Full Screen Layout */}
      {currentPage === 'admin' ? (
        <>
          {console.log('Rendering admin panel, hasAccess:', role === 'super_admin')}
          {isAuthenticated && role === 'super_admin' ? (
            <AdminLayout currentAdminPage={currentAdminPage} setCurrentAdminPage={setCurrentAdminPage}>
              <RoleManagement />
            </AdminLayout>
          ) : (
            <div style={{padding: '40px', textAlign: 'center', minHeight: '100vh', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', backgroundColor: 'var(--color-background)'}}>
              <div style={{maxWidth: '600px', padding: '3rem', background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', borderRadius: '24px', boxShadow: '0 20px 60px rgba(0,0,0,0.3)', color: 'white'}}>
                <i className="bi bi-shield-lock" style={{fontSize: '4rem', marginBottom: '1rem'}}></i>
                <h2 style={{marginBottom: '1rem', fontWeight: 'bold'}}>Super Admin Access Only</h2>
                <p style={{fontSize: '1.1rem', marginBottom: '0.5rem'}}>This Admin Panel is restricted to Super Administrators only.</p>
                <p style={{fontSize: '0.95rem', opacity: '0.9', marginBottom: '2rem'}}>Current role: <strong>{role || 'Not authenticated'}</strong></p>
                <button className="btn btn-light btn-lg" onClick={() => goToPage('home')} style={{padding: '0.75rem 2rem', fontWeight: '600'}}>
                  <i className="bi bi-house-door-fill" style={{marginRight: '0.5rem'}}></i>
                  Go Home
                </button>
              </div>
            </div>
          )}
        </>
      ) : (
        <>
          {/* Regular Layout for non-admin users */}
          <Navigation
            currentPage={currentPage}
            setCurrentPage={goToPage}
            isDarkMode={isDarkMode}
            setIsDarkMode={setIsDarkMode}
            lang={lang}
            setLang={setLang}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
          />
          
          <div className="main-layout">
            <Sidebar 
              currentPage={currentPage} 
              setCurrentPage={goToPage}
              isOpen={isSidebarOpen}
              setIsOpen={setIsSidebarOpen}
              isScrolled={isScrolled}
            />
            
            {/* Mobile Menu - only visible on mobile */}
            <MobileMenu
              currentPage={currentPage}
              setCurrentPage={goToPage}
              isDarkMode={isDarkMode}
              setIsDarkMode={setIsDarkMode}
              lang={lang}
              setLang={setLang}
            />
            
            <main className={`main-content ${!isSidebarOpen ? 'collapsed' : ''}`}>
              <PageRouter
                currentPage={currentPage}
                setCurrentPage={goToPage}
                isAuthenticated={isAuthenticated}
                goToPage={goToPage}
                quizData={quizData}
                setQuizData={setQuizData}
                searchQuery={searchQuery}
                isDarkMode={isDarkMode}
                setIsDarkMode={setIsDarkMode}
                lang={lang}
                setLang={setLang}
              />
            </main>
          </div>

          <Footer className={!isSidebarOpen ? 'collapsed' : ''} lang={lang} setLang={setLang} />
          <ChatWidget />
        </>
      )}
    </div>
    </I18nProvider>
  );
}

export default App;