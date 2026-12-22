import { useTheme } from '../context/ThemeContext';
import { FiSun, FiMoon } from 'react-icons/fi';
import './ThemeToggle.css';

function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();

  return (
    <button
      className="theme-toggle-btn"
      onClick={toggleTheme}
      aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
      title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
      id="theme-toggle"
    >
      <span className={`theme-icon ${theme === 'dark' ? 'rotate-in' : 'rotate-out'}`}>
        {theme === 'dark' ? <FiMoon size={18} /> : <FiSun size={18} />}
      </span>
    </button>
  );
}

export default ThemeToggle;
