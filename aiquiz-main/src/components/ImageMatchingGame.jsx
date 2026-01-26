import { useEffect, useMemo, useState } from 'react';
import '../games.css';
import { useI18n } from '../i18n';

const shuffle = (arr) => [...arr].sort(() => Math.random() - 0.5);

const ImageMatchingGame = ({ questions }) => {
  const { t } = useI18n();

  const playableQuestions = useMemo(() => {
    const list = Array.isArray(questions) ? questions : [];
    return list.filter(q => Array.isArray(q?.options) && q.options.length > 0);
  }, [questions]);

  const [roundIndex, setRoundIndex] = useState(0);
  const [cards, setCards] = useState([]);
  const [flippedCards, setFlippedCards] = useState([]);
  const [matched, setMatched] = useState(false);
  const [moves, setMoves] = useState(0);
  const [gameOver, setGameOver] = useState(false);

  // Scoring system
  const [startTime, setStartTime] = useState(Date.now());
  const [totalScore, setTotalScore] = useState(1000);
  const [wrongCount, setWrongCount] = useState(0);

  const currentQuestion = playableQuestions[roundIndex];
  const correctAnswerText = currentQuestion?.options?.find(opt => opt.isCorrect)?.text || currentQuestion?.options?.[0]?.text;

  const initializeRound = (q) => {
    if (!q) return;
    const opts = Array.isArray(q.options) ? q.options : [];
    const correct = opts.find(o => o.isCorrect) || opts[0];

    // Only use the correct answer + false answers (T-F pairs only)
    const falseAnswers = opts.filter(o => !o.isCorrect).slice(0, 3);
    
    const answers = [correct, ...falseAnswers];

    const deck = [];
    deck.push({
      id: `q-${roundIndex}`,
      pairId: 0,
      type: 'question',
      content: q.text || q.question_text || '',
      image: q.image || null
    });

    // Keep original order - no shuffling
    answers.forEach((ans, i) => {
      const isCorrect = ans?.text === correct?.text;
      deck.push({
        id: `a-${roundIndex}-${i}`,
        pairId: isCorrect ? 0 : i + 1,
        type: 'answer',
        content: ans?.text || '',
        image: null,
        isCorrect
      });
    });

    // Keep original order - no shuffling
    setCards(deck);
    setFlippedCards([]);
    setMatched(false);
  };

  const initializeGame = () => {
    setRoundIndex(0);
    setMoves(0);
    setStartTime(Date.now());
    setTotalScore(1000);
    setWrongCount(0);
    setGameOver(false);
  };

  useEffect(() => {
    initializeGame();
  }, [playableQuestions.length]);

  useEffect(() => {
    if (!playableQuestions.length) {
      setCards([]);
      setGameOver(false);
      return;
    }

    if (roundIndex >= playableQuestions.length) {
      setGameOver(true);
      return;
    }

    initializeRound(playableQuestions[roundIndex]);
  }, [roundIndex, playableQuestions]);

  useEffect(() => {
    if (flippedCards.length === 2) {
      const [first, second] = flippedCards;
      setMoves(prev => prev + 1);

      const isMatch = first.pairId === second.pairId && first.type !== second.type;
      if (isMatch) {
        setMatched(true);
        setFlippedCards([]);
        setTimeout(() => {
          setRoundIndex(prev => prev + 1);
        }, 650);
        return;
      }

      const penalty = 50;
      setTotalScore(prev => Math.max(0, prev - penalty));
      setWrongCount(prev => prev + 1);
      setTimeout(() => setFlippedCards([]), 900);
    }
  }, [flippedCards]);

  const handleCardClick = (card) => {
    if (gameOver || matched) return;
    if (flippedCards.length >= 2) return;
    if (flippedCards.some(c => c.id === card.id)) return;
    setFlippedCards(prev => [...prev, card]);
  };

  const restartGame = () => {
    initializeGame();
  };

  const isCardFlipped = (card) => {
    return flippedCards.some(c => c.id === card.id);
  };

  if (!playableQuestions || playableQuestions.length === 0) {
    return (
      <div className="game-container">
        <div className="alert alert-info">
          <i className="bi bi-info-circle"></i> {t('NoQuestions') || 'No questions available for matching'}
        </div>
      </div>
    );
  }

  if (gameOver) {
    const totalTime = Math.floor((Date.now() - startTime) / 1000);
    const totalRounds = playableQuestions.length;
    const accuracy = moves > 0 ? ((totalRounds / moves) * 100).toFixed(1) : 0;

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
              <i className="bi bi-collection-fill"></i>
              <span>{t('totalMoves')}: {moves}</span>
            </div>
            <div className="stat-item">
              <i className="bi bi-check-circle-fill" style={{color: '#10b981'}}></i>
              <span>{t('completed') || 'Completed'}: {playableQuestions.length}</span>
            </div>
            <div className="stat-item">
              <i className="bi bi-x-circle-fill" style={{color: '#ef4444'}}></i>
              <span>{t('wrongMatches')}: {wrongCount}</span>
            </div>
            <div className="stat-item">
              <i className="bi bi-percent"></i>
              <span>{t('efficiency')}: {accuracy}%</span>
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
        <h2><i className="bi bi-grid-3x3-gap-fill"></i> {t('imageMatching')}</h2>
        <div className="game-stats">
          <span className="progress">
            <i className="bi bi-list-check"></i> {Math.min(roundIndex + 1, playableQuestions.length)} / {playableQuestions.length}
          </span>
          <span className="score">
            <i className="bi bi-cursor-fill"></i> {moves} {t('moves')}
          </span>
          <span className="score">
            <i className="bi bi-star-fill"></i> {totalScore}
          </span>
        </div>
      </div>

      <div className="matching-content" style={{ marginBottom: '0.75rem' }}>
        <div className="alert alert-secondary" style={{ marginBottom: 0 }}>
          <strong>{t('Goal') || 'Goal'}:</strong> {t('MatchTheCorrectAnswer') || 'Match the question with the correct answer.'}
          {correctAnswerText ? null : (
            <> {t('NoAnswer') || 'No answer available.'}</>
          )}
        </div>
      </div>

      <div className="matching-content">
        <div className="matching-grid">
          {cards.map((card) => (
            <div
              key={card.id}
              className={`matching-card ${isCardFlipped(card) ? 'flipped' : ''} ${matched ? 'matched' : ''}`}
              onClick={() => handleCardClick(card)}
            >
              <div className="card-inner">
                <div className="card-front">
                  <i className="bi bi-question-circle"></i>
                </div>
                <div className="card-back">
                  {card.image ? (
                    <div className="card-image-wrapper">
                      <img src={card.image} alt={card.content} />
                    </div>
                  ) : null}
                  <div className={`card-content ${card.type === 'question' ? 'question-card' : 'answer-card'}`}>
                    {card.type === 'question' ? (
                      <><i className="bi bi-question-lg"></i> {card.content}</>
                    ) : (
                      <><i className="bi bi-check-lg"></i> {card.content}</>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ImageMatchingGame;
