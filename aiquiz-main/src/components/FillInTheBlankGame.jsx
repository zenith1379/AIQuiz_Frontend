import { useState, useEffect } from 'react';
import '../games.css';
import { useI18n } from '../i18n';

const FillInTheBlankGame = ({ questions }) => {
  const { t } = useI18n();
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [userAnswer, setUserAnswer] = useState('');
  const [showResult, setShowResult] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  
  // Scoring system
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const [startTime, setStartTime] = useState(Date.now());
  const [questionStartTime, setQuestionStartTime] = useState(Date.now());
  const [totalScore, setTotalScore] = useState(0);

  // Process question to create fill-in-the-blank
  const processQuestion = (question) => {
    const correctAnswer = question.options.find(opt => opt.isCorrect);
    if (!correctAnswer) return { text: question.text, answer: '' };
    
    // Replace answer in question text with blank
    const answerText = correctAnswer.text;
    const questionText = question.text.replace(answerText, '______');
    
    return { text: questionText, answer: answerText };
  };

  const currentQuestionData = processQuestion(questions[currentQuestion]);

  const calculateScore = (timeTaken) => {
    const baseScore = 100;
    const maxTimeBonus = 50;
    const timeBonus = Math.max(0, maxTimeBonus - Math.floor(timeTaken / 1000) * 2);
    return baseScore + timeBonus;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (showResult || !userAnswer.trim()) return;

    const timeTaken = Date.now() - questionStartTime;
    const correct = userAnswer.trim().toLowerCase() === currentQuestionData.answer.toLowerCase();
    
    setIsCorrect(correct);
    setShowResult(true);

    if (correct) {
      const questionScore = calculateScore(timeTaken);
      setTotalScore(totalScore + questionScore);
      setCorrectCount(correctCount + 1);
    } else {
      const penalty = 30;
      setTotalScore(totalScore - penalty);
      setWrongCount(wrongCount + 1);
    }
  };

  const handleNext = () => {
    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
      setUserAnswer('');
      setShowResult(false);
      setIsCorrect(false);
      setQuestionStartTime(Date.now());
    } else {
      setGameOver(true);
    }
  };

  const restartGame = () => {
    setCurrentQuestion(0);
    setUserAnswer('');
    setShowResult(false);
    setIsCorrect(false);
    setGameOver(false);
    setCorrectCount(0);
    setWrongCount(0);
    setStartTime(Date.now());
    setQuestionStartTime(Date.now());
    setTotalScore(0);
  };

  if (gameOver) {
    const totalTime = Math.floor((Date.now() - startTime) / 1000);
    const totalQuestions = questions.length;
    const accuracy = totalQuestions > 0 ? ((correctCount / totalQuestions) * 100).toFixed(1) : 0;

    return (
      <div className="game-container">
        <div className="game-over-content">
          <i className="bi bi-trophy-fill"></i>
          <h3>{t('gameOver')}</h3>
          <div className="final-score">
            <strong>{totalScore}</strong> {t('points')}
          </div>
          <div className="game-statistics">
            <div className="stat-item">
              <i className="bi bi-clock-history"></i>
              <span>{t('totalTime')}: {Math.floor(totalTime / 60)}:{(totalTime % 60).toString().padStart(2, '0')}</span>
            </div>
            <div className="stat-item">
              <i className="bi bi-check-circle-fill" style={{color: '#10b981'}}></i>
              <span>{t('correctAnswers')}: {correctCount}</span>
            </div>
            <div className="stat-item">
              <i className="bi bi-x-circle-fill" style={{color: '#ef4444'}}></i>
              <span>{t('wrongAnswers')}: {wrongCount}</span>
            </div>
            <div className="stat-item">
              <i className="bi bi-percent"></i>
              <span>{t('accuracy')}: {accuracy}%</span>
            </div>
          </div>
          <button className="btn btn-primary" onClick={restartGame}>
            {t('playAgain')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="game-container">
      <div className="game-header">
        <h2><i className="bi bi-pencil-square"></i> {t('fillInTheBlank')}</h2>
        <div className="game-stats">
          <span className="progress">{currentQuestion + 1} / {questions.length}</span>
          <span className="score"><i className="bi bi-star-fill"></i> {totalScore}</span>
        </div>
      </div>

      <div className="fillblank-content">
        <div className="question-card">
          <p className="fillblank-question">{currentQuestionData.text}</p>
          
          <form onSubmit={handleSubmit} className="fillblank-form">
            <input
              type="text"
              value={userAnswer}
              onChange={(e) => setUserAnswer(e.target.value)}
              placeholder={t('typeYourAnswer')}
              className={`fillblank-input ${showResult ? (isCorrect ? 'correct' : 'wrong') : ''}`}
              disabled={showResult}
              autoFocus
            />
            
            {!showResult ? (
              <button type="submit" className="btn btn-primary" disabled={!userAnswer.trim()}>
                <i className="bi bi-check-lg"></i> {t('submit')}
              </button>
            ) : (
              <div className="result-section">
                {isCorrect ? (
                  <div className="result-message correct">
                    <i className="bi bi-check-circle-fill"></i>
                    <span>{t('correct')}</span>
                  </div>
                ) : (
                  <div className="result-message wrong">
                    <i className="bi bi-x-circle-fill"></i>
                    <span>{t('wrong')}! {t('correctAnswer')}: <strong>{currentQuestionData.answer}</strong></span>
                  </div>
                )}
                <button className="btn btn-primary" onClick={handleNext}>
                  {currentQuestion < questions.length - 1 ? (
                    <><i className="bi bi-arrow-right"></i> {t('next')}</>
                  ) : (
                    <><i className="bi bi-flag-fill"></i> {t('finish')}</>
                  )}
                </button>
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  );
};

export default FillInTheBlankGame;
