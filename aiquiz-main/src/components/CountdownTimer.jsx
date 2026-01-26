import React, { useState, useEffect } from 'react';
import './CountdownTimer.css';

const CountdownTimer = ({ timers, onRemoveTimer }) => {
  const [currentTime, setCurrentTime] = useState(Date.now());

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(Date.now());
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const formatTime = (ms) => {
    if (ms <= 0) return '00:00:00';
    
    const totalSeconds = Math.floor(ms / 1000);
    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    if (days > 0) {
      return `${days}d ${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    }
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  };

  const getTimeRemaining = (targetTime) => {
    return targetTime - currentTime;
  };

  if (!timers || timers.length === 0) return null;

  return (
    <div className="countdown-timers-container">
      {timers.map((timer) => {
        const timeRemaining = getTimeRemaining(timer.targetTime);
        const isExpired = timeRemaining <= 0;

        return (
          <div 
            key={timer.id} 
            className={`countdown-timer-card ${isExpired ? 'expired' : ''}`}
          >
            <button
              className="timer-close-btn"
              onClick={() => onRemoveTimer(timer.id)}
              title="Close timer"
            >
              <i className="bi bi-x-lg"></i>
            </button>
            
            <div className="timer-icon">
              <i className={`bi ${isExpired ? 'bi-alarm' : 'bi-hourglass-split'}`}></i>
            </div>
            
            <div className="timer-content">
              <div className="timer-title">{timer.title}</div>
              <div className="timer-countdown">
                {isExpired ? (
                  <span className="timer-expired-text">Time's Up!</span>
                ) : (
                  formatTime(timeRemaining)
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default CountdownTimer;
