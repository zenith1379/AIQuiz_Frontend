import React, { useState, useEffect } from 'react';
import TemplateCard from '../components/TemplateCard';
import { quizData } from '../data/quizDataSet';
import { api } from '../services/api';
import WeatherWidget from '../components/WeatherWidget';
import { useI18n } from '../i18n';

const HomePage = ({ setCurrentPage }) => {
  const { t } = useI18n();
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedGame, setExpandedGame] = useState(null);

  useEffect(() => {
    loadQuizzes();
  }, []);

  const loadQuizzes = async () => {
    try {
      // Teacher quizzes only
      const userId = localStorage.getItem('userId');
      if (userId) {
        const data = await api.getQuizzes(userId);
        // Handle both array and object with items/data property
        const quizArray = Array.isArray(data) ? data : (data?.items || data?.data || []);
        setQuizzes(quizArray.slice(0, 6)); // Show top 6 quizzes
      } else {
        // If no userId, use community quizzes as fallback
        const data = await api.getCommunityQuizzes();
        const quizArray = Array.isArray(data) ? data : (data?.items || data?.data || []);
        setQuizzes(quizArray.slice(0, 6));
      }
    } catch (error) {
      console.error('Error loading quizzes:', error);
      // Fallback to empty array on error
      setQuizzes([]);
    } finally {
      setLoading(false);
    }
  };

  const gameTemplates = [
    {
      id: 'hangman',
      name: t('hangman') || 'Hangman',
      description: 'Guess the answer letter by letter',
      icon: 'bi-emoji-smile',
      color: '#3498db',
      path: '/games',
      instructions: 'Read the question and guess letters one by one. Each wrong guess adds to the hangman. Complete the word before the hangman is fully drawn!'
    },
    {
      id: 'truefalse',
      name: t('trueOrFalse') || 'True or False',
      description: 'Quick-fire true/false questions',
      icon: 'bi-check2-circle',
      color: '#2ecc71',
      path: '/games',
      instructions: 'Read each statement carefully and decide if it\'s TRUE or FALSE. Answer quickly to beat the timer and earn bonus points!'
    },
    {
      id: 'blast',
      name: t('blastGame') || 'Blast Game',
      description: 'Tap correct answers fast',
      icon: 'bi-lightning-fill',
      color: '#e74c3c',
      path: '/games',
      instructions: 'Bubbles with answers will appear on screen. Tap the correct answers as fast as you can to build combo multipliers. Avoid wrong answers!'
    },
    {
      id: 'flashcard',
      name: t('Flashcards') || 'Flashcards',
      description: 'Study with flip card animation',
      icon: 'bi-card-text',
      color: '#f39c12',
      path: '/games',
      instructions: 'Read the question on the front of the card. Try to recall the answer, then click to flip the card and check if you were correct!'
    },
    {
      id: 'fillblank',
      name: t('fillInTheBlank') || 'Fill in the Blank',
      description: 'Fill missing words in sentences',
      icon: 'bi-pencil-square',
      color: '#8b5cf6',
      path: '/games',
      instructions: 'Read the sentence with blank spaces. Type in the missing word(s) to complete the sentence. Submit your answer for instant feedback!'
    },
    {
      id: 'anagram',
      name: t('Anagram') || 'Anagram',
      description: 'Unscramble letters to form words',
      icon: 'bi-puzzle-fill',
      color: '#667eea',
      path: '/games',
      instructions: 'Letters are scrambled! Click on letters to arrange them in the correct order. Use hints if stuck (costs 5 points). Complete before time runs out!'
    }
  ];

  return (
    <div className="home-page">
      <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '1rem', paddingTop: 0 }}>
        <WeatherWidget />
      </div>
      {/* Hero Section */}
      <section className="hero-section">
        <div className="hero-content">
          <h1>{t('HeroTitle')}</h1>
          <p>{t('HeroSubtitle')}</p>
          <button 
            className="btn btn-primary btn-lg btn-hero"
            onClick={() => setCurrentPage('create')}
          >
            <i className="bi bi-lightning-charge-fill"></i>
            {t('CreateActivity')}
          </button>
        </div>
        <div className="hero-image">
          <div className="illustration">
            <div 
              style={{ 
                fontSize: '8rem', 
                fontWeight: 'bold', 
                background: 'linear-gradient(135deg, #f8fafc 0%, #e0e7ff 50%, #f8fafc 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
                animation: 'pulse-glow 2s ease-in-out infinite',
                textShadow: '0 0 40px rgba(248, 250, 252, 0.6)',
                filter: 'drop-shadow(0 4px 20px rgba(99, 102, 241, 0.5))'
              }}
            >
              Q
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="features-section">
        <h2>{t('FeatureSectionTitle')}</h2>
        <p className="section-subtitle">{t('FeatureSectionSubtitle')}</p>
        
        <div className="features-grid">
          <div className="feature-card">
            <div className="feature-icon">
              <i className="bi bi-check-circle-fill"></i>
            </div>
            <h3>{t('Feature1Title')}</h3>
            <p>{t('Feature1Desc')}</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">
              <i className="bi bi-collection"></i>
            </div>
            <h3>{t('Feature2Title')}</h3>
            <p>{t('Feature2Desc')}</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">
              <i className="bi bi-cloud"></i>
            </div>
            <h3>{t('Feature3Title')}</h3>
            <p>{t('Feature3Desc')}</p>
          </div>
        </div>
      </section>

      {/* Community Quizzes Section */}
      <section className="templates-section">
        <h2>{t('CommunityQuizzesTitle')}</h2>
        <p className="section-subtitle">{t('CommunityQuizzesSubtitle')}</p>
        
        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px' }}>
            <div className="spinner-border text-primary" role="status"></div>
          </div>
        ) : quizzes.length > 0 ? (
          <div className="templates-grid">
            {quizzes.map(quiz => (
              <div 
                key={quiz.quiz_id} 
                className="quiz-card"
                onClick={() => setCurrentPage('game')}
              >
                <div className="quiz-card-content">
                  <h3>{quiz.title}</h3>
                  <p>{quiz.description || 'Click to play this quiz'}</p>
                  <div className="quiz-card-footer">
                    <div className="quiz-author">
                      {quiz.avatar ? (
                        <img src={quiz.avatar} alt={quiz.username} className="author-avatar" />
                      ) : (
                        <i className="bi bi-person-circle"></i>
                      )}
                      <span>by <strong>{quiz.username}</strong></span>
                    </div>
                    <span className="teacher-badge">
                      <i className="bi bi-mortarboard-fill"></i> Teacher
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: '40px', color: '#9ca3af' }}>
            <p>No quizzes available yet. Create your first quiz!</p>
          </div>
        )}
      </section>

      {/* Templates Section */}
      <section className="templates-section">
        <h2>Popular Game Modes</h2>
        <p className="section-subtitle">Select a game mode to start playing</p>
        
        <div className="templates-grid">
          {gameTemplates.map(template => (
            <div 
              key={template.id}
              className="template-card"
            >
              <div 
                onClick={() => setCurrentPage('game')}
                style={{ cursor: 'pointer', padding: '1.5rem', paddingBottom: '0.5rem', flex: 1, display: 'flex', flexDirection: 'column' }}
              >
                <div className="template-icon" style={{ background: template.color }}>
                  <i className={template.icon}></i>
                </div>
                <h3>{template.name}</h3>
                <p style={{ flex: 1 }}>{template.description}</p>
              </div>
              
              <div style={{ borderTop: '1px solid #e5e7eb', padding: '0.75rem 1.5rem' }}>
                <div 
                  onClick={() => setExpandedGame(expandedGame === template.id ? null : template.id)}
                  style={{ 
                    fontSize: '0.85rem', 
                    color: '#667eea', 
                    fontWeight: 500, 
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between'
                  }}
                >
                  <span>Learn More</span>
                  <i className={`bi bi-chevron-${expandedGame === template.id ? 'up' : 'down'}`}></i>
                </div>
                {expandedGame === template.id && (
                  <div style={{
                    marginTop: '0.75rem',
                    padding: '0.75rem',
                    background: '#f9fafb',
                    borderRadius: '8px',
                    fontSize: '0.85rem',
                    color: '#6b7280',
                    lineHeight: '1.6',
                    animation: 'slideDown 0.3s ease'
                  }}>
                    {template.instructions}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Steps Section */}
      <section className="steps-section">
        <h2>Easy as 1-2-3</h2>
        <p className="section-subtitle">Create a customized resource with just a few words and a few clicks</p>
        
        <div className="steps-container">
          <div className="step">
            <div className="step-number">1</div>
            <p className="step-title">Pick a template</p>
          </div>
          <div className="step-arrow">→</div>
          <div className="step">
            <div className="step-number">2</div>
            <p className="step-title">Enter your content</p>
          </div>
          <div className="step-arrow">→</div>
          <div className="step">
            <div className="step-number">3</div>
            <p className="step-title">Play and learn</p>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="cta-section">
        <h2>Ready to create?</h2>
        <p>Start making engaging learning activities today</p>
        <button 
          className="btn btn-primary btn-lg"
          onClick={() => setCurrentPage('create')}
        >
          <i className="bi bi-plus-lg"></i>
          Create Your First Activity
        </button>
      </section>
    </div>
  );
};

export default HomePage;
