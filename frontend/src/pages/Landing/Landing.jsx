import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  FiShield, FiZap, FiCheckCircle,
  FiSmartphone, FiRefreshCw, FiUploadCloud,
  FiArrowRight, FiDroplet, FiShare2, FiSend,
  FiLock
} from 'react-icons/fi';
import './Landing.css';

function Landing() {
  const { user } = useAuth();
  const observerRef = useRef(null);

  useEffect(() => {
    // Intersection Observer for scroll animations
    observerRef.current = new IntersectionObserver(
      (entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            observerRef.current.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -50px 0px' }
    );

    const elements = document.querySelectorAll('.reveal');
    elements.forEach(el => observerRef.current.observe(el));

    return () => {
      if (observerRef.current) observerRef.current.disconnect();
    };
  }, []);

  const features = [
    {
      icon: <FiShield size={28} />,
      title: 'End-to-End Encrypted',
      desc: 'DTLS encryption is enforced by the browser on every WebRTC data channel. Your files are always encrypted in transit.'
    },
    {
      icon: <FiZap size={28} />,
      title: 'Lightning Fast',
      desc: 'Direct browser-to-browser transfers. No upload to a server, no download from a server — just pure peer-to-peer speed.'
    },
    {
      icon: <FiCheckCircle size={28} />,
      title: 'SHA-256 Verified',
      desc: 'Every file is integrity-checked on arrival. The receiver computes a SHA-256 hash and compares it against the sender\'s hash.'
    },
    {
      icon: <FiSmartphone size={28} />,
      title: 'Cross Platform',
      desc: 'Works on Chrome, Firefox, Safari, and Edge. Share files between any devices with a modern browser.'
    },
    {
      icon: <FiRefreshCw size={28} />,
      title: 'Resume Transfers',
      desc: 'Connection dropped? PeerDrop automatically reconnects and resumes from the last successfully received chunk.'
    },
    {
      icon: <FiUploadCloud size={28} />,
      title: 'No File Limits',
      desc: 'No server-imposed size restrictions. Transfer files as large as your device can handle — the server never touches your data.'
    }
  ];

  const steps = [
    {
      icon: <FiDroplet size={32} />,
      step: '01',
      title: 'Create a Room',
      desc: 'Drop a file or click the upload zone. A unique room code and QR code are generated instantly.'
    },
    {
      icon: <FiShare2 size={32} />,
      step: '02',
      title: 'Share the Code',
      desc: 'Send the room code or shareable link to your peer. They can join from any device with a browser.'
    },
    {
      icon: <FiSend size={32} />,
      step: '03',
      title: 'Transfer Directly',
      desc: 'Files flow directly between browsers with live progress, speed metrics, and SHA-256 verification on completion.'
    }
  ];

  return (
    <main className="landing" id="landing-page">
      {/* === Hero Section === */}
      <section className="hero" id="hero-section">
        <div className="hero-bg">
          <div className="hero-orb hero-orb-1"></div>
          <div className="hero-orb hero-orb-2"></div>
          <div className="hero-orb hero-orb-3"></div>
          <div className="hero-grid"></div>
        </div>

        <div className="hero-content container">
          <div className="hero-badge animate-fade-in-up">
            <FiShield size={14} />
            <span>End-to-End Encrypted · Zero Server Storage</span>
          </div>

          <h1 className="hero-title animate-fade-in-up stagger-1">
            Share files directly.
            <br />
            <span className="hero-title-accent">No servers. No limits.</span>
          </h1>

          <p className="hero-subtitle animate-fade-in-up stagger-2">
            PeerDrop enables direct browser-to-browser file transfers using WebRTC.
            Your files never touch a server — they flow directly between peers,
            encrypted and integrity-verified.
          </p>

          <div className="hero-actions animate-fade-in-up stagger-3">
            {user ? (
              <Link to="/dashboard" className="btn btn-accent btn-lg" id="hero-dashboard">
                Go to Dashboard
                <FiArrowRight size={18} />
              </Link>
            ) : (
              <Link to="/signup" className="btn btn-accent btn-lg" id="hero-get-started">
                Get Started
                <FiArrowRight size={18} />
              </Link>
            )}
            <a href="#features" className="btn btn-outline-accent btn-lg" id="hero-learn-more">
              Learn More
            </a>
          </div>

          <div className="hero-stats animate-fade-in-up stagger-4">
            <div className="hero-stat">
              <span className="hero-stat-value">P2P</span>
              <span className="hero-stat-label">Direct Transfer</span>
            </div>
            <div className="hero-stat-divider"></div>
            <div className="hero-stat">
              <span className="hero-stat-value">256-bit</span>
              <span className="hero-stat-label">DTLS Encryption</span>
            </div>
            <div className="hero-stat-divider"></div>
            <div className="hero-stat">
              <span className="hero-stat-value">SHA-256</span>
              <span className="hero-stat-label">Integrity Check</span>
            </div>
          </div>
        </div>
      </section>

      {/* === Features Section === */}
      <section className="section features-section" id="features">
        <div className="container">
          <div className="reveal">
            <h2 className="section-title">Why PeerDrop?</h2>
            <p className="section-subtitle">
              Built for privacy, speed, and reliability. Every feature is designed
              to keep your files secure and transfers fast.
            </p>
          </div>

          <div className="features-grid">
            {features.map((feature, i) => (
              <div
                key={i}
                className={`feature-card glass-card reveal stagger-${i + 1}`}
              >
                <div className="feature-icon">
                  {feature.icon}
                </div>
                <h3 className="feature-title">{feature.title}</h3>
                <p className="feature-desc">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* === How It Works === */}
      <section className="section how-section" id="how-it-works">
        <div className="container">
          <div className="reveal">
            <h2 className="section-title">How It Works</h2>
            <p className="section-subtitle">
              Three simple steps to transfer files securely between any two devices.
            </p>
          </div>

          <div className="steps-grid">
            {steps.map((step, i) => (
              <div key={i} className={`step-card reveal stagger-${i + 1}`}>
                <div className="step-number">{step.step}</div>
                <div className="step-icon-wrap">
                  {step.icon}
                </div>
                <h3 className="step-title">{step.title}</h3>
                <p className="step-desc">{step.desc}</p>
                {i < steps.length - 1 && (
                  <div className="step-connector">
                    <FiArrowRight size={20} />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* === Security Callout === */}
      <section className="section security-section" id="security">
        <div className="container">
          <div className="security-card glass-card reveal">
            <div className="security-icon-wrap">
              <FiLock size={48} />
            </div>
            <div className="security-content">
              <h2 className="security-title">Zero bytes touch the server</h2>
              <p className="security-desc">
                PeerDrop's signaling server only facilitates the initial WebRTC handshake between peers.
                Once the connection is established, all file data flows directly between browsers using
                encrypted DTLS channels. The server never logs, stores, or inspects any file content.
                Transfer metadata — file names, sizes, and hashes — is stored only for your transfer history.
              </p>
              <div className="security-badges">
                <span className="badge-accent">
                  <FiShield size={14} />
                  DTLS Encrypted
                </span>
                <span className="badge-accent">
                  <FiCheckCircle size={14} />
                  SHA-256 Verified
                </span>
                <span className="badge-accent">
                  <FiZap size={14} />
                  No Server Storage
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* === CTA Banner === */}
      <section className="section cta-section" id="cta">
        <div className="container">
          <div className="cta-card reveal">
            <h2 className="cta-title">Ready to drop?</h2>
            <p className="cta-subtitle">
              Start sharing files securely in seconds. No installation required.
            </p>
            <Link to="/signup" className="btn btn-accent btn-lg" id="cta-create-account">
              Create Your Account
              <FiArrowRight size={18} />
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}

export default Landing;
