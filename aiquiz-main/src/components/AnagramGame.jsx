import React, { useState, useEffect } from 'react';
import { useI18n } from '../i18n';

const AnagramGame = ({ questions, onBack }) => {
  const { t } = useI18n();
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [scrambledWord, setScrambledWord] = useState([]);
  const [selectedLetters, setSelectedLetters] = useState([]);
  const [correctAnswer, setCorrectAnswer] = useState('');
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [showFeedback, setShowFeedback] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [timeLeft, setTimeLeft] = useState(30);
  const [timerActive, setTimerActive] = useState(true);

  useEffect(() => {
    if (questions && questions.length > 0) {
      loadQuestion();
    }
  }, [currentQuestion, questions]);

  useEffect(() => {
    if (timerActive && timeLeft > 0 && !gameOver) {
      const timer = setTimeout(() => setTimeLeft(timeLeft - 1), 1000);
      return () => clearTimeout(timer);
    } else if (timeLeft === 0 && !gameOver) {
      handleTimeout();
    }
  }, [timeLeft, timerActive, gameOver]);

  const loadQuestion = () => {
    const correctChoice = questions[currentQuestion].options.find(opt => opt.isCorrect);
    if (correctChoice) {
      const answer = correctChoice.text.toUpperCase();
      setCorrectAnswer(answer);
      setScrambledWord(scrambleWord(answer));
      setSelectedLetters([]);
      setShowFeedback(false);
      setTimeLeft(30);
      setTimerActive(true);
    }
  };

  const scrambleWord = (word) => {
    const letters = word.split('');
    for (let i = letters.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [letters[i], letters[j]] = [letters[j], letters[i]];
    }
    return letters.map((letter, index) => ({
      letter,
      originalIndex: index,
      id: `${letter}-${index}-${Math.random()}`
    }));
  };

  const handleLetterClick = (letterObj) => {
    setSelectedLetters([...selectedLetters, letterObj]);
    setScrambledWord(scrambledWord.filter(l => l.id !== letterObj.id));
  };

  const handleSelectedClick = (letterObj, index) => {
    setScrambledWord([...scrambledWord, letterObj]);
    setSelectedLetters(selectedLetters.filter((_, i) => i !== index));
  };

  const handleSubmit = () => {
    const userAnswer = selectedLetters.map(l => l.letter).join('');
    const correct = userAnswer === correctAnswer;
    
    setIsCorrect(correct);
    setShowFeedback(true);
    setTimerActive(false);

    if (correct) {
      const timeBonus = Math.floor(timeLeft / 3);
      setScore(score + 10 + timeBonus);
    }

    setTimeout(() => {
      if (currentQuestion < questions.length - 1) {
        setCurrentQuestion(currentQuestion + 1);
      } else {
        setGameOver(true);
      }
    }, 2000);
  };

  const handleTimeout = () => {
    setIsCorrect(false);
    setShowFeedback(true);
    setTimerActive(false);

    setTimeout(() => {
      if (currentQuestion < questions.length - 1) {
        setCurrentQuestion(currentQuestion + 1);
      } else {
        setGameOver(true);
      }
    }, 2000);
  };

  const handleShuffle = () => {
    setScrambledWord(scrambleWord(scrambledWord.map(l => l.letter).join('')));
  };

  const handleClear = () => {
    setScrambledWord([...scrambledWord, ...selectedLetters]);
    setSelectedLetters([]);
  };

  const handleHint = () => {
    if (score >= 5 && selectedLetters.length < correctAnswer.length) {
      setScore(score - 5);
      const nextLetterIndex = selectedLetters.length;
      const nextLetter = correctAnswer[nextLetterIndex];
      const letterObj = scrambledWord.find(l => l.letter === nextLetter);
      if (letterObj) {
        handleLetterClick(letterObj);
      }
    }
  };

  const restartGame = () => {
    setCurrentQuestion(0);
    setScore(0);
    setGameOver(false);
    setShowFeedback(false);
    setTimerActive(true);
  };

  if (!questions || questions.length === 0) {
    return (
      <div className="game-container anagram-game">
        <div className="game-error">
          <i className="bi bi-exclamation-circle"></i>
          <p>{t('noQuestions')}</p>
        </div>
      </div>
    );
  }

  if (gameOver) {
    return (
      <div className="game-container anagram-game">
        <div className="game-over-card">
          <div className="game-over-icon">
            <i className="bi bi-trophy-fill"></i>
          </div>
          <h2>{t('gameOver')}</h2>
          <div className="final-score">
            <div className="score-label">{t('finalScore')}</div>
            <div className="score-value">{score}</div>
          </div>
          <div className="game-stats">
            <div className="stat">
              <i className="bi bi-check-circle"></i>
              <span>{questions.length} {t('questions')}</span>
            </div>
          </div>
          <div className="game-over-actions">
            <button className="btn btn-primary" onClick={restartGame}>
              {t('playAgain')}
            </button>
            {onBack && (
              <button className="btn btn-secondary" onClick={onBack}>
                <i className="bi bi-house"></i> {t('backToHome')}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="game-container anagram-game">
      <div className="game-header">
        <div className="game-info">
          <span className="question-counter">
            {t('question')} {currentQuestion + 1}/{questions.length}
          </span>
          <span className="score-display">
            <i className="bi bi-star-fill"></i> {score}
          </span>
        </div>
      </div>

      <div className="anagram-game-content">
        <div className="timer-bar">
          <div 
            className="timer-progress" 
            style={{ 
              width: `${(timeLeft / 30) * 100}%`,
              backgroundColor: timeLeft < 10 ? '#ef4444' : '#10b981'
            }}
          ></div>
          <span className="timer-text">{timeLeft}s</span>
        </div>

        <div className="question-card">
          <h3 className="question-text">{questions[currentQuestion].text}</h3>
          <p className="anagram-hint">Sắp xếp các chữ cái để tạo thành đáp án đúng</p>
        </div>

        {/* Selected Letters Area */}
        <div className="answer-area">
          <div className="answer-slots">
            {correctAnswer.split('').map((_, index) => (
              <div 
                key={index} 
                className={`answer-slot ${selectedLetters[index] ? 'filled' : ''}`}
                onClick={() => selectedLetters[index] && handleSelectedClick(selectedLetters[index], index)}
              >
                {selectedLetters[index] ? selectedLetters[index].letter : ''}
              </div>
            ))}
          </div>
        </div>

        {/* Scrambled Letters */}
        <div className="scrambled-letters">
          {scrambledWord.map((letterObj) => (
            <div
              key={letterObj.id}
              className="letter-tile"
              onClick={() => handleLetterClick(letterObj)}
            >
              {letterObj.letter}
            </div>
          ))}
        </div>

        {/* Action Buttons */}
        <div className="anagram-actions">
          <button 
            className="btn btn-outline"
            onClick={handleClear}
            disabled={selectedLetters.length === 0}
          >
            <i className="bi bi-x-circle"></i> Xóa
          </button>
          <button 
            className="btn btn-outline"
            onClick={handleShuffle}
            disabled={scrambledWord.length === 0}
          >
            <i className="bi bi-shuffle"></i> Xáo trộn
          </button>
          <button 
            className="btn btn-warning"
            onClick={handleHint}
            disabled={score < 5 || selectedLetters.length >= correctAnswer.length}
          >
            <i className="bi bi-lightbulb"></i> Gợi ý (-5)
          </button>
          <button 
            className="btn btn-primary"
            onClick={handleSubmit}
            disabled={selectedLetters.length !== correctAnswer.length}
          >
            <i className="bi bi-check-circle"></i> Kiểm tra
          </button>
        </div>

        {/* Feedback */}
        {showFeedback && (
          <div className={`feedback-card ${isCorrect ? 'correct' : 'incorrect'}`}>
            <div className="feedback-icon">
              {isCorrect ? (
                <i className="bi bi-check-circle-fill"></i>
              ) : (
                <i className="bi bi-x-circle-fill"></i>
              )}
            </div>
            <div className="feedback-message">
              {isCorrect ? 'Chính xác!' : `Sai rồi! Đáp án đúng là: ${correctAnswer}`}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AnagramGame;
