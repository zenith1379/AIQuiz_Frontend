// Auth Utils Tests
import { describe, it, expect } from 'vitest';

const authUtils = {
  isValidEmail: (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email),
  
  isValidPassword: (pwd) => pwd?.length >= 6,

  parseToken: (token) => {
    try {
      if (!token) return null;
      const parts = token.split('.');
      if (parts.length !== 3) return null;
      return JSON.parse(atob(parts[1]));
    } catch { return null; }
  },

  isTokenExpired: (token) => {
    const payload = authUtils.parseToken(token);
    if (!payload?.exp) return true;
    return Date.now() >= payload.exp * 1000;
  },

  getUserRole: (token) => authUtils.parseToken(token)?.role || 'student',

  validateRegistration: (data) => {
    const errors = [];
    if (!data.username || data.username.trim().length < 3) errors.push('Username must be at least 3 characters');
    if (!authUtils.isValidEmail(data.email)) errors.push('Invalid email format');
    if (!authUtils.isValidPassword(data.password)) errors.push('Password must be at least 6 characters');
    if (data.password !== data.confirmPassword) errors.push('Passwords do not match');
    return { valid: errors.length === 0, errors };
  }
};

describe('authUtils', () => {
  describe('isValidEmail', () => {
    it('accepts valid emails', () => {
      ['user@example.com', 'user.name@domain.org'].forEach(e => expect(authUtils.isValidEmail(e)).toBe(true));
    });
    it('rejects invalid emails', () => {
      ['notanemail', 'missing@domain', '@no.com'].forEach(e => expect(authUtils.isValidEmail(e)).toBe(false));
    });
  });

  describe('isValidPassword', () => {
    it('accepts 6+ chars', () => expect(authUtils.isValidPassword('password123')).toBe(true));
    it('rejects short passwords', () => expect(authUtils.isValidPassword('12345')).toBe(false));
    it('rejects null', () => expect(authUtils.isValidPassword(null)).toBe(false));
  });

  describe('parseToken', () => {
    it('parses valid JWT', () => {
      const payload = { userId: 1, role: 'student' };
      const token = `h.${btoa(JSON.stringify(payload))}.s`;
      expect(authUtils.parseToken(token)).toEqual(payload);
    });
    it('returns null for invalid', () => {
      expect(authUtils.parseToken(null)).toBe(null);
      expect(authUtils.parseToken('invalid')).toBe(null);
    });
  });

  describe('isTokenExpired', () => {
    it('true for expired', () => {
      const token = `h.${btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1000) - 3600 }))}.s`;
      expect(authUtils.isTokenExpired(token)).toBe(true);
    });
    it('false for valid', () => {
      const token = `h.${btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 3600 }))}.s`;
      expect(authUtils.isTokenExpired(token)).toBe(false);
    });
  });

  describe('getUserRole', () => {
    it('extracts role', () => {
      const token = `h.${btoa(JSON.stringify({ role: 'teacher' }))}.s`;
      expect(authUtils.getUserRole(token)).toBe('teacher');
    });
    it('defaults to student', () => expect(authUtils.getUserRole(null)).toBe('student'));
  });

  describe('validateRegistration', () => {
    it('passes valid data', () => {
      const result = authUtils.validateRegistration({
        username: 'testuser', email: 'test@example.com', password: 'pass123', confirmPassword: 'pass123'
      });
      expect(result.valid).toBe(true);
    });
    it('rejects short username', () => {
      const result = authUtils.validateRegistration({ username: 'ab', email: 'test@example.com', password: 'pass123', confirmPassword: 'pass123' });
      expect(result.errors).toContain('Username must be at least 3 characters');
    });
    it('rejects password mismatch', () => {
      const result = authUtils.validateRegistration({ username: 'test', email: 'test@example.com', password: 'pass123', confirmPassword: 'diff' });
      expect(result.errors).toContain('Passwords do not match');
    });
  });
});
