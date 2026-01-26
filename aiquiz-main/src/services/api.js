import { API_URL } from '../config';

const API_BASE = `${API_URL}/api`;

const getHeaders = () => {
  const headers = { 'Content-Type': 'application/json' };

  try {
    const raw = localStorage.getItem('user');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.token && !localStorage.getItem('token')) {
        localStorage.setItem('token', parsed.token);
      }
    }
  } catch (err) {
    console.warn('Failed to hydrate token from cached user', err);
  }

  const token = localStorage.getItem('token');
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
};

export const api = {
  API_URL, // Expose for DevTools tab
  getHeaders, // Expose getHeaders for AdminPage
  // Internal helper
  _safeJson: async (res) => {
    try {
      return await res.json();
    } catch {
      return null;
    }
  },
  // Auth
  register: async (userData) => {
    const res = await fetch(`${API_BASE}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userData),
    });
    return res.json();
  },

  login: async (credentials) => {
    const res = await fetch(`${API_BASE}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials),
    });
    return res.json();
  },

  forgotPassword: async ({ email }) => {
    const res = await fetch(`${API_BASE}/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    return res.json();
  },

  resetPassword: async ({ token, password }) => {
    const res = await fetch(`${API_BASE}/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, password }),
    });
    return res.json();
  },

  // Quizzes
  createQuiz: async (userId, title, extra = {}) => {
    const payload = {
      userId,
      user_id: userId,
      title,
      ...extra
    };

    const res = await fetch(`${API_BASE}/quizzes`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to create quiz');
    }
    return data;
  },

  getQuizzes: async (userId) => {
    try {
      const res = await fetch(`${API_BASE}/quizzes?userId=${userId}`, {
        headers: getHeaders(),
      });
      
      if (!res.ok) {
        // If unauthorized or error, return empty array
        console.warn('Failed to fetch quizzes:', res.status);
        return [];
      }
      
      const data = await res.json();
      return Array.isArray(data) ? data : (data?.items || data?.data || []);
    } catch (error) {
      console.error('Error fetching quizzes:', error);
      return [];
    }
  },

  // Get all quizzes for admin statistics
  getAllQuizzes: async () => {
    try {
      const res = await fetch(`${API_BASE}/admin/quizzes/all`, {
        headers: getHeaders(),
      });
      
      if (!res.ok) {
        console.warn('Failed to fetch all quizzes:', res.status);
        return [];
      }
      
      const data = await res.json();
      return Array.isArray(data) ? data : (data?.items || data?.data || []);
    } catch (error) {
      console.error('Error fetching all quizzes:', error);
      return [];
    }
  },

  // Community quizzes (approved/published)
  // Backend suggested by HomePage comment: /api/quizzes/community/all
  getCommunityQuizzes: async () => {
    try {
      const res = await fetch(`${API_BASE}/quizzes/community/all`, {
        headers: getHeaders(),
      });
      if (!res.ok) return [];
      const data = await api._safeJson(res);
      return Array.isArray(data) ? data : (data?.items || []);
    } catch (err) {
      console.warn('getCommunityQuizzes fallback:', err);
      return [];
    }
  },

  getQuiz: async (quizId) => {
    const res = await fetch(`${API_BASE}/quizzes/${quizId}`, {
      headers: getHeaders(),
    });
    return res.json();
  },

  getQuestions: async (quizId) => {
    try {
      const res = await fetch(`${API_BASE}/quizzes/${quizId}/questions`, {
        headers: getHeaders(),
      });
      
      if (!res.ok) {
        console.warn('Failed to fetch questions:', res.status);
        return [];
      }
      
      const data = await res.json();
      return Array.isArray(data) ? data : [];
    } catch (error) {
      console.error('Error fetching questions:', error);
      return [];
    }
  },

  // Add question with choices
  addQuestion: async (quizId, questionData) => {
    const rawType = questionData.type || questionData.question_type || 'single';
    const questionType = rawType.toLowerCase();
    const text = (questionData.text || questionData.question_text || '').trim();

    const normalizeMetadata = (metadata) => {
      if (!metadata) return undefined;
      if (typeof metadata === 'string') {
        try {
          return JSON.parse(metadata);
        } catch (err) {
          return { value: metadata };
        }
      }
      return metadata;
    };

    const normalizedPairs = (questionData.matchingPairs || questionData.matching_pairs || [])
      .filter(pair => pair && pair.term && pair.definition)
      .map(pair => ({
        term: pair.term.trim(),
        definition: pair.definition.trim()
      }));

    const normalizedChoices = (questionData.choices || [])
      .filter(choice => (choice?.text || choice?.choice_text || '').trim())
      .map(choice => {
        const choiceText = (choice.text || choice.choice_text || '').trim();
        const isCorrect = Boolean(choice.isCorrect ?? choice.is_correct);
        const metadata = normalizeMetadata(choice.metadata || choice.metadata_json);

        const base = {
          text: choiceText,
          choice_text: choiceText,
          isCorrect,
          is_correct: isCorrect
        };

        if (metadata && Object.keys(metadata).length) {
          base.metadata = metadata;
        }

        return base;
      });

    const payload = {
      quizId,
      quiz_id: quizId,
      text,
      question_text: text,
      type: questionType,
      question_type: questionType,
      choices: normalizedChoices
    };

    if (questionType === 'matching' && normalizedPairs.length) {
      payload.matchingPairs = normalizedPairs;
      payload.matching_pairs = normalizedPairs;
    }

    if (questionData.correctAnswer) {
      payload.correctAnswer = questionData.correctAnswer;
    }

    const attempt = async (url) => {
      const res = await fetch(url, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(payload),
      });

      let data = null;
      try {
        data = await res.json();
      } catch (parseErr) {
        if (res.ok) {
          return {};
        }
      }

      if (!res.ok) {
        throw { status: res.status, data };
      }
      return data || {};
    };

    try {
      return await attempt(`${API_BASE}/quizzes/${quizId}/questions`);
    } catch (err) {
      if (err?.status === 404) {
        try {
          return await attempt(`${API_BASE}/questions`);
        } catch (fallbackErr) {
          const message = fallbackErr?.data?.error || JSON.stringify(fallbackErr?.data || {});
          throw new Error(message || 'Failed to create question');
        }
      }

      const message = err?.data?.error || JSON.stringify(err?.data || {});
      throw new Error(message || 'Failed to create question');
    }
  },

  updateQuizTitle: async (quizId, title) => {
    const res = await fetch(`${API_BASE}/quizzes/${quizId}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify({ title }),
    });
    return res.json();
  },

  updateQuestion: async (questionId, questionData) => {
    const res = await fetch(`${API_BASE}/questions/${questionId}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(questionData),
    });
    return res.json();
  },

  updateUser: async (userId, userData) => {
    const res = await fetch(`${API_BASE}/users/${userId}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(userData),
    });
    return res.json();
  },

  // Get all users
  getUsers: async () => {
    const res = await fetch(`${API_BASE}/users`, {
      headers: getHeaders(),
    });
    return res.json();
  },

  // Get all users with statistics
  getUsersWithStats: async () => {
    try {
      // Try admin endpoint first
      const res = await fetch(`${API_BASE}/admin/users`, {
        method: 'GET',
        headers: getHeaders(),
      });
      
      if (res.ok) {
        const data = await res.json();
        // Handle both direct array and {success, data} response formats
        if (data.success && data.data) {
          return Array.isArray(data.data) ? data.data : [];
        }
        return Array.isArray(data) ? data : [];
      }
      
      // Fallback to regular users endpoint
      const fallbackRes = await fetch(`${API_BASE}/users`, {
        method: 'GET',
        headers: getHeaders(),
      });
      
      if (fallbackRes.ok) {
        const data = await fallbackRes.json();
        return Array.isArray(data) ? data : [];
      }
      
      throw new Error('Failed to load users');
    } catch (err) {
      console.error('getUsersWithStats error:', err);
      throw err;
    }
  },

  // Get user by ID
  getUser: async (userId) => {
    const users = await api.getUsers();
    return users.find(u => u.id === parseInt(userId));
  },

  // Get choices for a question
  getChoices: async (questionId) => {
    try {
      const res = await fetch(`${API_BASE}/questions/${questionId}/choices`, {
        headers: getHeaders(),
      });
      
      if (!res.ok) {
        console.warn('Failed to fetch choices for question:', questionId, res.status);
        return [];
      }
      
      const data = await res.json();
      return Array.isArray(data) ? data : [];
    } catch (error) {
      console.error('Error fetching choices:', error);
      return [];
    }
  },

  // Update quiz with image
  updateQuiz: async (quizId, quizData) => {
    const res = await fetch(`${API_BASE}/quizzes/${quizId}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(quizData),
    });
    return res.json();
  },

  // Delete quiz
  deleteQuiz: async (quizId) => {
    const res = await fetch(`${API_BASE}/quizzes/${quizId}`, {
      method: 'DELETE',
      headers: getHeaders(),
    });
    return res.json();
  },

  // Delete question
  deleteQuestion: async (questionId) => {
    const res = await fetch(`${API_BASE}/questions/${questionId}`, {
      method: 'DELETE',
      headers: getHeaders(),
    });
    return res.json();
  },

  // AI chat for ChatWidget
  chatWithAI: async (message) => {
    const res = await fetch(`${API_BASE}/ollama/chat`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ message }),
    });
    return res.json();
  },

  // Generate quiz with AI
  generateQuiz: async (title, userId, options = {}) => {
    const payload = {
      title,
      userId,
      questionCount: options.questionCount || 5,
      difficulty: options.difficulty || 'medium',
      questionType: options.questionType || 'general'
    };

    if (options.formatHint) {
      payload.formatHint = options.formatHint;
    }

    if (options.grade) {
      payload.grade = options.grade;
    }

    if (options.pdfFile) {
      payload.pdfFile = options.pdfFile;
    }

    const res = await fetch(`${API_BASE}/ollama/generate`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });
    return res.json();
  },

  // HITL feedback (Human-in-the-loop)
  submitQuestionFeedback: async (payload) => {
    const res = await fetch(`${API_BASE}/ai/feedback`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });

    const data = await api._safeJson(res);
    if (!res.ok) {
      throw new Error(data?.error || 'Failed to submit feedback');
    }
    return data || { ok: true };
  },

  // Admin: list feedback items for training
  getFeedbackQueue: async (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    const res = await fetch(`${API_BASE}/admin/ai/feedback${qs ? `?${qs}` : ''}`, {
      headers: getHeaders(),
    });

    if (!res.ok) {
      // Keep UI stable if backend doesn't support yet
      return [];
    }
    const data = await api._safeJson(res);
    return Array.isArray(data) ? data : (data?.items || []);
  },

  createTrainingBatch: async (payload) => {
    const res = await fetch(`${API_BASE}/admin/ai/training-batches`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });
    const data = await api._safeJson(res);
    if (!res.ok) {
      throw new Error(data?.error || 'Failed to create training batch');
    }
    return data || { ok: true };
  },

  getTrainingBatches: async () => {
    const res = await fetch(`${API_BASE}/admin/ai/training-batches`, {
      headers: getHeaders(),
    });
    if (!res.ok) return [];
    const data = await api._safeJson(res);
    return Array.isArray(data) ? data : (data?.items || []);
  },

  approveTrainingBatch: async (batchId) => {
    const res = await fetch(`${API_BASE}/admin/ai/training-batches/${batchId}/approve`, {
      method: 'POST',
      headers: getHeaders(),
    });
    const data = await api._safeJson(res);
    if (!res.ok) {
      throw new Error(data?.error || 'Failed to approve training batch');
    }
    return data || { ok: true };
  },

  // Document processing
  processDocument: async (formData) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE}/documents/process`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });
      
      const data = await api._safeJson(response);
      if (!response.ok) {
        throw new Error(data?.error || 'Failed to process document');
      }
      return data || {};
    } catch (error) {
      console.error('Document processing error:', error);
      throw error;
    }
  },

  extractTopicsFromText: async (text) => {
    const res = await fetch(`${API_BASE}/documents/topics`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ text }),
    });
    const data = await api._safeJson(res);
    if (!res.ok) {
      throw new Error(data?.error || 'Failed to extract topics');
    }
    return data || { topics: [] };
  },

  generateQuestionsFromTopics: async (payload) => {
    const res = await fetch(`${API_BASE}/documents/questions/by-topics`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });
    const data = await api._safeJson(res);
    if (!res.ok) {
      throw new Error(data?.error || 'Failed to generate questions from topics');
    }
    return data || { questions: [] };
  },

  // Community moderation queue
  submitCommunityQuestion: async (payload) => {
    const res = await fetch(`${API_BASE}/community/questions`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });
    const data = await api._safeJson(res);
    if (!res.ok) {
      throw new Error(data?.error || 'Failed to submit community question');
    }
    return data || { ok: true };
  },

  getCommunityModerationQueue: async () => {
    const res = await fetch(`${API_BASE}/admin/community/questions/pending`, {
      headers: getHeaders(),
    });
    if (!res.ok) return [];
    const data = await api._safeJson(res);
    return Array.isArray(data) ? data : (data?.items || []);
  },

  approveCommunityQuestion: async (submissionId) => {
    const res = await fetch(`${API_BASE}/admin/community/questions/${submissionId}/approve`, {
      method: 'POST',
      headers: getHeaders(),
    });
    const data = await api._safeJson(res);
    if (!res.ok) {
      throw new Error(data?.error || 'Failed to approve question');
    }
    return data || { ok: true };
  },

  rejectCommunityQuestion: async (submissionId, reason = '') => {
    const res = await fetch(`${API_BASE}/admin/community/questions/${submissionId}/reject`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ reason }),
    });
    const data = await api._safeJson(res);
    if (!res.ok) {
      throw new Error(data?.error || 'Failed to reject question');
    }
    return data || { ok: true };
  },

  // Calendar events (Todo -> Calendar). Includes localStorage fallback.
  getCalendarEvents: async (userId) => {
    try {
      const res = await fetch(`${API_BASE}/calendar/events?userId=${userId}`, { headers: getHeaders() });
      if (res.ok) {
        const data = await api._safeJson(res);
        return Array.isArray(data) ? data : (data?.items || []);
      }
    } catch (err) {
      console.warn('getCalendarEvents fallback:', err);
    }

    const raw = localStorage.getItem(`calendar_events_${userId}`);
    try {
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  },

  createCalendarEvent: async (userId, event) => {
    const payload = { userId, user_id: userId, ...event };
    console.log('[API] Creating calendar event:', payload);
    try {
      const res = await fetch(`${API_BASE}/calendar/events`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(payload),
      });
      console.log('[API] Response status:', res.status, res.statusText);
      if (res.ok) {
        const data = await api._safeJson(res);
        console.log('[API] Success response:', data);
        return data || payload;
      } else {
        const errorText = await res.text();
        console.error('[API] Error response:', res.status, errorText);
      }
    } catch (err) {
      console.error('[API] createCalendarEvent error:', err);
    }

    console.log('[API] Using localStorage fallback');
    const key = `calendar_events_${userId}`;
    const existing = await api.getCalendarEvents(userId);
    const newEvent = { id: crypto.randomUUID?.() || String(Date.now()), ...payload };
    localStorage.setItem(key, JSON.stringify([...existing, newEvent]));
    return { event: newEvent };
  },

  updateCalendarEvent: async (userId, eventId, updates) => {
    try {
      const res = await fetch(`${API_BASE}/calendar/events/${eventId}`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify(updates),
      });
      if (res.ok) {
        return (await api._safeJson(res)) || { ok: true };
      }
    } catch (err) {
      console.warn('updateCalendarEvent fallback:', err);
    }

    const key = `calendar_events_${userId}`;
    const existing = await api.getCalendarEvents(userId);
    const next = existing.map(e => {
      const eId = e.id || e.eventId || e.event_id || e._id;
      return eId === eventId ? { ...e, ...updates } : e;
    });
    localStorage.setItem(key, JSON.stringify(next));
    return { ok: true };
  },

  deleteCalendarEvent: async (userId, eventId) => {
    console.log('[API] Deleting calendar event:', eventId);
    try {
      const res = await fetch(`${API_BASE}/calendar/events/${eventId}`, {
        method: 'DELETE',
        headers: getHeaders(),
      });
      console.log('[API] Delete response:', res.status, res.statusText);
      if (res.ok) {
        return (await api._safeJson(res)) || { ok: true };
      }
    } catch (err) {
      console.error('[API] deleteCalendarEvent error:', err);
    }

    console.log('[API] Using localStorage fallback for delete');
    const key = `calendar_events_${userId}`;
    const existing = await api.getCalendarEvents(userId);
    const filtered = existing.filter(e => {
      const eId = e.id || e.eventId || e.event_id || e._id;
      return eId !== eventId;
    });
    console.log('[API] Filtered events:', filtered);
    localStorage.setItem(key, JSON.stringify(filtered));
    return { ok: true };
  },

  getWeather: async (location) => {
    let url;
    let params = {};

    if (typeof location === 'object' && location.lat && location.lon) {
      // Use coordinate-based endpoint
      url = `${API_BASE}/weather/by-coords`;
      params = { lat: location.lat, lon: location.lon };
    } else if (typeof location === 'string') {
      // Use city-name-based endpoint (fallback or if backend supports it)
      url = `${API_BASE}/weather`;
      params = { city: location };
    } else {
      throw new Error('Invalid location provided to getWeather. Must be an object with lat/lon or a city name string.');
    }

    const queryString = new URLSearchParams(params).toString();
    const res = await fetch(`${url}?${queryString}`, {
      headers: getHeaders(),
    });

    if (!res.ok) {
      const error = await res.json();
      throw new Error(error.error || 'Failed to fetch weather');
    }
    return res.json();
  },

  // Todolist
  getTodos: async (userId) => {
    try {
      const res = await fetch(`${API_BASE}/todos?userId=${userId}`, { headers: getHeaders() });
      if (!res.ok) {
        console.error('Failed to get todos, returning empty array.');
        return [];
      }
      return res.json();
    } catch (err) {
      console.error('Error fetching todos:', err);
      return [];
    }
  },

  createTodo: async (userId, task, dueDate) => {
    const payload = { userId, user_id: userId, task, due_date: dueDate };
    const res = await fetch(`${API_BASE}/todos`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to create todo');
    return res.json();
  },

  updateTodo: async (todoId, updates) => {
    const res = await fetch(`${API_BASE}/todos/${todoId}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(updates),
    });
    if (!res.ok) throw new Error('Failed to update todo');
    return res.json();
  },

  deleteTodo: async (todoId) => {
    const res = await fetch(`${API_BASE}/todos/${todoId}`, {
      method: 'DELETE',
      headers: getHeaders(),
    });
    if (!res.ok) throw new Error('Failed to delete todo');
    return res.json();
  },

  getTodoStats: async (userId) => {
    try {
      const res = await fetch(`${API_BASE}/todos/stats?userId=${userId}`, { headers: getHeaders() });
      if (!res.ok) {
        // Return a default/mock object if the endpoint fails, so the UI doesn't crash
        console.warn('Failed to get todo stats, returning default stats.');
        return { total_tasks: 0, completed_tasks: 0, pending_tasks: 0, completion_percentage: 0 };
      }
      return res.json();
    } catch (err) {
      console.error('Error fetching todo stats:', err);
      return { total_tasks: 0, completed_tasks: 0, pending_tasks: 0, completion_percentage: 0 };
    }
  },

  // Admin - User Management
  updateUserRole: async (userId, newRole) => {
    const res = await fetch(`${API_BASE}/admin/users/${userId}/role`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify({ role: newRole }),
    });
    
    if (!res.ok) {
      const error = await res.json();
      throw new Error(error.error || 'Failed to update role');
    }
    
    return res.json();
  },

  deleteUser: async (userId) => {
    const res = await fetch(`${API_BASE}/admin/users/${userId}`, {
      method: 'DELETE',
      headers: getHeaders(),
    });
    
    if (!res.ok) {
      const error = await res.json();
      throw new Error(error.error || 'Failed to delete user');
    }
    
    return res.json();
  },

  // Admin - Stats
  getAdminStats: async () => {
    const res = await fetch(`${API_BASE}/admin/stats`, {
      method: 'GET',
      headers: getHeaders(),
    });
    
    if (!res.ok) {
      const error = await res.json();
      throw new Error(error.error || 'Failed to load stats');
    }
    
    return res.json();
  },

  // Checklists
  getChecklists: async (userId) => {
    const res = await fetch(`${API_BASE}/checklists`, {
      method: 'GET',
      headers: getHeaders(),
    });
    
    if (!res.ok) {
      throw new Error('Failed to get checklists');
    }
    
    const data = await res.json();
    return data.checklists || [];
  },

  createChecklist: async (userId, checklistData) => {
    const res = await fetch(`${API_BASE}/checklists`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(checklistData),
    });
    
    if (!res.ok) {
      throw new Error('Failed to create checklist');
    }
    
    const data = await res.json();
    return data.checklist;
  },

  updateChecklist: async (userId, checklistId, updates) => {
    const res = await fetch(`${API_BASE}/checklists/${checklistId}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(updates),
    });
    
    if (!res.ok) {
      throw new Error('Failed to update checklist');
    }
    
    const data = await res.json();
    return data.checklist;
  },

  deleteChecklist: async (userId, checklistId) => {
    const res = await fetch(`${API_BASE}/checklists/${checklistId}`, {
      method: 'DELETE',
      headers: getHeaders(),
    });
    
    if (!res.ok) {
      throw new Error('Failed to delete checklist');
    }
    
    return res.json();
  },

  // Quiz Sessions for real-time multiplayer
  createQuizSession: async (payload) => {
    const res = await fetch(`${API_BASE}/sessions/create`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });
    const data = await api._safeJson(res);
    if (!res.ok) {
      throw new Error(data?.error || 'Failed to create quiz session');
    }
    return data || {};
  },

  // Admin - Generic methods
  get: async (endpoint) => {
    const res = await fetch(`${API_BASE}${endpoint}`, {
      headers: getHeaders(),
    });
    if (!res.ok) {
      throw new Error('API request failed');
    }
    return res.json();
  },

  put: async (endpoint, data) => {
    const res = await fetch(`${API_BASE}${endpoint}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      throw new Error('API request failed');
    }
    return res.json();
  },

  // Request quiz to be published to community
  requestPublic: async (quizId) => {
    const res = await fetch(`${API_BASE}/quizzes/${quizId}/request-public`, {
      method: 'POST',
      headers: getHeaders(),
    });
    if (!res.ok) {
      const data = await api._safeJson(res);
      throw new Error(data?.error || 'Failed to request public');
    }
    return res.json();
  },
};
