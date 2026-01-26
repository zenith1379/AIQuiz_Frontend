// Quiz Utils Tests
import { describe, it, expect } from 'vitest';

const quizUtils = {
  validateQuiz: (quiz) => {
    if (!quiz) return { valid: false, error: 'Quiz is required' };
    if (!quiz.title?.trim()) return { valid: false, error: 'Title is required' };
    if (!quiz.questions?.length) return { valid: false, error: 'At least one question is required' };
    return { valid: true };
  },

  calculateScore: (answers, questions) => {
    if (!answers || !questions) return 0;
    let correct = 0;
    questions.forEach((q, idx) => {
      const correctChoice = q.choices?.find(c => c.is_correct);
      if (correctChoice && answers[idx] === correctChoice.choice_id) correct++;
    });
    return Math.round((correct / questions.length) * 100);
  },

  formatTime: (seconds) => {
    if (typeof seconds !== 'number' || seconds < 0) return '00:00';
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  },

  shuffleArray: (arr) => {
    if (!Array.isArray(arr)) return [];
    const shuffled = [...arr];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  },

  getDifficultyLabel: (d) => ({ easy: 'Easy', medium: 'Medium', hard: 'Hard' }[d] || 'Unknown')
};

describe('quizUtils', () => {
  describe('validateQuiz', () => {
    it('invalid for null', () => expect(quizUtils.validateQuiz(null).valid).toBe(false));
    it('invalid for empty title', () => expect(quizUtils.validateQuiz({ title: '', questions: [] }).valid).toBe(false));
    it('invalid for no questions', () => expect(quizUtils.validateQuiz({ title: 'Test', questions: [] }).valid).toBe(false));
    it('valid for complete quiz', () => expect(quizUtils.validateQuiz({ title: 'Test', questions: [{}] }).valid).toBe(true));
  });

  describe('calculateScore', () => {
    const questions = [
      { choices: [{ choice_id: 1, is_correct: true }, { choice_id: 2, is_correct: false }] },
      { choices: [{ choice_id: 3, is_correct: false }, { choice_id: 4, is_correct: true }] }
    ];

    it('returns 0 for empty inputs', () => expect(quizUtils.calculateScore(null, null)).toBe(0));
    it('100% for all correct', () => expect(quizUtils.calculateScore([1, 4], questions)).toBe(100));
    it('50% for half correct', () => expect(quizUtils.calculateScore([1, 3], questions)).toBe(50));
    it('0% for all wrong', () => expect(quizUtils.calculateScore([2, 3], questions)).toBe(0));
  });

  describe('formatTime', () => {
    it('formats 0 as 00:00', () => expect(quizUtils.formatTime(0)).toBe('00:00'));
    it('formats 65 as 01:05', () => expect(quizUtils.formatTime(65)).toBe('01:05'));
    it('formats 3600 as 60:00', () => expect(quizUtils.formatTime(3600)).toBe('60:00'));
    it('handles negative', () => expect(quizUtils.formatTime(-10)).toBe('00:00'));
    it('handles non-number', () => expect(quizUtils.formatTime('x')).toBe('00:00'));
  });

  describe('shuffleArray', () => {
    it('returns [] for non-array', () => expect(quizUtils.shuffleArray(null)).toEqual([]));
    it('preserves elements', () => {
      const arr = [1, 2, 3, 4, 5];
      expect(quizUtils.shuffleArray(arr).sort()).toEqual(arr.sort());
    });
    it('does not mutate original', () => {
      const arr = [1, 2, 3];
      const copy = [...arr];
      quizUtils.shuffleArray(arr);
      expect(arr).toEqual(copy);
    });
  });

  describe('getDifficultyLabel', () => {
    it('returns correct labels', () => {
      expect(quizUtils.getDifficultyLabel('easy')).toBe('Easy');
      expect(quizUtils.getDifficultyLabel('medium')).toBe('Medium');
      expect(quizUtils.getDifficultyLabel('hard')).toBe('Hard');
    });
    it('returns Unknown for invalid', () => expect(quizUtils.getDifficultyLabel('x')).toBe('Unknown'));
  });
});
