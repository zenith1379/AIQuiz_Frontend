import React, { useState } from 'react';
import { soundManager } from '../utils/soundManager';

const SoundControl = () => {
  const [isEnabled, setIsEnabled] = useState(soundManager.isEnabled());
  const [volume, setVolume] = useState(0.5);
  const [showControls, setShowControls] = useState(false);

  const toggleSound = () => {
    const newState = soundManager.toggle();
    setIsEnabled(newState);
    soundManager.play('button-click');
  };

  const handleVolumeChange = (e) => {
    const newVolume = parseFloat(e.target.value);
    setVolume(newVolume);
    soundManager.setVolume(newVolume);
  };

  const testSound = (soundName) => {
    soundManager.play(soundName);
  };

  return (
    <div style={{
      position: 'fixed',
      bottom: '2rem',
      right: '2rem',
      zIndex: 1000
    }}>
      {/* Main Toggle Button */}
      <button
        onClick={toggleSound}
        style={{
          width: '56px',
          height: '56px',
          borderRadius: '50%',
          border: 'none',
          background: isEnabled 
            ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
            : 'linear-gradient(135deg, #9ca3af 0%, #6b7280 100%)',
          color: 'white',
          fontSize: '1.5rem',
          cursor: 'pointer',
          boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
          transition: 'all 0.3s ease',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}
        onMouseEnter={(e) => {
          e.target.style.transform = 'scale(1.1)';
        }}
        onMouseLeave={(e) => {
          e.target.style.transform = 'scale(1)';
        }}
        title={isEnabled ? 'Sound ON' : 'Sound OFF'}
      >
        <i className={`bi bi-volume-${isEnabled ? 'up' : 'mute'}-fill`}></i>
      </button>

      {/* Extended Controls */}
      <button
        onClick={() => setShowControls(!showControls)}
        style={{
          width: '40px',
          height: '40px',
          borderRadius: '50%',
          border: 'none',
          background: '#e5e7eb',
          color: '#374151',
          fontSize: '1rem',
          cursor: 'pointer',
          marginTop: '0.5rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
        }}
        title="Sound Settings"
      >
        <i className="bi bi-gear-fill"></i>
      </button>

      {/* Control Panel */}
      {showControls && (
        <div style={{
          position: 'absolute',
          bottom: '120px',
          right: 0,
          background: 'white',
          borderRadius: '16px',
          padding: '1.5rem',
          boxShadow: '0 8px 24px rgba(0,0,0,0.15)',
          minWidth: '280px',
          maxHeight: '400px',
          overflowY: 'auto'
        }}>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '1rem'
          }}>
            <h4 style={{ margin: 0, fontSize: '1rem', color: '#1f2937' }}>
              <i className="bi bi-music-note-beamed me-2"></i>
              Sound Settings
            </h4>
            <button
              onClick={() => setShowControls(false)}
              style={{
                background: 'none',
                border: 'none',
                fontSize: '1.2rem',
                cursor: 'pointer',
                color: '#9ca3af'
              }}
            >
              <i className="bi bi-x"></i>
            </button>
          </div>

          {/* Volume Control */}
          <div style={{ marginBottom: '1.5rem' }}>
            <label style={{
              display: 'block',
              fontSize: '0.85rem',
              color: '#6b7280',
              marginBottom: '0.5rem'
            }}>
              Volume: {Math.round(volume * 100)}%
            </label>
            <input
              type="range"
              min="0"
              max="1"
              step="0.1"
              value={volume}
              onChange={handleVolumeChange}
              disabled={!isEnabled}
              style={{
                width: '100%',
                accentColor: '#667eea'
              }}
            />
          </div>

          {/* Test Sounds */}
          <div>
            <label style={{
              display: 'block',
              fontSize: '0.85rem',
              color: '#6b7280',
              marginBottom: '0.5rem'
            }}>
              Test Sounds:
            </label>
            <div style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '0.5rem'
            }}>
              {[
                { name: 'correct', icon: 'check-circle', label: 'Correct' },
                { name: 'incorrect', icon: 'x-circle', label: 'Wrong' },
                { name: 'student-join', icon: 'person-plus', label: 'Join' },
                { name: 'quiz-start', icon: 'play', label: 'Start' },
                { name: 'next-question', icon: 'arrow-right', label: 'Next' },
                { name: 'quiz-end', icon: 'flag', label: 'End' }
              ].map(sound => (
                <button
                  key={sound.name}
                  onClick={() => testSound(sound.name)}
                  disabled={!isEnabled}
                  style={{
                    padding: '0.5rem',
                    borderRadius: '8px',
                    border: '1px solid #e5e7eb',
                    background: 'white',
                    cursor: isEnabled ? 'pointer' : 'not-allowed',
                    fontSize: '0.75rem',
                    color: isEnabled ? '#374151' : '#9ca3af',
                    transition: 'all 0.2s'
                  }}
                  onMouseEnter={(e) => {
                    if (isEnabled) e.target.style.background = '#f9fafb';
                  }}
                  onMouseLeave={(e) => {
                    e.target.style.background = 'white';
                  }}
                >
                  <i className={`bi bi-${sound.icon} me-1`}></i>
                  {sound.label}
                </button>
              ))}
            </div>
          </div>

          <div style={{
            marginTop: '1rem',
            padding: '0.75rem',
            background: '#f9fafb',
            borderRadius: '8px',
            fontSize: '0.75rem',
            color: '#6b7280'
          }}>
            <i className="bi bi-info-circle me-1"></i>
            Sounds enhance the quiz experience with audio feedback
          </div>
        </div>
      )}
    </div>
  );
};

export default SoundControl;
