// Sound Manager for Quiz Game
class SoundManager {
  constructor() {
    this.sounds = {};
    this.enabled = true;
    this.volume = 0.5;
    this.loadSounds();
  }

  loadSounds() {
    // Define sound URLs (you can replace with actual audio files)
    const soundUrls = {
      'student-join': '/sounds/join.mp3',
      'quiz-start': '/sounds/start.mp3',
      'correct': '/sounds/correct.mp3',
      'incorrect': '/sounds/wrong.mp3',
      'next-question': '/sounds/next.mp3',
      'quiz-end': '/sounds/finish.mp3',
      'countdown': '/sounds/tick.mp3',
      'kick': '/sounds/kick.mp3',
      'button-click': '/sounds/click.mp3',
      'notification': '/sounds/notification.mp3'
    };

    // Load all sounds
    Object.entries(soundUrls).forEach(([name, url]) => {
      try {
        const audio = new Audio(url);
        audio.volume = this.volume;
        audio.preload = 'auto';
        this.sounds[name] = audio;
      } catch (error) {
        console.warn(`Failed to load sound: ${name}`, error);
        
        // Fallback: Create simple beep sounds using Web Audio API
        this.sounds[name] = this.createBeepSound(name);
      }
    });
  }

  createBeepSound(type) {
    // Create synthesized sounds as fallback
    const frequencies = {
      'student-join': 523.25,      // C5
      'quiz-start': [261.63, 329.63, 392.00], // C4-E4-G4 chord
      'correct': [523.25, 659.25],  // C5-E5
      'incorrect': [220.00, 196.00], // A3-G3
      'next-question': 440.00,      // A4
      'quiz-end': [392.00, 493.88, 523.25], // G4-B4-C5
      'countdown': 880.00,          // A5
      'kick': 110.00,               // A2
      'button-click': 1046.50,      // C6
      'notification': 784.00        // G5
    };

    return {
      play: () => {
        if (!this.enabled) return;
        
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;

        const audioContext = new AudioContext();
        const freq = frequencies[type] || 440;
        
        if (Array.isArray(freq)) {
          // Play chord
          freq.forEach((f, i) => {
            this.playTone(audioContext, f, 0.3, i * 0.1);
          });
        } else {
          // Play single tone
          this.playTone(audioContext, freq, 0.2);
        }
      },
      volume: this.volume
    };
  }

  playTone(audioContext, frequency, duration, delay = 0) {
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    oscillator.frequency.value = frequency;
    oscillator.type = 'sine';

    gainNode.gain.setValueAtTime(this.volume * 0.3, audioContext.currentTime + delay);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + delay + duration);

    oscillator.start(audioContext.currentTime + delay);
    oscillator.stop(audioContext.currentTime + delay + duration);
  }

  play(soundName) {
    if (!this.enabled) return;

    const sound = this.sounds[soundName];
    if (!sound) {
      // Silently skip if sound not found
      return;
    }

    try {
      // Clone the audio for multiple simultaneous plays
      if (sound.cloneNode) {
        const clone = sound.cloneNode();
        clone.volume = this.volume;
        clone.play().catch(err => {
          // Silently fail - expected when no audio files exist
        });
      } else {
        // For Web Audio API synthesized sounds
        sound.play();
      }
    } catch (error) {
      // Silently fail - expected when audio not supported
    }
  }

  setVolume(volume) {
    this.volume = Math.max(0, Math.min(1, volume));
    Object.values(this.sounds).forEach(sound => {
      if (sound.volume !== undefined) {
        sound.volume = this.volume;
      }
    });
  }

  toggle() {
    this.enabled = !this.enabled;
    return this.enabled;
  }

  enable() {
    this.enabled = true;
  }

  disable() {
    this.enabled = false;
  }

  isEnabled() {
    return this.enabled;
  }
}

// Create singleton instance
export const soundManager = new SoundManager();

// React hook for easy use in components
export const useSound = () => {
  const play = (soundName) => soundManager.play(soundName);
  const setVolume = (volume) => soundManager.setVolume(volume);
  const toggle = () => soundManager.toggle();
  const isEnabled = () => soundManager.isEnabled();

  return { play, setVolume, toggle, isEnabled };
};
