import React, { useMemo, useState } from 'react';
import { API_URL } from '../config';
import { api } from '../services/api';

const normalizeSuggestedEvent = (raw) => {
  if (!raw || typeof raw !== 'object') return null;

  const title = String(raw.title || raw.summary || raw.name || '').trim();
  const start = raw.start || raw.startTime || raw.startDateTime;
  const end = raw.end || raw.endTime || raw.endDateTime;
  const notes = raw.notes || raw.description || '';

  if (!title || !start) return null;

  const startDate = new Date(start);
  if (Number.isNaN(startDate.getTime())) return null;

  const endDate = end ? new Date(end) : new Date(startDate.getTime() + 30 * 60 * 1000);
  if (Number.isNaN(endDate.getTime()) || endDate <= startDate) {
    return {
      title,
      start: startDate.toISOString(),
      end: new Date(startDate.getTime() + 30 * 60 * 1000).toISOString(),
      notes
    };
  }

  return {
    title,
    start: startDate.toISOString(),
    end: endDate.toISOString(),
    notes
  };
};

const ChatWidget = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    { id: 1, text: 'Hi! How can I help you with your quizzes today?', sender: 'bot' }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const userId = useMemo(() => localStorage.getItem('userId'), []);

  const upsertMessageStatus = (messageId, status) => {
    setMessages(prev => prev.map(m => (m.id === messageId ? { ...m, suggestedEventStatus: status } : m)));
  };

  const handleApproveSuggestedEvent = async (messageId, suggestedEvent) => {
    if (!userId) {
      upsertMessageStatus(messageId, 'rejected');
      setMessages(prev => ([
        ...prev,
        { id: Date.now() + 5, text: 'Please log in to add calendar events.', sender: 'bot' }
      ]));
      return;
    }

    try {
      upsertMessageStatus(messageId, 'pending');
      await api.createCalendarEvent(userId, suggestedEvent);
      upsertMessageStatus(messageId, 'approved');
      setMessages(prev => ([
        ...prev,
        { id: Date.now() + 6, text: 'Added to your calendar.', sender: 'bot' }
      ]));
    } catch (e) {
      console.error('Approve event error:', e);
      upsertMessageStatus(messageId, 'rejected');
      setMessages(prev => ([
        ...prev,
        { id: Date.now() + 7, text: 'Sorry, I could not add that event. Please try again.', sender: 'bot' }
      ]));
    }
  };

  const handleDeclineSuggestedEvent = (messageId) => {
    upsertMessageStatus(messageId, 'rejected');
  };

  const handleSend = async () => {
    if (!input.trim() || loading) return;

    const userMsg = { id: Date.now(), text: input, sender: 'user' };
    setMessages(prev => [...prev, userMsg]);
    const currentInput = input;
    setInput('');
    setLoading(true);

    try {
      // Call AI API (OpenAI or Ollama)
      const response = await fetch(`${API_URL}/api/ollama/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: currentInput })
      });

      const data = await response.json();
      
      if (data.error) {
        throw new Error(data.error);
      }

      const suggestedEvent = normalizeSuggestedEvent(data.suggested_event || data.suggestedEvent);
      const botMsg = {
        id: Date.now() + 1,
        text: data.response || (suggestedEvent ? 'I can schedule this for you — please approve.' : 'Sorry, I could not generate a response.'),
        sender: 'bot',
        suggestedEvent,
        suggestedEventStatus: suggestedEvent ? 'needs-approval' : undefined
      };
      setMessages(prev => [...prev, botMsg]);
    } catch (error) {
      console.error('Chat error:', error);
      const errorMsg = { 
        id: Date.now() + 1, 
        text: 'Sorry, I\'m having trouble connecting. Please try again later.', 
        sender: 'bot' 
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Chat Button */}
      <button 
        className={`chat-widget-button ${isOpen ? 'open' : ''}`}
        onClick={() => setIsOpen(!isOpen)}
        title="Chat with us"
      >
        <i className={`bi ${isOpen ? 'bi-x-lg' : 'bi-chat-dots-fill'}`}></i>
      </button>

      {/* Chat Window */}
      {isOpen && (
        <div className="chat-widget-window">
          <div className="chat-widget-header">
            <div className="chat-header-info">
              <i className="bi bi-headset"></i>
              <div>
                <strong>Support Chat</strong>
                <span className="online-status">Online</span>
              </div>
            </div>
            <button className="chat-close-btn" onClick={() => setIsOpen(false)}>
              <i className="bi bi-dash-lg"></i>
            </button>
          </div>

          <div className="chat-widget-messages">
            {messages.map(msg => (
              <div key={msg.id} className={`chat-message ${msg.sender}`}>
                <div>{msg.text}</div>
                {msg.sender === 'bot' && msg.suggestedEvent && (
                  <div className="chat-suggested-event">
                    <div className="chat-suggested-event-title">{msg.suggestedEvent.title}</div>
                    <div className="chat-suggested-event-meta">
                      {new Date(msg.suggestedEvent.start).toLocaleString()} – {new Date(msg.suggestedEvent.end).toLocaleTimeString()}
                    </div>
                    {msg.suggestedEvent.notes ? (
                      <div className="chat-suggested-event-notes">{msg.suggestedEvent.notes}</div>
                    ) : null}

                    {msg.suggestedEventStatus === 'needs-approval' && (
                      <div className="chat-suggested-event-actions">
                        <button
                          type="button"
                          className="chat-approve-btn"
                          onClick={() => handleApproveSuggestedEvent(msg.id, msg.suggestedEvent)}
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          className="chat-decline-btn"
                          onClick={() => handleDeclineSuggestedEvent(msg.id)}
                        >
                          Decline
                        </button>
                      </div>
                    )}

                    {msg.suggestedEventStatus === 'pending' && (
                      <div className="chat-suggested-event-status">Creating event…</div>
                    )}
                    {msg.suggestedEventStatus === 'approved' && (
                      <div className="chat-suggested-event-status">Approved</div>
                    )}
                    {msg.suggestedEventStatus === 'rejected' && (
                      <div className="chat-suggested-event-status">Declined</div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="chat-widget-input">
            <input 
              type="text" 
              placeholder="Type a message..."
              style={{ color: '#000' }}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSend()}
              disabled={loading}
            />
            <button className="chat-send-btn" onClick={handleSend} disabled={loading}>
              {loading ? (
                <i className="bi bi-hourglass-split"></i>
              ) : (
                <i className="bi bi-send-fill"></i>
              )}
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default ChatWidget;
