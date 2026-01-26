import React, { useEffect, useMemo, useState } from 'react';
import { api } from '../services/api';
import { useI18n } from '../i18n';
import CountdownTimer from '../components/CountdownTimer';
import './CalendarPage.css';

const pad2 = (n) => String(n).padStart(2, '0');

const toYmd = (date) => {
  const y = date.getFullYear();
  const m = pad2(date.getMonth() + 1);
  const d = pad2(date.getDate());
  return `${y}-${m}-${d}`;
};

const formatLocalDateLabel = (ymd) => {
  const [y, m, d] = ymd.split('-').map(Number);
  const date = new Date(y, (m || 1) - 1, d || 1);
  return date.toLocaleDateString(undefined, { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' });
};

const toLocalDateTimeInput = (date) => {
  const y = date.getFullYear();
  const m = pad2(date.getMonth() + 1);
  const d = pad2(date.getDate());
  const hh = pad2(date.getHours());
  const mm = pad2(date.getMinutes());
  return `${y}-${m}-${d}T${hh}:${mm}`;
};

const safeArray = (value) => (Array.isArray(value) ? value : []);

const CalendarPage = () => {
  const { t } = useI18n();
  const userId = localStorage.getItem('userId');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [events, setEvents] = useState([]);

  const [viewMonth, setViewMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const [selectedDay, setSelectedDay] = useState(() => toYmd(new Date()));

  const [form, setForm] = useState(() => {
    const now = new Date();
    const start = new Date(now);
    start.setMinutes(Math.ceil(start.getMinutes() / 15) * 15, 0, 0);
    const end = new Date(start);
    end.setMinutes(end.getMinutes() + 30);
    return {
      title: '',
      start: toLocalDateTimeInput(start),
      end: toLocalDateTimeInput(end),
      notes: '',
      scheduleHours: 1,
      scheduleMinutes: 0,
      editingId: null
    };
  });

  const [completedTasks, setCompletedTasks] = useState(new Set());
  const [activeTimers, setActiveTimers] = useState([]);

  useEffect(() => {
    const load = async () => {
      if (!userId) {
        setError(t('ErrorMustLoginCalendar'));
        setLoading(false);
        return;
      }
      try {
        setLoading(true);
        const data = await api.getCalendarEvents(userId);
        setEvents(safeArray(data));
        setError(null);
      } catch (e) {
        console.error(e);
        setError(t('ErrorLoadCalendarFailed'));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [userId, t]);

  const eventsByDay = useMemo(() => {
    const map = new Map();
    for (const event of safeArray(events)) {
      const startIso = event.start || event.startTime || event.startDateTime;
      if (!startIso) continue;
      const day = toYmd(new Date(startIso));
      if (!map.has(day)) map.set(day, []);
      map.get(day).push(event);
    }
    for (const [day, list] of map) {
      list.sort((a, b) => {
        const aStart = new Date(a.start || a.startTime || a.startDateTime).getTime();
        const bStart = new Date(b.start || b.startTime || b.startDateTime).getTime();
        return aStart - bStart;
      });
      map.set(day, list);
    }
    return map;
  }, [events]);

  const monthLabel = useMemo(() => viewMonth.toLocaleDateString(undefined, { year: 'numeric', month: 'long' }), [viewMonth]);

  const calendarDays = useMemo(() => {
    const first = new Date(viewMonth.getFullYear(), viewMonth.getMonth(), 1);
    const last = new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 1, 0);

    const start = new Date(first);
    start.setDate(first.getDate() - first.getDay());

    const end = new Date(last);
    end.setDate(last.getDate() + (6 - last.getDay()));

    const days = [];
    const cursor = new Date(start);
    while (cursor <= end) {
      days.push(new Date(cursor));
      cursor.setDate(cursor.getDate() + 1);
    }
    return days;
  }, [viewMonth]);

  const selectedEvents = useMemo(() => {
    const events = eventsByDay.get(selectedDay) || [];
    // Sort: Events (only notes) first, then Tasks (has title)
    return events.sort((a, b) => {
      const aIsEvent = (!a.title || !a.title.trim()) && a.notes && a.notes.trim();
      const bIsEvent = (!b.title || !b.title.trim()) && b.notes && b.notes.trim();
      if (aIsEvent && !bIsEvent) return -1;
      if (!aIsEvent && bIsEvent) return 1;
      return 0;
    });
  }, [eventsByDay, selectedDay]);

  const moveMonth = (delta) => {
    setViewMonth(prev => new Date(prev.getFullYear(), prev.getMonth() + delta, 1));
  };

  const syncFormDay = (ymd) => {
    setForm(prev => {
      const start = prev.start ? new Date(prev.start) : new Date();
      const end = prev.end ? new Date(prev.end) : new Date();

      const [y, m, d] = ymd.split('-').map(Number);
      start.setFullYear(y, (m || 1) - 1, d || 1);
      end.setFullYear(y, (m || 1) - 1, d || 1);

      return {
        ...prev,
        start: toLocalDateTimeInput(start),
        end: toLocalDateTimeInput(end)
      };
    });
  };

  const handleSelectDay = (date) => {
    const ymd = toYmd(date);
    setSelectedDay(ymd);
    syncFormDay(ymd);
    
    // Reset edit mode when selecting a new day
    setForm(prev => ({
      ...prev,
      editingId: null,
      title: '',
      notes: ''
    }));
  };

  const handleCreateEvent = async (e) => {
    e.preventDefault();
    if (!userId) return;

    const title = form.title.trim();
    const notes = form.notes.trim();
    
    // Allow event with only notes OR only title OR both
    if (!title && !notes) {
      setError('Please enter task title or event details');
      return;
    }

    // Create datetime for selected day at specified time
    const [y, m, d] = selectedDay.split('-').map(Number);
    const start = new Date(y, m - 1, d, form.scheduleHours, form.scheduleMinutes, 0, 0);
    const startISO = `${y}-${pad2(m)}-${pad2(d)}T${pad2(form.scheduleHours)}:${pad2(form.scheduleMinutes)}:00.000Z`;
    
    console.log('=== CREATE EVENT ===');
    console.log('Selected Day:', selectedDay);
    console.log('Schedule Time:', pad2(form.scheduleHours), ':', pad2(form.scheduleMinutes));
    console.log('Final DateTime:', start.toLocaleString());
    
    const end = new Date(start);
    end.setMinutes(end.getMinutes() + 30);
    const endISO = `${end.getFullYear()}-${pad2(end.getMonth() + 1)}-${pad2(end.getDate())}T${pad2(end.getHours())}:${pad2(end.getMinutes())}:00.000Z`;

    try {
      setLoading(true);
      
      if (form.editingId) {
        // Update existing event
        await api.updateCalendarEvent(userId, form.editingId, {
          title: title || '',
          start: startISO,
          end: endISO,
          notes: notes || ''
        });
        
        setEvents(prev => prev.map(e => {
          const eId = e.id || e.eventId || e._id;
          if (eId === form.editingId) {
            return { ...e, title: title || '', start: startISO, end: endISO, notes: notes || '' };
          }
          return e;
        }));
        setError(null);
        setForm(prev => ({ ...prev, title: '', notes: '', editingId: null }));
      } else {
        // Create new event
        console.log('[Calendar] API Request:', { title: title || '', start: startISO, end: endISO, notes: notes || '' });
        const created = await api.createCalendarEvent(userId, {
          title: title || '',
          start: startISO,
          end: endISO,
          notes: notes || ''
        });

        console.log('[Calendar] API Response:', created);
        const createdEvent = created?.event || created;
        console.log('[Calendar] Parsed Event:', createdEvent);
        console.log('[Calendar] Event ID:', createdEvent.id || createdEvent.eventId || createdEvent._id);
        
        setEvents(prev => {
          const newEvents = [...safeArray(prev), createdEvent];
          console.log('[Calendar] Updated events list:', newEvents);
          return newEvents;
        });
        setError(null);
        
        // Countdown timer will be added manually by clicking clock icon
        
        // Reset form
        setForm(prev => ({ ...prev, title: '', notes: '', editingId: null }));
      }
    } catch (err) {
      console.error(err);
      setError(t('ErrorCreateEventFailed'));
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteEvent = async (eventId) => {
    if (!userId || !eventId) return;
    try {
      setLoading(true);
      await api.deleteCalendarEvent(userId, eventId);
      setEvents(prev => safeArray(prev).filter(e => (e.id || e.eventId || e._id) !== eventId));
      setError(null);
    } catch (err) {
      console.error(err);
      setError(t('ErrorDeleteEventFailed'));
    } finally {
      setLoading(false);
    }
  };

  const handleEditEvent = (event) => {
    const id = event.id || event.eventId || event._id;
    const startIso = event.start || event.startTime || event.startDateTime;
    const startDate = startIso ? new Date(startIso) : new Date();
    
    setForm({
      ...form,
      title: event.title || '',
      notes: event.notes || '',
      scheduleHours: startDate.getHours(),
      scheduleMinutes: startDate.getMinutes(),
      editingId: id
    });
    
    // Scroll to form
    setTimeout(() => {
      document.querySelector('.calendar-form-card')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 100);
  };

  const handleToggleComplete = (eventId) => {
    setCompletedTasks(prev => {
      const newSet = new Set(prev);
      if (newSet.has(eventId)) {
        newSet.delete(eventId);
      } else {
        newSet.add(eventId);
      }
      return newSet;
    });
  };

  const handleRemoveTimer = (timerId) => {
    setActiveTimers(prev => prev.filter(t => t.id !== timerId));
  };

  return (
    <div className="calendar-page">
      <CountdownTimer timers={activeTimers} onRemoveTimer={handleRemoveTimer} />
      
      <header className="calendar-header">
        <div>
          <h1>{t('CalendarTitle')}</h1>
          <p>{t('CalendarSubtitle')}</p>
        </div>
        <div className="calendar-month-controls">
          <button className="btn btn-outline-secondary" type="button" onClick={() => moveMonth(-1)} aria-label={t('Previous')}>
            <i className="bi bi-chevron-left" />
          </button>
          <div className="calendar-month-label">{monthLabel}</div>
          <button className="btn btn-outline-secondary" type="button" onClick={() => moveMonth(1)} aria-label={t('Next')}>
            <i className="bi bi-chevron-right" />
          </button>
        </div>
      </header>

      {error && <div className="alert alert-danger">{error}</div>}

      <div className="calendar-layout">
        <section className="calendar-grid-card">
          <div className="calendar-weekdays">
            <div>{t('Sun')}</div><div>{t('Mon')}</div><div>{t('Tue')}</div><div>{t('Wed')}</div><div>{t('Thu')}</div><div>{t('Fri')}</div><div>{t('Sat')}</div>
          </div>

          <div className="calendar-grid">
            {calendarDays.map((date) => {
              const ymd = toYmd(date);
              const isCurrentMonth = date.getMonth() === viewMonth.getMonth();
              const isSelected = ymd === selectedDay;
              const isToday = ymd === toYmd(new Date());
              const dayEvents = eventsByDay.get(ymd) || [];
              
              // Check if any event has notes for yellow highlight
              const hasEventWithNotes = dayEvents.some(ev => ev.notes && ev.notes.trim());

              // Show only tasks in hover, not events
              const hoverItems = dayEvents
                .filter((ev) => ev.title && ev.title.trim().length > 0) // Only tasks
                .map((ev) => ev.title)
                .filter(Boolean);

              const hoverTitle = hoverItems.length
                ? `${hoverItems.slice(0, 6).join('\n')}${hoverItems.length > 6 ? `\n+${hoverItems.length - 6} ${t('More')}` : ''}`
                : '';

              return (
                <button
                  key={ymd}
                  type="button"
                  className={`calendar-day ${isCurrentMonth ? '' : 'muted'} ${isSelected ? 'selected' : ''} ${isToday ? 'today' : ''} ${hasEventWithNotes ? 'has-event-notes' : ''}`}
                  onClick={() => handleSelectDay(date)}
                  title={hoverTitle}
                >
                  <div className="calendar-day-top">
                    <span className="calendar-day-number">{date.getDate()}</span>
                    {dayEvents.length > 0 && (
                      <span className="calendar-day-badge">{dayEvents.length}</span>
                    )}
                  </div>

                  {dayEvents.length > 0 && (
                    <div className="calendar-day-hover" aria-hidden="true">
                      <div className="calendar-day-hover-title">{t('Events')}</div>
                      <div className="calendar-day-hover-list">
                        {hoverItems.slice(0, 4).map((label, idx) => (
                          <div key={`${ymd}-hover-${idx}`} className="calendar-day-hover-item">
                            {label}
                          </div>
                        ))}
                      </div>
                      {hoverItems.length > 4 && (
                        <div className="calendar-day-hover-more">+{hoverItems.length - 4} {t('More')}</div>
                      )}
                      <div className="calendar-day-hover-hint">{t('ClickToViewDetails')}</div>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        <aside className="calendar-side">
          <div className="calendar-selected-card">
            <h3>{formatLocalDateLabel(selectedDay)}</h3>
            {loading ? (
              <div className="text-center p-4">
                <div className="spinner-border text-primary" role="status">
                  <span className="visually-hidden">{t('LoadingEllipsis')}</span>
                </div>
              </div>
            ) : selectedEvents.length === 0 ? (
              <div className="text-muted">{t('NoEventsForDay')}</div>
            ) : (
              <div className="calendar-event-list">
                {selectedEvents.map((ev) => {
                  const id = ev.id || ev.eventId || ev._id;
                  const startIso = ev.start || ev.startTime || ev.startDateTime;
                  const dueTime = startIso ? new Date(startIso) : null;
                  
                  // Distinguish between Task (has title) and Event (only notes)
                  const isTask = ev.title && ev.title.trim().length > 0;
                  const isEvent = !isTask && ev.notes && ev.notes.trim().length > 0;
                  
                  // Only tasks can be overdue, not events
                  const isOverdue = isTask && dueTime && dueTime < new Date() && !completedTasks.has(id);
                  const isCompleted = completedTasks.has(id);
                  
                  // Display exact time without timezone conversion
                  let timeLabel = '';
                  if (startIso) {
                    const dt = new Date(startIso);
                    const h = pad2(dt.getHours());
                    const m = pad2(dt.getMinutes());
                    timeLabel = `${h}:${m}`;
                  }

                  return (
                    <div 
                      key={id ?? `${ev.title}-${startIso}`} 
                      className={`checklist-item ${isOverdue ? 'overdue' : ''} ${isCompleted ? 'completed' : ''} ${isEvent ? 'event-item' : ''}`}
                    >
                      {isTask && (
                        <div className="checkbox-wrapper">
                          <input 
                            type="checkbox" 
                            className="checklist-checkbox"
                            checked={isCompleted}
                            onChange={() => handleToggleComplete(id)}
                            disabled={loading}
                          />
                          <span className={`checkbox-indicator ${isOverdue ? 'red' : ''} ${isCompleted ? 'green' : ''}`}></span>
                        </div>
                      )}
                      <div 
                        className="checklist-content" 
                        style={isEvent ? { cursor: 'pointer' } : undefined}
                        onClick={isEvent ? () => alert(ev.notes) : undefined}
                      >
                        <div className="checklist-title">
                          {isEvent && <i className="bi bi-journal-text" style={{ marginRight: '8px', color: '#f59e0b' }}></i>}
                          {ev.title || ev.notes?.substring(0, 50) || t('Events')}
                          {ev.notes && ev.notes.length > 50 && '...'}
                        </div>
                        {timeLabel && isTask && (
                          <div className="checklist-time">
                            {timeLabel}
                          </div>
                        )}
                      </div>
                      {id && isTask && (
                        <div className="task-actions">
                          <button
                            type="button"
                            className="btn-clock-task"
                            onClick={(e) => {
                              e.stopPropagation();
                              const timerId = Date.now();
                              const startDate = new Date(startIso);
                              setActiveTimers(prev => {
                                const exists = prev.some(t => t.eventId === id);
                                if (exists) return prev;
                                return [...prev, {
                                  id: timerId,
                                  eventId: id,
                                  title: ev.title,
                                  targetTime: startDate.getTime()
                                }];
                              });
                            }}
                            disabled={loading}
                            title="Start Countdown"
                          >
                            <i className="bi bi-clock"></i>
                          </button>
                          <button
                            type="button"
                            className="btn-edit-task"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleEditEvent(ev);
                            }}
                            disabled={loading}
                            title="Edit"
                          >
                            <i className="bi bi-pencil"></i>
                          </button>
                          <button
                            type="button"
                            className="btn-delete-task"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteEvent(id);
                            }}
                            disabled={loading}
                            title="Delete"
                          >
                            <i className="bi bi-trash" />
                          </button>
                        </div>
                      )}
                      {id && isEvent && (
                        <div className="task-actions">
                          <button
                            type="button"
                            className="btn-delete-event"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (window.confirm(`Delete event: ${ev.notes?.substring(0, 30)}...?`)) {
                                handleDeleteEvent(id);
                              }
                            }}
                            disabled={loading}
                            title="Delete Event"
                          >
                            <i className="bi bi-trash" />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <form className="calendar-form-card" onSubmit={handleCreateEvent}>
            <h3>{t('CheckList') || 'Check List'}</h3>
            <div className="mb-2">
              <input
                className="form-control"
                value={form.title}
                onChange={(e) => setForm(prev => ({ ...prev, title: e.target.value }))}
                placeholder={t('AddNewTask') || 'Add new task...'}
                disabled={loading}
              />
            </div>
            
            <div className="time-picker-container">
              <label className="form-label">
                <i className="bi bi-clock"></i> Schedule Time
              </label>
              <div className="time-picker-grid" style={{ gridTemplateColumns: 'auto auto auto' }}>
                <div className="time-unit">
                  <button type="button" className="time-btn" onClick={() => {
                    setForm(prev => ({ ...prev, scheduleHours: (prev.scheduleHours + 1) % 24 }));
                  }}>
                    <i className="bi bi-chevron-up"></i>
                  </button>
                  <input 
                    type="number" 
                    className="time-input"
                    value={pad2(form.scheduleHours)}
                    onChange={(e) => setForm(prev => ({ ...prev, scheduleHours: Math.min(23, Math.max(0, parseInt(e.target.value) || 0)) }))}
                    min="0"
                    max="23"
                  />
                  <button type="button" className="time-btn" onClick={() => {
                    setForm(prev => ({ ...prev, scheduleHours: (prev.scheduleHours + 23) % 24 }));
                  }}>
                    <i className="bi bi-chevron-down"></i>
                  </button>
                  <span className="time-label">Hours</span>
                </div>
                <span className="time-separator">:</span>
                <div className="time-unit">
                  <button type="button" className="time-btn" onClick={() => {
                    setForm(prev => ({ ...prev, scheduleMinutes: (prev.scheduleMinutes + 5) % 60 }));
                  }}>
                    <i className="bi bi-chevron-up"></i>
                  </button>
                  <input 
                    type="number" 
                    className="time-input"
                    value={pad2(form.scheduleMinutes)}
                    onChange={(e) => {
                      const val = Math.min(59, Math.max(0, parseInt(e.target.value) || 0));
                      const rounded = Math.round(val / 5) * 5;
                      setForm(prev => ({ ...prev, scheduleMinutes: rounded % 60 }));
                    }}
                    min="0"
                    max="59"
                    step="5"
                  />
                  <button type="button" className="time-btn" onClick={() => {
                    setForm(prev => ({ ...prev, scheduleMinutes: (prev.scheduleMinutes + 55) % 60 }));
                  }}>
                    <i className="bi bi-chevron-down"></i>
                  </button>
                  <span className="time-label">Minutes</span>
                </div>
              </div>
            </div>
            
            <div className="mt-3" style={{ display: 'flex', justifyContent: 'center' }}>
              <button className="btn btn-primary btn-add-task-compact" type="submit" disabled={loading || !userId}>
                <i className={form.editingId ? "bi bi-check-lg" : "bi bi-plus-lg"}></i>
              </button>
            </div>

            <div className="mt-3">
              <label className="form-label" style={{ fontSize: '0.95rem', marginBottom: '0.5rem', fontWeight: 600 }}>
                <i className="bi bi-journal-text"></i> Event Details
                <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 400, marginLeft: '0.5rem' }}>(Optional)</span>
              </label>
              <textarea
                className="form-control"
                value={form.notes}
                onChange={(e) => setForm(prev => ({ ...prev, notes: e.target.value }))}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleCreateEvent(e);
                  }
                }}
                placeholder="Enter event details to highlight date in red..."
                rows="2"
                disabled={loading}
                style={{ resize: 'vertical' }}
              />
            </div>
          </form>
        </aside>
      </div>
    </div>
  );
};

export default CalendarPage;
