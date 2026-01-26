import React, { useState, useEffect } from 'react';
import { useI18n } from '../i18n';
import '../games.css';

const FlashcardGame = ({ questions }) => {
  const { t } = useI18n();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [isComplete, setIsComplete] = useState(false);

  const handleFlip = () => {
    setIsFlipped(!isFlipped);
  };

  const handleNext = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(currentIndex + 1);
      setIsFlipped(false);
    } else {
      setIsComplete(true);
    }
  };

  const handlePrevious = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
      setIsFlipped(false);
    }
  };

  const handleRestart = () => {
    setCurrentIndex(0);
    setIsFlipped(false);
    setIsComplete(false);
  };

  if (questions.length === 0) {
    return (
      <div className="game-container">
        <div className="alert alert-info">
          <i className="bi bi-info-circle"></i> {t('NoQuestionsFlashcards') || 'No questions available for flashcards'}
        </div>
      </div>
    );
  }

  if (isComplete) {
    return (
      <div className="game-container">
        <div className="game-complete">
          <div className="complete-icon">
            <i className="bi bi-check-circle-fill"></i>
          </div>
          <h2>{t('Congratulations') || 'Congratulations!'}</h2>
          <p>{t('FlashcardComplete') || 'You have reviewed all flashcards!'}</p>
            <button className="btn btn-primary btn-lg" onClick={handleRestart}>
              {t('ReviewAgain') || 'Review Again'}
            </button>
        </div>
      </div>
    );
  }

  const currentQuestion = questions[currentIndex];
  const correctAnswer = currentQuestion.options?.find(opt => opt.isCorrect)?.text || 'No answer available';

  return (
    <div className="game-container flashcard-game">
      <div className="flashcard-header">
        <h2>📚 {t('Flashcards') || 'Flashcards'}</h2>
        <div className="flashcard-progress">
          <span>{currentIndex + 1} / {questions.length}</span>
          <div className="progress" style={{ width: '200px', marginLeft: '10px' }}>
            <div 
              className="progress-bar" 
              style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
            ></div>
          </div>
        </div>
      </div>

      <div className="flashcard-container" onClick={handleFlip}>
        <div className={`flashcard ${isFlipped ? 'flipped' : ''}`}>
          <div className="flashcard-front">
            <div className="flashcard-label">{t('Question') || 'Question'}</div>
            <div className="flashcard-content">
              <p>{currentQuestion.text || currentQuestion.question_text}</p>
            </div>
            <div className="flashcard-hint">
              <i className="bi bi-hand-index"></i> {t('ClickToFlip') || 'Click to flip'}
            </div>
          </div>
          <div className="flashcard-back">
            <div className="flashcard-label">{t('Answer') || 'Answer'}</div>
            <div className="flashcard-content">
              <p>{correctAnswer}</p>
            </div>
            <div className="flashcard-hint">
              <i className="bi bi-hand-index"></i> {t('ClickToFlip') || 'Click to flip'}
            </div>
          </div>
        </div>
      </div>

      <div className="flashcard-controls">
        <button 
          className="btn btn-secondary"
          onClick={(e) => { e.stopPropagation(); handlePrevious(); }}
          disabled={currentIndex === 0}
        >
          <i className="bi bi-chevron-left"></i> {t('Previous') || 'Previous'}
        </button>
        <button 
          className="btn btn-primary"
          onClick={(e) => { e.stopPropagation(); handleNext(); }}
        >
          {currentIndex === questions.length - 1 ? (
            <>{t('Finish') || 'Finish'} <i className="bi bi-check-lg"></i></>
          ) : (
            <>{t('Next') || 'Next'} <i className="bi bi-chevron-right"></i></>
          )}
        </button>
      </div>
    </div>
  );
};

export default FlashcardGame;
