import React, { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import { useI18n } from '../i18n';
import { API_URL } from '../config';
import './SpeakingWidget.css';

const SpeakingWidget = ({ isOpen, onClose }) => {
  const { t } = useI18n();
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: 1,
      type: 'ai',
      text: 'Hello! I\'m your AI assistant. You can speak to me by clicking the microphone button, or type your message below.',
      timestamp: new Date()
    }
  ]);
  const [inputText, setInputText] = useState('');
  const [isConnected, setIsConnected] = useState(false); // Start with false, check on first message
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);
  const recognitionRef = useRef(null);
  const synthRef = useRef(window.speechSynthesis);

  // Sample responses for fallback only
  const demoResponses = [
    'That\'s an interesting question! I\'m currently in demo mode. Once connected to the AI backend, I\'ll provide more detailed answers.',
    'I understand what you\'re asking. When the AI connection is established, I\'ll be able to help you better with quiz creation and learning.',
    'Great question! This is a preview of the speaking feature. Full AI capabilities will be available when connected to the backend.',
    'I appreciate your curiosity! In full mode, I can help you create quizzes, answer questions, and provide learning assistance.',
    'Interesting! Once fully connected, I can engage in deeper conversations about your learning topics.'
  ];

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Initialize speech recognition
  useEffect(() => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.lang = 'en-US';

      recognitionRef.current.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        handleSendMessage(transcript);
        setIsListening(false);
      };

      recognitionRef.current.onerror = () => {
        setIsListening(false);
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
      };
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      if (synthRef.current) {
        synthRef.current.cancel();
      }
    };
  }, []);

  const toggleListening = () => {
    if (!recognitionRef.current) {
      alert('Speech recognition is not supported in your browser.');
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      recognitionRef.current.start();
      setIsListening(true);
    }
  };

  const speakText = (text) => {
    if (!synthRef.current) return;

    // Cancel any ongoing speech
    synthRef.current.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.9;
    utterance.pitch = 1;
    utterance.volume = 1;

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    synthRef.current.speak(utterance);
  };

  const stopSpeaking = () => {
    if (synthRef.current) {
      synthRef.current.cancel();
      setIsSpeaking(false);
    }
  };

  const handleSendMessage = async (messageText) => {
    const text = messageText || inputText.trim();
    if (!text) return;

    // Add user message
    const userMessage = {
      id: Date.now(),
      type: 'user',
      text: text,
      timestamp: new Date()
    };
    setMessages(prev => [...prev, userMessage]);
    setInputText('');
    setIsLoading(true);

    try {
      // Call real AI backend
      const token = localStorage.getItem('token');
      
      console.log('AI Voice Assistant: Sending message to backend...');
      console.log('API URL:', API_URL);
      console.log('Has token:', !!token);
      
      const response = await axios.post(
        `${API_URL}/api/speaking-practice/chat`,
        { message: text },
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      );

      console.log('AI Voice Assistant: Backend response received', response.data);

      const aiResponse = {
        id: Date.now() + 1,
        type: 'ai',
        text: response.data.response || response.data.message || 'I received your message!',
        timestamp: new Date()
      };
      setMessages(prev => [...prev, aiResponse]);
      
      // Auto-speak AI response
      speakText(aiResponse.text);
      setIsConnected(true);
      console.log('AI Voice Assistant: Connected to backend');
    } catch (error) {
      console.error('AI chat error:', error);
      console.log('AI Voice Assistant: Backend connection failed, using demo mode');
      console.log('Error details:', error.response?.data || error.message);
      
      // Fallback to demo response if backend fails
      const aiResponse = {
        id: Date.now() + 1,
        type: 'ai',
        text: demoResponses[Math.floor(Math.random() * demoResponses.length)],
        timestamp: new Date()
      };
      setMessages(prev => [...prev, aiResponse]);
      speakText(aiResponse.text);
      setIsConnected(false);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const formatTime = (date) => {
    return new Date(date).toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  if (!isOpen) return null;

  return (
    <div className="speaking-widget-overlay" onClick={onClose}>
      <div className="speaking-widget" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="speaking-header">
          <div className="speaking-header-info">
            <div className="speaking-title">
              <i className="bi bi-mic-fill"></i>
              <span>AI Voice Assistant</span>
            </div>
            <div className="speaking-status">
              <span className={`status-indicator ${isConnected ? 'connected' : 'demo'}`}></span>
              <span className="status-text">
                {isConnected ? 'Connected' : 'Demo Mode'}
              </span>
            </div>
          </div>
          <button className="speaking-close-btn" onClick={onClose} title="Close">
            <i className="bi bi-x-lg"></i>
          </button>
        </div>

        {/* Messages Area */}
        <div className="speaking-messages">
          {messages.map((message) => (
            <div key={message.id} className={`message ${message.type}`}>
              <div className="message-avatar">
                {message.type === 'ai' ? (
                  <i className="bi bi-robot"></i>
                ) : (
                  <i className="bi bi-person-fill"></i>
                )}
              </div>
              <div className="message-content">
                <div className="message-text">{message.text}</div>
                <div className="message-time">{formatTime(message.timestamp)}</div>
              </div>
              {message.type === 'ai' && (
                <button 
                  className="message-speak-btn"
                  onClick={() => speakText(message.text)}
                  title={t('Speak') || 'Speak'}
                >
                  <i className="bi bi-volume-up-fill"></i>
                </button>
              )}
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>

        {/* Controls */}
        <div className="speaking-controls">
          {/* Voice Status or Loading */}
          {(isListening || isSpeaking || isLoading) && (
            <div className="voice-status">
              {isListening && (
                <div className="listening-indicator">
                  <span className="pulse"></span>
                  <span>Listening...</span>
                </div>
              )}
              {isSpeaking && (
                <div className="speaking-indicator">
                  <span className="speaking-wave">
                    <span></span>
                    <span></span>
                    <span></span>
                  </span>
                  <span>Speaking...</span>
                  <button className="stop-speaking-btn" onClick={stopSpeaking}>
                    <i className="bi bi-stop-circle"></i>
                  </button>
                </div>
              )}
              {isLoading && !isListening && !isSpeaking && (
                <div className="loading-indicator">
                  <span className="loader"></span>
                  <span>AI is thinking...</span>
                </div>
              )}
            </div>
          )}

          {/* Input Area */}
          <div className="speaking-input-area">
            <button 
              className={`mic-button ${isListening ? 'listening' : ''}`}
              onClick={toggleListening}
              title={isListening ? (t('StopListening') || 'Stop') : (t('StartListening') || 'Speak')}
            >
              <i className={`bi ${isListening ? 'bi-mic-fill' : 'bi-mic'}`}></i>
            </button>
            
            <input
              type="text"
              className="speaking-input"
              placeholder={t('TypeOrSpeak') || 'Type your message or click the mic...'}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyPress={handleKeyPress}
              disabled={isListening}
            />
            
            <button 
              className="send-button"
              onClick={() => handleSendMessage()}
              disabled={!inputText.trim() || isListening}
              title={t('Send') || 'Send'}
            >
              <i className="bi bi-send-fill"></i>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SpeakingWidget;
