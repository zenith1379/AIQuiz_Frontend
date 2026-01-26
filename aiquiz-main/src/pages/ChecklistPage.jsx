import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import { useI18n } from '../i18n';
import { CheckSquare, Square, Clock, Plus, Trash2, Edit2, Save, X } from 'lucide-react';
import './ChecklistPage.css';

const ChecklistPage = () => {
  const { t } = useI18n();
  const userId = localStorage.getItem('userId');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [checklists, setChecklists] = useState([]);
  const [filter, setFilter] = useState('all'); // all, active, completed
  const [sortBy, setSortBy] = useState('priority'); // priority, dueTime, created
  
  const [form, setForm] = useState({
    title: '',
    description: '',
    dueDate: '',
    dueTime: '12:00:00',
    priority: 'medium',
    tags: ''
  });
  
  const [editingId, setEditingId] = useState(null);

  useEffect(() => {
    loadChecklists();
  }, [userId]);

  const loadChecklists = async () => {
    if (!userId) return;
    try {
      setLoading(true);
      const data = await api.getChecklists(userId);
      setChecklists(Array.isArray(data) ? data : []);
      setError(null);
    } catch (e) {
      console.error(e);
      setError(t('ErrorLoadingData') || 'Failed to load checklists');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!userId || !form.title.trim()) return;

    try {
      setLoading(true);
      const payload = {
        title: form.title.trim(),
        description: form.description,
        dueDateTime: form.dueDate && form.dueTime 
          ? `${form.dueDate}T${form.dueTime}` 
          : null,
        priority: form.priority,
        tags: form.tags ? form.tags.split(',').map(t => t.trim()) : [],
        completed: false
      };

      if (editingId) {
        await api.updateChecklist(userId, editingId, payload);
        setChecklists(prev => prev.map(item => 
          item.id === editingId ? { ...item, ...payload } : item
        ));
        setEditingId(null);
      } else {
        const created = await api.createChecklist(userId, payload);
        setChecklists(prev => [...prev, created]);
      }

      setForm({ title: '', description: '', dueDate: '', dueTime: '12:00:00', priority: 'medium', tags: '' });
      setError(null);
    } catch (err) {
      console.error(err);
      setError(t('ErrorSavingData') || 'Failed to save checklist');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleComplete = async (id, currentStatus) => {
    if (!userId) return;
    try {
      await api.updateChecklist(userId, id, { completed: !currentStatus });
      setChecklists(prev => prev.map(item => 
        item.id === id ? { ...item, completed: !currentStatus } : item
      ));
    } catch (err) {
      console.error(err);
      setError(t('ErrorUpdatingData') || 'Failed to update checklist');
    }
  };

  const handleDelete = async (id) => {
    if (!userId || !confirm(t('ConfirmDelete') || 'Are you sure?')) return;
    try {
      await api.deleteChecklist(userId, id);
      setChecklists(prev => prev.filter(item => item.id !== id));
    } catch (err) {
      console.error(err);
      setError(t('ErrorDeletingData') || 'Failed to delete checklist');
    }
  };

  const handleEdit = (item) => {
    setEditingId(item.id);
    const dueDateTime = item.dueDateTime ? new Date(item.dueDateTime) : null;
    setForm({
      title: item.title,
      description: item.description || '',
      dueDate: dueDateTime ? dueDateTime.toISOString().split('T')[0] : '',
      dueTime: dueDateTime 
        ? dueDateTime.toTimeString().split(' ')[0] 
        : '12:00:00',
      priority: item.priority || 'medium',
      tags: Array.isArray(item.tags) ? item.tags.join(', ') : ''
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setForm({ title: '', description: '', dueDate: '', dueTime: '12:00:00', priority: 'medium', tags: '' });
  };

  const filteredChecklists = checklists
    .filter(item => {
      if (filter === 'active') return !item.completed;
      if (filter === 'completed') return item.completed;
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'priority') {
        const priorityOrder = { high: 0, medium: 1, low: 2 };
        return (priorityOrder[a.priority] || 1) - (priorityOrder[b.priority] || 1);
      }
      if (sortBy === 'dueTime') {
        const aTime = a.dueDateTime ? new Date(a.dueDateTime).getTime() : Infinity;
        const bTime = b.dueDateTime ? new Date(b.dueDateTime).getTime() : Infinity;
        return aTime - bTime;
      }
      return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
    });

  const stats = {
    total: checklists.length,
    active: checklists.filter(c => !c.completed).length,
    completed: checklists.filter(c => c.completed).length
  };

  if (!userId) {
    return (
      <div className="checklist-page">
        <div className="alert alert-warning">
          {t('PleaseLoginFirst') || 'Please login first'}
        </div>
      </div>
    );
  }

  return (
    <div className="checklist-page">
      <header className="checklist-header">
        <div>
          <h1><CheckSquare size={32} /> {t('Checklist') || 'Checklist'}</h1>
          <p>{t('ChecklistSubtitle') || 'Manage your tasks with time tracking'}</p>
        </div>
        <div className="checklist-stats">
          <div className="stat-item">
            <span className="stat-value">{stats.total}</span>
            <span className="stat-label">{t('Total')}</span>
          </div>
          <div className="stat-item">
            <span className="stat-value text-primary">{stats.active}</span>
            <span className="stat-label">{t('Active')}</span>
          </div>
          <div className="stat-item">
            <span className="stat-value text-success">{stats.completed}</span>
            <span className="stat-label">{t('Completed')}</span>
          </div>
        </div>
      </header>

      {error && <div className="alert alert-danger">{error}</div>}

      <div className="checklist-layout">
        <aside className="checklist-sidebar">
          <form className="checklist-form" onSubmit={handleSubmit}>
            <h3>
              {editingId ? (
                <><Edit2 size={20} /> {t('EditTask') || 'Edit Task'}</>
              ) : (
                <><Plus size={20} /> {t('AddTask') || 'Add New Task'}</>
              )}
            </h3>
            
            <div className="form-group">
              <label>{t('Title') || 'Title'} *</label>
              <input
                type="text"
                className="form-control"
                value={form.title}
                onChange={(e) => setForm(prev => ({ ...prev, title: e.target.value }))}
                placeholder={t('TaskTitle') || 'Task title...'}
                required
                disabled={loading}
              />
            </div>

            <div className="form-group">
              <label>{t('Description') || 'Description'}</label>
              <textarea
                className="form-control"
                rows={3}
                value={form.description}
                onChange={(e) => setForm(prev => ({ ...prev, description: e.target.value }))}
                placeholder={t('TaskDescription') || 'Task description...'}
                disabled={loading}
              />
            </div>

            <div className="form-group">
              <label><Clock size={16} /> {t('DueDate') || 'Due Date'}</label>
              <input
                type="date"
                className="form-control"
                value={form.dueDate}
                onChange={(e) => setForm(prev => ({ ...prev, dueDate: e.target.value }))}
                disabled={loading}
              />
            </div>

            <div className="form-group">
              <label><Clock size={16} /> {t('Time') || 'Time'} (HH:MM:SS)</label>
              <input
                type="time"
                step="1"
                className="form-control"
                value={form.dueTime}
                onChange={(e) => setForm(prev => ({ ...prev, dueTime: e.target.value }))}
                disabled={loading}
              />
            </div>

            <div className="form-group">
              <label>{t('Priority') || 'Priority'}</label>
              <select
                className="form-control"
                value={form.priority}
                onChange={(e) => setForm(prev => ({ ...prev, priority: e.target.value }))}
                disabled={loading}
              >
                <option value="low">{t('Low') || 'Low'}</option>
                <option value="medium">{t('Medium') || 'Medium'}</option>
                <option value="high">{t('High') || 'High'}</option>
              </select>
            </div>

            <div className="form-group">
              <label>{t('Tags') || 'Tags'} ({t('CommaSeparated') || 'comma separated'})</label>
              <input
                type="text"
                className="form-control"
                value={form.tags}
                onChange={(e) => setForm(prev => ({ ...prev, tags: e.target.value }))}
                placeholder="work, urgent, personal"
                disabled={loading}
              />
            </div>

            <div className="form-actions">
              {editingId ? (
                <>
                  <button type="submit" className="btn btn-primary" disabled={loading}>
                    <Save size={16} /> {t('Save') || 'Save'}
                  </button>
                  <button type="button" className="btn btn-secondary" onClick={cancelEdit} disabled={loading}>
                    <X size={16} /> {t('Cancel') || 'Cancel'}
                  </button>
                </>
              ) : (
                <button type="submit" className="btn btn-primary" disabled={loading}>
                  <Plus size={16} /> {t('AddTask') || 'Add Task'}
                </button>
              )}
            </div>
          </form>
        </aside>

        <main className="checklist-main">
          <div className="checklist-controls">
            <div className="filter-buttons">
              <button 
                className={`filter-btn ${filter === 'all' ? 'active' : ''}`}
                onClick={() => setFilter('all')}
              >
                {t('All') || 'All'} ({stats.total})
              </button>
              <button 
                className={`filter-btn ${filter === 'active' ? 'active' : ''}`}
                onClick={() => setFilter('active')}
              >
                {t('Active') || 'Active'} ({stats.active})
              </button>
              <button 
                className={`filter-btn ${filter === 'completed' ? 'active' : ''}`}
                onClick={() => setFilter('completed')}
              >
                {t('Completed') || 'Completed'} ({stats.completed})
              </button>
            </div>

            <select 
              className="sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="priority">{t('SortByPriority') || 'Sort by Priority'}</option>
              <option value="dueTime">{t('SortByDueTime') || 'Sort by Due Time'}</option>
              <option value="created">{t('SortByCreated') || 'Sort by Created'}</option>
            </select>
          </div>

          {loading ? (
            <div className="loading-spinner">
              <div className="spinner-border text-primary"></div>
              <p>{t('Loading') || 'Loading...'}</p>
            </div>
          ) : filteredChecklists.length === 0 ? (
            <div className="empty-state">
              <CheckSquare size={64} />
              <p>{t('NoTasksFound') || 'No tasks found'}</p>
            </div>
          ) : (
            <div className="checklist-items">
              {filteredChecklists.map(item => {
                const dueDate = item.dueDateTime ? new Date(item.dueDateTime) : null;
                const isOverdue = dueDate && dueDate < new Date() && !item.completed;
                
                return (
                  <div 
                    key={item.id} 
                    className={`checklist-item ${item.completed ? 'completed' : ''} ${isOverdue ? 'overdue' : ''} priority-${item.priority}`}
                  >
                    <button 
                      className="checkbox-btn"
                      onClick={() => handleToggleComplete(item.id, item.completed)}
                      aria-label={item.completed ? t('MarkIncomplete') : t('MarkComplete')}
                    >
                      {item.completed ? <CheckSquare size={24} /> : <Square size={24} />}
                    </button>

                    <div className="item-content">
                      <div className="item-header">
                        <h4 className="item-title">{item.title}</h4>
                        <div className="item-badges">
                          <span className={`priority-badge priority-${item.priority}`}>
                            {t(item.priority?.charAt(0).toUpperCase() + item.priority?.slice(1)) || item.priority}
                          </span>
                          {item.tags && Array.isArray(item.tags) && item.tags.map(tag => (
                            <span key={tag} className="tag-badge">{tag}</span>
                          ))}
                        </div>
                      </div>

                      {item.description && (
                        <p className="item-description">{item.description}</p>
                      )}

                      {dueDate && (
                        <div className="item-time">
                          <Clock size={16} />
                          <span>
                            {dueDate.toLocaleDateString()} {dueDate.toLocaleTimeString()}
                          </span>
                          {isOverdue && <span className="overdue-label">{t('Overdue') || 'Overdue'}</span>}
                        </div>
                      )}
                    </div>

                    <div className="item-actions">
                      <button 
                        className="action-btn edit-btn"
                        onClick={() => handleEdit(item)}
                        aria-label={t('Edit')}
                        disabled={loading}
                      >
                        <Edit2 size={18} />
                      </button>
                      <button 
                        className="action-btn delete-btn"
                        onClick={() => handleDelete(item.id)}
                        aria-label={t('Delete')}
                        disabled={loading}
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default ChecklistPage;
