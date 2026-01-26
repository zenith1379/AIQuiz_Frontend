import React, { useEffect, useMemo, useState } from 'react';
import { api } from '../services/api';
import { quizData } from '../data/quizDataSet';
import { useI18n } from '../i18n';
import './CommunityPage.css';

const normalizeList = (value) => (Array.isArray(value) ? value : (value?.items || []));

const CommunityPage = ({ setCurrentPage }) => {
  const { t } = useI18n();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [quizzes, setQuizzes] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        setError('');
        const data = await api.getCommunityQuizzes();
        setQuizzes(normalizeList(data));
      } catch (e) {
        setError(e?.message || (t('FailedToConnect') || 'Failed to load community quizzes'));
        setQuizzes([]);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const fallbackQuizzes = useMemo(() => {
    const list = Array.isArray(quizData) ? quizData : [];
    return list.slice(0, 18).map((q, idx) => ({
      quiz_id: q.quiz_id || q.id || `seed_${idx}`,
      title: q.title || q.name || `Quiz ${idx + 1}`,
      description: q.description || q.topic || t('CommunityFallbackDesc') || 'Sample quiz',
      username: q.username || 'Community',
      question_count: Array.isArray(q.questions) ? q.questions.length : q.question_count,
      category: q.category || 'General',
      difficulty: q.difficulty || 'Medium',
      plays: q.plays || Math.floor(Math.random() * 500),
      rating: q.rating || (3 + Math.random() * 2).toFixed(1),
    }));
  }, [t]);

  const displayQuizzes = quizzes.length ? quizzes : fallbackQuizzes;

  const filteredQuizzes = useMemo(() => {
    if (!searchQuery.trim()) return displayQuizzes;
    
    const query = searchQuery.toLowerCase();
    return displayQuizzes.filter(quiz => 
      (quiz.title || '').toLowerCase().includes(query) ||
      (quiz.description || '').toLowerCase().includes(query) ||
      (quiz.category || '').toLowerCase().includes(query)
    );
  }, [displayQuizzes, searchQuery]);

  return (
    <div className="community-page">
      {/* Header */}
      <header className="community-header">
        <h1 className="community-title">
          <i className="bi bi-people-fill"></i>
          {t('Community') || 'Community'}
        </h1>
        <button 
          className="btn-create-quiz" 
          onClick={() => setCurrentPage('create')}
        >
          <i className="bi bi-plus-lg"></i>
          {t('CreateQuiz') || 'Create Quiz'}
        </button>
      </header>

      {error && <div className="alert alert-danger">{error}</div>}

      {loading ? (
        <div className="community-grid">
          {[...Array(9)].map((_, idx) => (
            <div key={idx} className="quiz-card skeleton-card">
              <div className="skeleton-icon"></div>
              <div className="skeleton-title"></div>
              <div className="skeleton-text"></div>
            </div>
          ))}
        </div>
      ) : filteredQuizzes.length ? (
        <div className="community-grid">
          {filteredQuizzes.map((quiz) => (
            <div
              key={quiz.quiz_id}
              className="quiz-card"
              onClick={() => {
                localStorage.setItem('selectedCommunityQuiz', JSON.stringify(quiz));
                setCurrentPage('game');
              }}
            >
              <div className="quiz-card-header">
                <span className="community-badge">
                  <i className="bi bi-people"></i>
                  Community
                </span>
              </div>
              <h3 className="quiz-card-title">{quiz.title}</h3>
              <p className="quiz-card-description">
                {quiz.description || t('NoDescription') || 'AI generated medium quiz about ' + quiz.title}
              </p>
              <button className="btn-play">
                <i className="bi bi-play-fill"></i>
                {t('Play') || 'Play'}
              </button>
              <div className="hover-line"></div>
            </div>
          ))}
        </div>
      ) : (
        <div className="community-empty">
          <i className="bi bi-inbox"></i>
          <div>{t('NoQuizzesFound') || 'No quizzes found'}</div>
        </div>
      )}
    </div>
  );
};

export default CommunityPage;
