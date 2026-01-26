import React, { useState, useEffect } from 'react';
import { useI18n } from '../i18n';
import HITLFeedback from './HITLFeedback';
import { api } from '../services/api';

const HangmanGame = ({ questions, quizId, quizTitle }) => {
  const { t } = useI18n();
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [word, setWord] = useState('');
  const [guessedLetters, setGuessedLetters] = useState([]);
  const [wrongGuesses, setWrongGuesses] = useState(0);
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [keyboardType, setKeyboardType] = useState('letters'); // 'letters', 'numbers', 'special'
  const [showRating, setShowRating] = useState(false);
  const [ratingSubmitted, setRatingSubmitted] = useState(false);
  const maxWrongGuesses = 6;

  useEffect(() => {
    if (questions && questions.length > 0) {
      // Get the correct answer from the question
      const correctChoice = questions[currentQuestion].options.find(opt => opt.isCorrect);
      if (correctChoice) {
        setWord(correctChoice.text.toUpperCase());
      }
    }
  }, [currentQuestion, questions]);

  const handleGuess = (letter) => {
    if (guessedLetters.includes(letter) || gameOver) return;

    const newGuessedLetters = [...guessedLetters, letter];
    setGuessedLetters(newGuessedLetters);

    if (!word.includes(letter)) {
      const newWrongGuesses = wrongGuesses + 1;
      setWrongGuesses(newWrongGuesses);
      
      if (newWrongGuesses >= maxWrongGuesses) {
        setGameOver(true);
      }
    } else {
      // Check if word is complete
      const isComplete = word.split('').every(char => 
        newGuessedLetters.includes(char) || char === ' '
      );
      if (isComplete) {
        setScore(score + 10);
        setTimeout(() => nextQuestion(), 1500);
      }
    }
  };

  const nextQuestion = () => {
    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
      setGuessedLetters([]);
      setWrongGuesses(0);
      setGameOver(false);
    } else {
      setGameOver(true);
    }
  };

  const restartGame = () => {
    setCurrentQuestion(0);
    setGuessedLetters([]);
    setWrongGuesses(0);
    setScore(0);
    setGameOver(false);
    setKeyboardType('letters');
    setRatingSubmitted(false);
  };

  const handleRatingSubmit = async ({ questionId, rating, tags, notes, timestamp }) => {
    const userId = localStorage.getItem('userId') || '1';
    try {
      await api.submitQuestionFeedback({
        userId,
        quizId: quizId || null,
        topic: quizTitle || 'Hangman Game',
        questionId,
        question_text: 'Hangman Game Quiz',
        question_type: 'hangman',
        rating,
        tags,
        notes,
        createdAt: timestamp,
        source: 'hangman-game'
      });
      setRatingSubmitted(true);
      setShowRating(false);
    } catch (error) {
      console.error('Failed to submit rating:', error);
    }
  };

  const displayWord = () => {
    return word.split('').map((letter, idx) => {
      if (letter === ' ') return ' ';
      return guessedLetters.includes(letter) ? letter : '_';
    }).join(' ');
  };

  const getKeyboard = () => {
    switch(keyboardType) {
      case 'letters':
        return 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
      case 'numbers':
        return '0123456789'.split('');
      case 'special':
        return '!@#$%^&*()_+-=[]{}|;:,.<>?/°\'" '.split('');
      default:
        return 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
    }
  };

  const alphabet = getKeyboard();

  if (!questions || questions.length === 0) {
    return <div className="game-container"><p>{t('NoQuestionsAvailable') || 'No questions available'}</p></div>;
  }

  return (
    <div className="hangman-game">
      <div className="game-header">
        <div className="header-left">
          <h2><i className="bi bi-emoji-smile"></i> Hangman</h2>
        </div>
        <div className="game-stats">
          <span className="score">{t('score') || 'Score'}: {score}</span>
          <span className="progress">{currentQuestion + 1} / {questions.length}</span>
        </div>
      </div>

      <div className="hangman-content">
        {/* Hangman Drawing */}
        <div className="hangman-drawing">
          <svg width="200" height="250" viewBox="0 0 200 250">
            {/* Gallows */}
            <line x1="10" y1="230" x2="150" y2="230" stroke="#333" strokeWidth="4" />
            <line x1="50" y1="230" x2="50" y2="20" stroke="#333" strokeWidth="4" />
            <line x1="50" y1="20" x2="130" y2="20" stroke="#333" strokeWidth="4" />
            <line x1="130" y1="20" x2="130" y2="50" stroke="#333" strokeWidth="4" />
            
            {/* Head */}
            {wrongGuesses >= 1 && (
              <circle cx="130" cy="70" r="20" stroke="#e74c3c" strokeWidth="3" fill="none" />
            )}
            
            {/* Body */}
            {wrongGuesses >= 2 && (
              <line x1="130" y1="90" x2="130" y2="150" stroke="#e74c3c" strokeWidth="3" />
            )}
            
            {/* Left Arm */}
            {wrongGuesses >= 3 && (
              <line x1="130" y1="110" x2="100" y2="130" stroke="#e74c3c" strokeWidth="3" />
            )}
            
            {/* Right Arm */}
            {wrongGuesses >= 4 && (
              <line x1="130" y1="110" x2="160" y2="130" stroke="#e74c3c" strokeWidth="3" />
            )}
            
            {/* Left Leg */}
            {wrongGuesses >= 5 && (
              <line x1="130" y1="150" x2="110" y2="190" stroke="#e74c3c" strokeWidth="3" />
            )}
            
            {/* Right Leg */}
            {wrongGuesses >= 6 && (
              <line x1="130" y1="150" x2="150" y2="190" stroke="#e74c3c" strokeWidth="3" />
            )}
          </svg>
          <p className="wrong-guesses">{t('WrongLabel') || 'Wrong'}: {wrongGuesses}/{maxWrongGuesses}</p>
        </div>

        {/* Question and Word */}
        <div className="hangman-play-area">
          <div className="question-hint">
            <p><strong>{t('QuestionLabel') || 'Question'}:</strong> {questions[currentQuestion].text}</p>
          </div>

          <div className="word-display">
            {displayWord()}
          </div>

          {!gameOver ? (
            <>
              <div className="keyboard-switcher">
                <button 
                  className={`switch-btn ${keyboardType === 'letters' ? 'active' : ''}`}
                  onClick={() => setKeyboardType('letters')}
                >
                  ABC
                </button>
                <button 
                  className={`switch-btn ${keyboardType === 'numbers' ? 'active' : ''}`}
                  onClick={() => setKeyboardType('numbers')}
                >
                  123
                </button>
                <button 
                  className={`switch-btn ${keyboardType === 'special' ? 'active' : ''}`}
                  onClick={() => setKeyboardType('special')}
                >
                  #+=
                </button>
              </div>
              <div className="keyboard">
                {alphabet.map(letter => (
                  <button
                    key={letter}
                    className={`letter-btn ${guessedLetters.includes(letter) ? 'used' : ''}`}
                    onClick={() => handleGuess(letter)}
                    disabled={guessedLetters.includes(letter)}
                  >
                    {letter}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <div className="game-over">
              <h3>{currentQuestion === questions.length - 1 ? (t('GameComplete') || 'Game Complete!') : (t('GameOver') || 'Game Over!')}</h3>
              <p>{t('FinalScoreLabel') || 'Final Score'}: {score}</p>
              <p>{t('TheWordWas') || 'The word was'}: <strong>{word}</strong></p>
              {ratingSubmitted && (
                <div className="alert alert-success mt-3">
                  <i className="bi bi-check-circle me-2"></i>
                  {t('FeedbackSaved') || 'Thank you for your feedback!'}
                </div>
              )}
              <div className="game-over-actions">
                <button className="btn btn-primary" onClick={restartGame}>
                  {t('playAgain') || 'Play Again'}
                </button>
                <button className="btn btn-outline-primary" onClick={() => setShowRating(true)}>
                  {t('RateQuiz') || 'Rate'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {showRating && (
        <div className="rating-modal-backdrop" onClick={() => setShowRating(false)}>
          <div className="rating-modal" onClick={(e) => e.stopPropagation()}>
            <div className="rating-modal-header">
              <h4>{t('RateQuiz') || 'Rate This Quiz'}</h4>
              <button className="btn-close" onClick={() => setShowRating(false)}>
                <i className="bi bi-x-lg"></i>
              </button>
            </div>
            <div className="rating-modal-body">
              <HITLFeedback
                questionId={`hangman-game-${Date.now()}`}
                questionText={quizTitle || 'Hangman Game Quiz'}
                onSubmitFeedback={handleRatingSubmit}
                onSkip={() => setShowRating(false)}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default HangmanGame;
