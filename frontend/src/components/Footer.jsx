import { FiGithub, FiHeart } from 'react-icons/fi';
import './Footer.css';

function Footer() {
  return (
    <footer className="footer" id="main-footer">
      <div className="footer-inner container">
        <div className="footer-left">
          <p className="footer-copy">
            &copy; {new Date().getFullYear()} PeerDrop. All rights reserved.
          </p>
        </div>
        <div className="footer-links">
          <a href="#" className="footer-link">Privacy Policy</a>
          <span className="footer-divider">·</span>
          <a href="#" className="footer-link">Terms of Service</a>
          <span className="footer-divider">·</span>
          <a href="#" className="footer-link" aria-label="GitHub Repository">
            <FiGithub size={16} />
            <span>GitHub</span>
          </a>
        </div>
        <div className="footer-made-with">
          <span>Made with</span>
          <FiHeart size={14} className="footer-heart" />
          <span>using WebRTC</span>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
