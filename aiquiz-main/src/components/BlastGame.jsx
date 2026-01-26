import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useI18n } from '../i18n';
import HITLFeedback from './HITLFeedback';
import { api } from '../services/api';

const shuffle = (items) => {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

const normalizeOptions = (options) => {
  const unique = new Map();
  for (const opt of Array.isArray(options) ? options : []) {
    const text = (opt?.text ?? '').toString().trim();
    if (!text) continue;
    if (!unique.has(text)) {
      unique.set(text, { text, isCorrect: Boolean(opt?.isCorrect) });
    }
  }
  return [...unique.values()];
};

const BlastGame = ({ questions, quizId, quizTitle }) => {
  const { t } = useI18n();
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(60);
  const [gameOver, setGameOver] = useState(false);
  const [combo, setCombo] = useState(0);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [roundOptions, setRoundOptions] = useState([]);
  const [shot, setShot] = useState(null); // { selectedIdx, correctIdx }
  const [barrelDeg, setBarrelDeg] = useState(0);
  const [showRating, setShowRating] = useState(false);
  const [ratingSubmitted, setRatingSubmitted] = useState(false);
  const [bubbleStates, setBubbleStates] = useState([]); // [{x,y,vx,vy}]

  const stageRef = useRef(null);
  const rafRef = useRef(null);
  const lastFrameRef = useRef(0);
  const bubbleStatesRef = useRef([]);

  const safeQuestions = useMemo(() => (Array.isArray(questions) ? questions : []), [questions]);

  const wrongPool = useMemo(() => {
    const pool = [];
    for (const q of safeQuestions) {
      const opts = normalizeOptions(q?.options);
      for (const opt of opts) {
        if (!opt.isCorrect) pool.push(opt);
      }
    }
    return shuffle(pool);
  }, [safeQuestions]);

  const currentQuestion = safeQuestions[questionIndex];
  const totalQuestions = safeQuestions.length;

  const buildRound = (q) => {
    const opts = normalizeOptions(q?.options);
    const correct = opts.find(o => o.isCorrect) || opts[0];
    const incorrect = opts.filter(o => !o.isCorrect);

    const pickedWrong = [...incorrect];
    const pool = wrongPool.filter(o => o.text !== correct?.text);
    while (pickedWrong.length < 3 && pool.length > 0) {
      const candidate = pool.shift();
      if (!candidate) break;
      if (!pickedWrong.some(o => o.text === candidate.text)) pickedWrong.push(candidate);
    }

    const finalOptions = shuffle([correct, ...pickedWrong.slice(0, 3)].filter(Boolean))
      .slice(0, 4)
      .map((o) => ({
        id: `${Math.random().toString(16).slice(2)}_${o.text}`,
        text: o.text,
        isCorrect: Boolean(o.isCorrect)
      }));

    // Ensure we always have 4 bubbles (pad with placeholders if data is incomplete)
    while (finalOptions.length < 4) {
      finalOptions.push({
        id: `${Math.random().toString(16).slice(2)}_placeholder_${finalOptions.length}`,
        text: '—',
        isCorrect: false,
        placeholder: true
      });
    }
    
    return finalOptions;
  };

  const resetBubbles = (count) => {
    const stage = stageRef.current;
    if (!stage || !count) return;

    const width = stage.clientWidth;
    const height = stage.clientHeight;

    // Keep bubbles away from edges and the cannon area.
    const bubbleSize = Math.min(180, width * 0.38, height * 0.38);
    const radius = bubbleSize / 2;
    const minX = radius;
    const maxX = Math.max(radius, width - radius);
    const minY = radius;
    const maxY = Math.max(radius, height - radius - 90);

    const positions = [];
    const maxAttempts = 2000;
    let attempts = 0;

    while (positions.length < count && attempts < maxAttempts) {
      attempts += 1;
      const x = minX + Math.random() * Math.max(1, (maxX - minX));
      const y = minY + Math.random() * Math.max(1, (maxY - minY));

      const tooClose = positions.some((p) => {
        const dx = p.x - x;
        const dy = p.y - y;
        return Math.hypot(dx, dy) < radius * 1.6;
      });

      if (tooClose) continue;

      const speed = 0.06 + Math.random() * 0.08; // px/ms
      const angle = Math.random() * Math.PI * 2;
      positions.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed
      });
    }

    // Fallback if stage is small: allow overlaps rather than failing.
    while (positions.length < count) {
      const speed = 0.06 + Math.random() * 0.08;
      const angle = Math.random() * Math.PI * 2;
      positions.push({
        x: minX + Math.random() * Math.max(1, (maxX - minX)),
        y: minY + Math.random() * Math.max(1, (maxY - minY)),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed
      });
    }

    bubbleStatesRef.current = positions;
    setBubbleStates(positions);
  };

  useEffect(() => {
    if (safeQuestions.length > 0) {
      setQuestionIndex(0);
      setRoundOptions(buildRound(safeQuestions[0]));
      setScore(0);
      setCombo(0);
      setTimeLeft(60);
      setGameOver(false);
      setShot(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [safeQuestions.length]);

  useEffect(() => {
    if (gameOver) return;
    if (!roundOptions?.length) return;
    // Random spawn per round
    resetBubbles(roundOptions.length);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [questionIndex, roundOptions.length, gameOver]);

  useEffect(() => {
    if (gameOver) return;
    if (!roundOptions?.length) return;
    const stage = stageRef.current;
    if (!stage) return;

    const tick = (now) => {
      const last = lastFrameRef.current || now;
      const dt = Math.min(40, Math.max(8, now - last));
      lastFrameRef.current = now;

      const width = stage.clientWidth;
      const height = stage.clientHeight;
      const bubbleSize = Math.min(180, width * 0.38, height * 0.38);
      const radius = bubbleSize / 2;
      const minX = radius;
      const maxX = Math.max(radius, width - radius);
      const minY = radius;
      const maxY = Math.max(radius, height - radius - 90);

      const maxSpeed = 0.16;
      const next = bubbleStatesRef.current.map((b, idx) => {
        let x = b.x + b.vx * dt;
        let y = b.y + b.vy * dt;
        let vx = b.vx;
        let vy = b.vy;

        // Add more randomness for varied movement
        vx += (Math.random() - 0.5) * 0.0012 * dt;
        vy += (Math.random() - 0.5) * 0.0012 * dt;

        const speed = Math.hypot(vx, vy);
        if (speed > maxSpeed) {
          const k = maxSpeed / speed;
          vx *= k;
          vy *= k;
        }

        if (x <= minX) {
          x = minX;
          vx = Math.abs(vx);
        } else if (x >= maxX) {
          x = maxX;
          vx = -Math.abs(vx);
        }

        if (y <= minY) {
          y = minY;
          vy = Math.abs(vy);
        } else if (y >= maxY) {
          y = maxY;
          vy = -Math.abs(vy);
        }

        // Check collision with other bubbles to prevent overlap
        bubbleStatesRef.current.forEach((other, otherIdx) => {
          if (idx === otherIdx) return;
          
          const dx = x - other.x;
          const dy = y - other.y;
          const dist = Math.hypot(dx, dy);
          const minDist = radius * 2.1; // Slightly more spacing to avoid visual overlap
          
          if (dist < minDist && dist > 0) {
            // Push bubbles apart
            const angle = Math.atan2(dy, dx);
            const overlap = minDist - dist;
            x += Math.cos(angle) * overlap * 0.5;
            y += Math.sin(angle) * overlap * 0.5;
            
            // Add bounce effect
            const nx = dx / dist;
            const ny = dy / dist;
            const relVx = vx - (other.vx || 0);
            const relVy = vy - (other.vy || 0);
            const dotProduct = relVx * nx + relVy * ny;
            
            if (dotProduct < 0) {
              vx -= nx * dotProduct * 0.8;
              vy -= ny * dotProduct * 0.8;
            }
          }
        });

        return { x, y, vx, vy };
      });

      bubbleStatesRef.current = next;
      setBubbleStates(next);
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
      lastFrameRef.current = 0;
    };
  }, [gameOver, roundOptions?.length]);

  useEffect(() => {
    if (gameOver) return;
    if (timeLeft <= 0) {
      setGameOver(true);
      return;
    }
    const timer = setTimeout(() => setTimeLeft((t) => t - 1), 1000);
    return () => clearTimeout(timer);
  }, [timeLeft, gameOver]);

  const advance = () => {
    setShot(null);
    setQuestionIndex((idx) => {
      const next = idx + 1;
      if (next >= safeQuestions.length) {
        setGameOver(true);
        return idx;
      }
      const nextQ = safeQuestions[next];
      setRoundOptions(buildRound(nextQ));
      return next;
    });
  };

  const handleShoot = (option, idx) => {
    if (gameOver || shot) return;
    if (!option || option.placeholder) return;

    const correctIdx = roundOptions.findIndex(o => o.isCorrect);
    const isCorrect = Boolean(option.isCorrect);

    setShot({ selectedIdx: idx, correctIdx });

    if (isCorrect) {
      setScore((s) => s + (10 + combo * 2));
      setCombo((c) => c + 1);
    } else {
      setScore((s) => Math.max(0, s - 5));
      setCombo(0);
    }

    window.setTimeout(() => {
      advance();
    }, 650);
  };

  const handlePointerMove = (e) => {
    const stage = stageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const cannonX = rect.width / 2;
    const cannonY = rect.height - 36;
    const angleRad = Math.atan2(y - cannonY, x - cannonX);
    const deg = (angleRad * 180) / Math.PI;
    // Allow full rotation from left to right (-180 to 180 degrees)
    const clamped = Math.max(-180, Math.min(180, deg));
    setBarrelDeg(clamped);
  };

  const restartGame = () => {
    if (!safeQuestions.length) return;
    setScore(0);
    setTimeLeft(60);
    setGameOver(false);
    setCombo(0);
    setQuestionIndex(0);
    setRoundOptions(buildRound(safeQuestions[0]));
    setShot(null);
    setRatingSubmitted(false);
    resetBubbles(4);
  };

  const handleRatingSubmit = async ({ questionId, rating, tags, notes, timestamp }) => {
    const userId = localStorage.getItem('userId') || '1';
    try {
      await api.submitQuestionFeedback({
        userId,
        quizId: quizId || null,
        topic: quizTitle || 'Blast Game',
        questionId,
        question_text: 'Blast Game Quiz',
        question_type: 'blast',
        rating,
        tags,
        notes,
        createdAt: timestamp,
        source: 'blast-game'
      });
      setRatingSubmitted(true);
      setShowRating(false);
    } catch (error) {
      console.error('Failed to submit rating:', error);
    }
  };

  if (!questions || questions.length === 0) {
    return <div className="game-container"><p>{t('NoQuestionsAvailable') || 'No questions available'}</p></div>;
  }

  return (
    <div className="blast-game">
      <div className="game-header">
        <h2><i className="bi bi-lightning-fill"></i> Blast</h2>
        <div className="game-stats">
          <span className="score">{t('score') || 'Score'}: {score}</span>
          {combo > 0 && <span className="combo">{t('ComboLabel') || 'Combo'}: x{combo}</span>}
          <span className={`timer ${timeLeft <= 10 ? 'warning' : ''}`}>
            <i className="bi bi-clock"></i> {timeLeft}s
          </span>
        </div>
      </div>

      {!gameOver ? (
        <div className="blast-content">
          <div className="blast-question-bar">
            <div className="blast-question-label">{t('QuestionLabel') || 'Question'} {Math.min(questionIndex + 1, totalQuestions)} / {totalQuestions}</div>
            <div className="blast-question-text">{currentQuestion?.text || '—'}</div>
          </div>

          <div className="blast-stage" ref={stageRef} onPointerMove={handlePointerMove}>
            <div className="blast-bubbles" aria-label={t('AnswerOptionsAria') || 'Answer options'}>
              {roundOptions.map((opt, idx) => {
                const isShot = shot?.selectedIdx === idx;
                const isCorrect = opt.isCorrect;
                const showCorrectRing = shot && isCorrect;
                const showWrongRing = shot && isShot && !isCorrect;
                const pos = bubbleStates[idx];

                return (
                  <button
                    key={opt.id}
                    type="button"
                    className={[
                      'blast-bubble',
                      opt.placeholder ? 'blast-bubble--placeholder' : '',
                      showCorrectRing ? 'blast-bubble--correct' : '',
                      showWrongRing ? 'blast-bubble--wrong' : '',
                      isShot ? 'blast-bubble--selected' : ''
                    ].filter(Boolean).join(' ')}
                    style={pos ? { left: `${pos.x}px`, top: `${pos.y}px` } : undefined}
                    onClick={() => handleShoot(opt, idx)}
                    disabled={Boolean(shot) || opt.placeholder}
                  >
                    <span className="blast-bubble-text">{opt.text}</span>
                  </button>
                );
              })}
            </div>

            <div className="blast-cannon" aria-hidden="true">
              <div className="blast-cannon-base" />
              <div className="blast-cannon-barrel" style={{ transform: `rotate(${barrelDeg}deg)` }} />
            </div>
          </div>
        </div>
      ) : (
        <div className="game-over">
          <div className="game-over-content">
            <i className="bi bi-trophy-fill"></i>
            <h3>{t('TimesUpTitle') || "Time's Up!"}</h3>
            <p className="final-score">{t('FinalScoreLabel') || 'Final Score'}: <strong>{score}</strong></p>
            <p className="max-combo">{t('BestComboLabel') || 'Best Combo'}: x{combo}</p>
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
        </div>
      )}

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
                questionId={`blast-game-${Date.now()}`}
                questionText={quizTitle || 'Blast Game Quiz'}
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

export default BlastGame;
