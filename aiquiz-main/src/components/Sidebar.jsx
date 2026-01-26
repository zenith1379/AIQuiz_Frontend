import React from 'react';
import { useI18n } from '../i18n';
import { useAuth } from '../context/AuthContext';

const Sidebar = ({ currentPage, setCurrentPage, isOpen, setIsOpen, isScrolled }) => {
  const { t } = useI18n();
  const { role } = useAuth();

  const MENU_GROUPS = [
    {
      id: 'main',
      label: null,
      items: [
        { id: 'home', label: t('Home'), icon: 'bi-house-fill' },
        { id: 'community', label: t('Community'), icon: 'bi-people-fill' },
        { id: 'game', label: t('Game'), icon: 'bi-controller' },
        { id: 'play', label: t('Library'), icon: 'bi-building' },
        { id: 'dashboard', label: t('Dashboard'), icon: 'bi-graph-up' },
        { id: 'todolist', label: t('Calendar') || 'Calendar', icon: 'bi-calendar3' },
        { id: 'create', label: t('CreateActivity'), icon: 'bi-plus-circle-fill' },
        { id: 'speaking', label: t('Speaking Practice') || 'Speaking Practice', icon: 'bi-mic-fill' },
        { id: 'results', label: t('Results'), icon: 'bi-bar-chart-fill' },
        { id: 'profile', label: t('MyProfile'), icon: 'bi-person-circle' }
      ]
    },
    {
      id: 'admin',
      label: t('Admin'),
      allowedRoles: ['admin', 'super_admin'],
      items: [
        { id: 'dev', label: t('DevTools'), icon: 'bi-tools', allowedRoles: ['admin', 'super_admin'] },
        { id: 'search', label: t('UserDirectory') || 'User Directory', icon: 'bi-people-fill', allowedRoles: ['admin', 'super_admin'] },
        { id: 'admin', label: t('AdminPanel') || 'Admin Panel', icon: 'bi-shield-lock-fill', allowedRoles: ['super_admin'] }
      ]
    }
  ];

  const canSeeRole = (allowedRoles) => {
    if (!allowedRoles || allowedRoles.length === 0) {
      return true;
    }
    return allowedRoles.includes(role);
  };

  const renderGroup = (group) => {
    if (!canSeeRole(group.allowedRoles)) {
      return null;
    }
    const visibleItems = group.items.filter(item => canSeeRole(item.allowedRoles));
    if (visibleItems.length === 0) {
      return null;
    }
    return (
      <div key={group.id} className="sidebar-group">
        {isOpen && (
          <div className="sidebar-group-label" style={{ fontSize: '0.75rem', textTransform: 'uppercase', opacity: 0.6, margin: '12px 0 4px' }}>
            {group.label}
          </div>
        )}
        {visibleItems.map(item => (
          <button
            key={item.id}
            className={`sidebar-item ${currentPage === item.id ? 'active' : ''}`}
            onClick={() => setCurrentPage(item.id)}
            title={!isOpen ? item.label : ''}
          >
            <i className={`bi ${item.icon}`}></i>
            {isOpen && <span>{item.label}</span>}
          </button>
        ))}
      </div>
    );
  };

  return (
    <aside className={`sidebar ${isOpen ? 'open' : 'collapsed'} ${isScrolled ? 'scrolled' : ''}`}>
      <div className="sidebar-header">
        <button
          className="sidebar-toggle"
          onClick={() => setIsOpen(!isOpen)}
          title={isOpen ? t('CollapseSidebar') : t('ExpandSidebar')}
        >
          <i className={`bi ${isOpen ? 'bi-chevron-left' : 'bi-chevron-right'}`}></i>
        </button>
      </div>

      <nav className="sidebar-menu">
        {MENU_GROUPS.map(group => renderGroup(group))}
      </nav>

      <div className="sidebar-footer">
        <button 
          className={`sidebar-item sidebar-item-ai ${currentPage === 'ai' ? 'active' : ''}`}
          onClick={() => setCurrentPage('ai')}
          title={!isOpen ? t('AICreate') : ''}
        >
          <i className="bi bi-cpu-fill"></i>
          {isOpen && <span>{t('AICreate')}</span>}
          {isOpen && <i className="bi bi-stars ai-sparkle"></i>}
        </button>
        <button
          className={`sidebar-item ${currentPage === 'settings' ? 'active' : ''}`}
          onClick={() => setCurrentPage('settings')}
          title={!isOpen ? t('Settings') : ''}
        >
          <i className="bi bi-gear-fill"></i>
          {isOpen && <span>{t('Settings')}</span>}
        </button>
        <button
          className={`sidebar-item ${currentPage === 'help' ? 'active' : ''}`}
          onClick={() => setCurrentPage('help')}
          title={!isOpen ? t('Help') : ''}
        >
          <i className="bi bi-question-circle-fill"></i>
          {isOpen && <span>{t('Help')}</span>}
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
