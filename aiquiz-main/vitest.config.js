import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    // Use jsdom for DOM testing
    environment: 'jsdom',
    
    // Global test APIs (describe, it, expect)
    globals: true,
    
    // Setup files
    setupFiles: ['./src/tests/setup.js'],
    
    // Test file patterns
    include: ['src/**/*.{test,spec}.{js,jsx}'],
    
    // Coverage configuration
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html', 'lcov'],
      exclude: [
        'node_modules/',
        'src/tests/',
        '**/*.d.ts',
        'src/main.jsx',
        'src/config.js'
      ],
      thresholds: {
        global: {
          branches: 40,
          functions: 40,
          lines: 40,
          statements: 40
        }
      }
    },
    
    // CSS handling
    css: true
  }
});
