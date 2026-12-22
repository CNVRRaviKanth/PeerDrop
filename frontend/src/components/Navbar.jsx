import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { FiMenu, FiX, FiLogOut, FiUser } from 'react-icons/fi';
import ThemeToggle from './ThemeToggle';
import { useAuth } from '../context/AuthContext';
import './Navbar.css';

function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const toggleMobile = () => setMobileOpen(prev => !prev);
  const closeMobile = () => setMobileOpen(false);

  const handleLogout = async () => {
    await logout();
    closeMobile();
    navigate('/');
  };

  return (
    <nav className="navbar-container" id="main-navbar">
      <div className="navbar-inner container">
        {/* Logo */}
        <Link to="/" className="navbar-logo" onClick={closeMobile} aria-label="PeerDrop Home">
          <svg className="navbar-logo-icon" viewBox="0 0 32 32" width="32" height="32" aria-hidden="true">
            <defs>
              <linearGradient id="logo-g" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="var(--accent)" />
                <stop offset="100%" stopColor="var(--accent-hover)" />
              </linearGradient>
            </defs>
            <rect width="32" height="32" rx="8" fill="var(--bg-secondary)" stroke="var(--border-color)" strokeWidth="1" />
            <path d="M16 7 L16 18 M11.5 14 L16 18.5 L20.5 14" stroke="url(#logo-g)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <circle cx="10.5" cy="24" r="2" fill="var(--accent)" opacity="0.9" />
            <circle cx="21.5" cy="24" r="2" fill="var(--accent-hover)" opacity="0.9" />
            <line x1="12.5" y1="24" x2="19.5" y2="24" stroke="url(#logo-g)" strokeWidth="1.5" strokeDasharray="2 2" />
          </svg>
          <span className="navbar-logo-text">
            Peer<span className="navbar-logo-accent">Drop</span>
          </span>
        </Link>

        {/* Desktop Actions */}
        <div className="navbar-actions">
          {user ? (
            <>
              <Link to="/profile" className="nav-user-info" title="View Profile">
                <FiUser />
                <span style={{ fontWeight: '500' }}>{user?.fullName?.split(' ')[0] || 'User'}</span>
              </Link>
              <Link to="/dashboard" className="btn btn-outline-accent btn-sm" id="nav-dashboard-btn">
                Dashboard
              </Link>
              <button onClick={handleLogout} className="btn btn-accent btn-sm" id="nav-logout-btn">
                <FiLogOut style={{ marginRight: '6px' }} />
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/signup" className="btn btn-outline-accent btn-sm" id="nav-signup-btn">
                Sign Up
              </Link>
              <Link to="/login" className="btn btn-accent btn-sm" id="nav-login-btn">
                Login
              </Link>
            </>
          )}
          <ThemeToggle />
        </div>

        {/* Mobile Toggle */}
        <div className="navbar-mobile-controls">
          <ThemeToggle />
          <button
            className="navbar-hamburger"
            onClick={toggleMobile}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
            id="nav-hamburger"
          >
            {mobileOpen ? <FiX size={22} /> : <FiMenu size={22} />}
          </button>
        </div>

        {/* Mobile Menu */}
        <div className={`navbar-mobile-menu ${mobileOpen ? 'open' : ''}`}>
          {user ? (
            <>
              <Link to="/profile" className="nav-user-info-mobile" onClick={closeMobile}>
                <FiUser />
                <span style={{ fontWeight: '500' }}>{user?.fullName || 'User'}</span>
              </Link>
              <Link to="/dashboard" className="btn btn-outline-accent w-100" onClick={closeMobile} id="nav-mobile-dashboard">
                Dashboard
              </Link>
              <button onClick={handleLogout} className="btn btn-accent w-100" id="nav-mobile-logout">
                <FiLogOut style={{ marginRight: '6px' }} />
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/signup" className="btn btn-outline-accent w-100" onClick={closeMobile} id="nav-mobile-signup">
                Sign Up
              </Link>
              <Link to="/login" className="btn btn-accent w-100" onClick={closeMobile} id="nav-mobile-login">
                Login
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}

export default Navbar;
