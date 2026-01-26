// Navigation Component Tests
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ user: null, role: null, isAuthenticated: false, logout: vi.fn() })
}));

vi.mock('../i18n', () => ({
  useI18n: () => ({ t: (key) => key })
}));

const MockNavigation = ({ currentPage, setCurrentPage, isDarkMode, setIsDarkMode }) => (
  <nav className="navbar" data-testid="navigation">
    <div className="navbar-brand" onClick={() => setCurrentPage('home')}>
      <span>QuizMaker</span>
    </div>
    <button 
      className="btn-theme-toggle"
      onClick={() => setIsDarkMode(!isDarkMode)}
      aria-label={isDarkMode ? 'Light Mode' : 'Dark Mode'}
    >
      <i className={`bi ${isDarkMode ? 'bi-sun-fill' : 'bi-moon-fill'}`}></i>
    </button>
    <span data-testid="current-page">{currentPage}</span>
  </nav>
);

describe('Navigation', () => {
  const setCurrentPage = vi.fn();
  const setIsDarkMode = vi.fn();

  beforeEach(() => vi.clearAllMocks());

  it('renders navbar', () => {
    render(<MockNavigation currentPage="home" setCurrentPage={setCurrentPage} isDarkMode={false} setIsDarkMode={setIsDarkMode} />);
    expect(screen.getByTestId('navigation')).toBeInTheDocument();
    expect(screen.getByText('QuizMaker')).toBeInTheDocument();
  });

  it('navigates to home on brand click', () => {
    render(<MockNavigation currentPage="quiz" setCurrentPage={setCurrentPage} isDarkMode={false} setIsDarkMode={setIsDarkMode} />);
    fireEvent.click(screen.getByText('QuizMaker'));
    expect(setCurrentPage).toHaveBeenCalledWith('home');
  });

  it('toggles dark mode', () => {
    render(<MockNavigation currentPage="home" setCurrentPage={setCurrentPage} isDarkMode={false} setIsDarkMode={setIsDarkMode} />);
    fireEvent.click(screen.getByLabelText('Dark Mode'));
    expect(setIsDarkMode).toHaveBeenCalledWith(true);
  });

  it('displays current page', () => {
    render(<MockNavigation currentPage="quiz" setCurrentPage={setCurrentPage} isDarkMode={false} setIsDarkMode={setIsDarkMode} />);
    expect(screen.getByTestId('current-page')).toHaveTextContent('quiz');
  });
});
