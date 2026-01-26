import React, { useState, useEffect } from 'react';
import { useI18n } from '../i18n';
import { api } from '../services/api';
import HangmanGame from '../components/HangmanGame';
import TrueFalseGame from '../components/TrueFalseGame';
import BlastGame from '../components/BlastGame';
import FlashcardGame from '../components/FlashcardGame';
import FillInTheBlankGame from '../components/FillInTheBlankGame';
import ImageMatchingGame from '../components/ImageMatchingGame';
import AnagramGame from '../components/AnagramGame';

const GamePage = () => {
  const { t } = useI18n();
  const [selectedMode, setSelectedMode] = useState(null);
  const [selectedQuiz, setSelectedQuiz] = useState(null);
  const [quizzes, setQuizzes] = useState([]);
  const [questions, setQuestions] = useState([]);

  useEffect(() => {
    const communityQuiz = localStorage.getItem('selectedCommunityQuiz');
    if (communityQuiz) {
      try {
        const quiz = JSON.parse(communityQuiz);
        const quizId = quiz.quiz_id || quiz.id;
        
        if (quizId) {
          setSelectedQuiz(quiz);
          loadQuestions(quizId);
        } else {
          console.error('Quiz ID not found in:', quiz);
        }
        
        localStorage.removeItem('selectedCommunityQuiz');
      } catch (err) {
        console.error('Failed to parse community quiz:', err);
      }
    }
    loadQuizzes();
  }, []);

  const normalizeQuestionType = (rawType) => {
    const type = (rawType || '').toLowerCase();
    if (type.includes('match')) return 'matching';
    if (type.includes('fill')) return 'fillblank';
    if (type.includes('multi')) return 'multiple';
    if (type.includes('truefalse')) return 'truefalse';
    if (type.includes('single')) return 'single';
    return type || 'single';
  };

  const loadQuizzes = async () => {
    try {
      const userId = localStorage.getItem('userId');
      if (!userId) return;

      const data = await api.getQuizzes(userId);
      setQuizzes(data);
    } catch (error) {
      console.error('Error loading quizzes:', error);
    }
  };

  const loadQuestions = async (quizId) => {
    try {
      const questionsData = await api.getQuestions(quizId);

      const parseMetadata = (metadata) => {
        if (!metadata) return {};
        if (typeof metadata === 'string') {
          try {
            return JSON.parse(metadata);
          } catch (err) {
            console.warn('Failed to parse choice metadata', metadata, err);
            return {};
          }
        }
        return metadata;
      };

      const questionsWithChoices = await Promise.all(
        questionsData.map(async (q) => {
          const choices = await api.getChoices(q.question_id);
          const questionType = normalizeQuestionType(q.question_type || q.type);

          if (questionType === 'matching') {
            const matchingPairs = choices
              .map(choice => {
                const metadata = parseMetadata(choice.metadata);
                return {
                  term: choice.choice_text,
                  definition: metadata.definition || metadata.match || ''
                };
              })
              .filter(pair => pair.term || pair.definition);

            const safePairs = matchingPairs.length ? matchingPairs : choices.map(choice => ({
              term: choice.choice_text,
              definition: ''
            }));

            return {
              ...q,
              text: q.question_text,
              type: 'matching',
              options: [],
              matchingPairs: safePairs.length ? safePairs : [
                { term: '', definition: '' },
                { term: '', definition: '' },
                { term: '', definition: '' },
                { term: '', definition: '' }
              ]
            };
          }

          // For game modes, only one answer should be correct
          // If multiple answers are correct, pick the first one
          const correctChoices = choices.filter(c => c.is_correct);
          const firstCorrect = correctChoices.length > 0 ? correctChoices[0].choice_text : null;
          
          return {
            ...q,
            text: q.question_text,
            type: questionType === 'multiple' ? 'single' : questionType, // Convert multiple to single for games
            options: choices.map(c => ({
              text: c.choice_text,
              isCorrect: firstCorrect ? c.choice_text === firstCorrect : c.is_correct
            }))
          };
        })
      );

      setQuestions(questionsWithChoices);
    } catch (error) {
      console.error('Error loading questions:', error);
    }
  };

  const gameModes = [
    {
      id: 'hangman',
      name: t('hangman'),
      icon: 'bi-emoji-smile',
      description: 'Guess the answer letter by letter before running out of attempts',
      color: '#3498db',
      thumbnail: 'https://images.unsplash.com/photo-1611329857570-f02f340e7378?w=400&h=300&fit=crop',
      component: HangmanGame
    },
    {
      id: 'truefalse',
      name: t('trueOrFalse'),
      icon: 'bi-check2-circle',
      description: 'Quick-fire true/false questions against the clock',
      color: '#2ecc71',
      thumbnail: 'https://images.unsplash.com/photo-1484480974693-6ca0a78fb36b?w=400&h=300&fit=crop',
      component: TrueFalseGame
    },
    {
      id: 'blast',
      name: t('blastGame'),
      icon: 'bi-lightning-fill',
      description: 'Tap correct answers as fast as you can for combo points',
      color: '#e74c3c',
      thumbnail: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=400&h=300&fit=crop',
      component: BlastGame
    },
    {
      id: 'flashcard',
      name: t('Flashcards'),
      icon: 'bi-card-text',
      description: 'Study questions and answers with flip card animation',
      color: '#f39c12',
      thumbnail: 'https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?w=400&h=300&fit=crop',
      component: FlashcardGame
    },
    {
      id: 'fillblank',
      name: t('fillInTheBlank'),
      icon: 'bi-pencil-square',
      description: 'Fill in the missing words in sentences',
      color: '#8b5cf6',
      thumbnail: 'https://images.unsplash.com/photo-1455390582262-044cdead277a?w=400&h=300&fit=crop',
      component: FillInTheBlankGame
    },
    {
      id: 'matching',
      name: t('imageMatching'),
      icon: 'bi-grid-3x3-gap-fill',
      description: 'Match questions with their correct answers',
      color: '#ec4899',
      thumbnail: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=400&h=300&fit=crop',
      component: ImageMatchingGame
    },
    {
      id: 'anagram',
      name: 'Anagram',
      icon: 'bi-puzzle-fill',
      description: 'Unscramble letters to form the correct answer',
      color: '#667eea',
      thumbnail: 'https://images.unsplash.com/photo-1586769852044-692d6e3703f0?w=400&h=300&fit=crop',
      component: AnagramGame
    }
  ];

  const handleModeSelect = (mode) => {
    if (mode.disabled) return;
    setSelectedMode(mode);
  };

  const handleQuizSelect = async (quiz) => {
    setSelectedQuiz(quiz);
    await loadQuestions(quiz.quiz_id);
  };

  const handleBackToModes = () => {
    setSelectedMode(null);
    setSelectedQuiz(null);
    setQuestions([]);
  };

  const handleBackToQuizzes = () => {
    setSelectedQuiz(null);
    setQuestions([]);
  };

  if (selectedMode && selectedQuiz && questions.length > 0) {
    const GameComponent = selectedMode.component;
    const quizId = selectedQuiz.quiz_id || selectedQuiz.id || null;
    const quizTitle = selectedQuiz.title || selectedQuiz.name || null;
    return (
      <div className="game-page">
        <button className="btn btn-secondary mb-3" onClick={handleBackToQuizzes}>
          <i className="bi bi-arrow-left"></i> Back to Quiz Selection
        </button>
        <GameComponent questions={questions} quizId={quizId} quizTitle={quizTitle} />
      </div>
    );
  }

  if (selectedMode) {
    return (
      <div className="game-page">
        <button className="btn btn-secondary mb-3" onClick={handleBackToModes}>
          <i className="bi bi-arrow-left"></i> Back to Game Modes
        </button>

        <div className="quiz-selection">
          <h2 className="text-center mb-4">
            <i className={`bi ${selectedMode.icon}`} style={{color: selectedMode.color}}></i> Select a Quiz for {selectedMode.name}
          </h2>
          
          {quizzes.length === 0 ? (
            <div className="empty-state">
              <i className="bi bi-inbox"></i>
              <p>No quizzes available. Create a quiz first!</p>
            </div>
          ) : (
            <div className="quiz-grid">
              {quizzes.map(quiz => (
                <div key={quiz.quiz_id} className="quiz-card-game" onClick={() => handleQuizSelect(quiz)}>
                  {quiz.image && (
                    <div className="quiz-card-image">
                      <img src={quiz.image} alt={quiz.title} />
                    </div>
                  )}
                  <div className="quiz-card-content">
                    <h3>{quiz.title}</h3>
                    {quiz.description && <p>{quiz.description}</p>}
                    <div className="quiz-card-footer">
                      <span className="quiz-date">
                        <i className="bi bi-calendar"></i> {new Date(quiz.created_at).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="game-page">
      <div className="game-modes-hero">
        <h1><i className="bi bi-joystick"></i> Game Modes</h1>
        <p>Choose a game mode to play with your quizzes</p>
      </div>

      <div className="game-modes-grid">
        {gameModes.map(mode => (
          <div
            key={mode.id}
            className={`game-mode-card ${mode.disabled ? 'disabled' : ''}`}
            onClick={() => handleModeSelect(mode)}
            style={{
              '--mode-color': mode.color,
              backgroundImage: mode.thumbnail ? `url(${mode.thumbnail})` : 'none'
            }}
          >
            <div className="game-mode-icon">
              <i className={`bi ${mode.icon}`}></i>
            </div>
            <h3>{mode.name}</h3>
            <p>{mode.description}</p>
            {mode.disabled && <span className="coming-soon-badge">Coming Soon</span>}
          </div>
        ))}
      </div>
    </div>
  );
};

export default GamePage;
