import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FiUser, FiMail, FiLock, FiEye, FiEyeOff, FiArrowRight, FiCheck, FiX } from 'react-icons/fi';
import { fetchApi } from '../../utils/api';
import { useAuth } from '../../context/AuthContext';
import './SignUp.css';

function SignUp() {
  const { login } = useAuth();
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errors, setErrors] = useState({});
  const [globalError, setGlobalError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const passwordRules = [
    { label: 'At least 8 characters', test: (p) => p.length >= 8 },
    { label: 'At least one number', test: (p) => /\d/.test(p) },
  ];

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
    if (globalError) setGlobalError('');
  };

  const validate = () => {
    const newErrors = {};

    if (!formData.fullName.trim()) {
      newErrors.fullName = 'Full name is required';
    } else if (formData.fullName.trim().length < 2) {
      newErrors.fullName = 'Name must be at least 2 characters';
    }

    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email';
    }

    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else {
      const failedRules = passwordRules.filter(r => !r.test(formData.password));
      if (failedRules.length > 0) {
        newErrors.password = 'Password does not meet requirements';
      }
    }

    if (!formData.confirmPassword) {
      newErrors.confirmPassword = 'Please confirm your password';
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setIsLoading(true);
    setGlobalError('');
    
    try {
      const res = await fetchApi('/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          fullName: formData.fullName,
          email: formData.email,
          password: formData.password,
        }),
      });
      
      console.log('Registration successful:', res);
      login(res.user);
      window.location.href = '/dashboard'; 
    } catch (err) {
      setGlobalError(err.message || 'Failed to create account');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="auth-page" id="signup-page">
      <div className="auth-bg">
        <div className="auth-orb auth-orb-1"></div>
        <div className="auth-orb auth-orb-2"></div>
      </div>

      <div className="auth-container animate-fade-in-up">
        <div className="auth-card glass-card">
          <div className="auth-header">
            <h1 className="auth-title">Create your account</h1>
            <p className="auth-subtitle">Start sharing files securely with PeerDrop</p>
          </div>

          <form onSubmit={handleSubmit} className="auth-form" noValidate>
            {globalError && (
              <div className="form-group">
                <div className="error-text" style={{ textAlign: 'center', padding: '0.5rem', background: 'rgba(248, 113, 113, 0.1)', borderRadius: '8px' }}>
                  {globalError}
                </div>
              </div>
            )}

            {/* Full Name */}
            <div className="form-group">
              <label htmlFor="signup-name" className="form-label">Full Name</label>
              <div className={`input-wrapper ${errors.fullName ? 'input-error' : ''}`}>
                <FiUser size={18} className="input-icon" />
                <input
                  type="text"
                  id="signup-name"
                  name="fullName"
                  className="form-control"
                  placeholder="John Doe"
                  value={formData.fullName}
                  onChange={handleChange}
                  autoComplete="name"
                />
              </div>
              {errors.fullName && <span className="error-text">{errors.fullName}</span>}
            </div>

            {/* Email */}
            <div className="form-group">
              <label htmlFor="signup-email" className="form-label">Email Address</label>
              <div className={`input-wrapper ${errors.email ? 'input-error' : ''}`}>
                <FiMail size={18} className="input-icon" />
                <input
                  type="email"
                  id="signup-email"
                  name="email"
                  className="form-control"
                  placeholder="you@example.com"
                  value={formData.email}
                  onChange={handleChange}
                  autoComplete="email"
                />
              </div>
              {errors.email && <span className="error-text">{errors.email}</span>}
            </div>

            {/* Password */}
            <div className="form-group">
              <label htmlFor="signup-password" className="form-label">Password</label>
              <div className={`input-wrapper ${errors.password ? 'input-error' : ''}`}>
                <FiLock size={18} className="input-icon" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="signup-password"
                  name="password"
                  className="form-control"
                  placeholder="Create a password"
                  value={formData.password}
                  onChange={handleChange}
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  className="input-toggle"
                  onClick={() => setShowPassword(prev => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  tabIndex={-1}
                >
                  {showPassword ? <FiEyeOff size={18} /> : <FiEye size={18} />}
                </button>
              </div>
              {errors.password && <span className="error-text">{errors.password}</span>}

              {/* Password Requirements */}
              <div className="password-rules">
                {passwordRules.map((rule, i) => {
                  const passed = formData.password && rule.test(formData.password);
                  return (
                    <div key={i} className={`password-rule ${passed ? 'passed' : ''}`}>
                      {passed ? <FiCheck size={14} /> : <FiX size={14} />}
                      <span>{rule.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Confirm Password */}
            <div className="form-group">
              <label htmlFor="signup-confirm" className="form-label">Confirm Password</label>
              <div className={`input-wrapper ${errors.confirmPassword ? 'input-error' : ''}`}>
                <FiLock size={18} className="input-icon" />
                <input
                  type={showConfirm ? 'text' : 'password'}
                  id="signup-confirm"
                  name="confirmPassword"
                  className="form-control"
                  placeholder="Confirm your password"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  className="input-toggle"
                  onClick={() => setShowConfirm(prev => !prev)}
                  aria-label={showConfirm ? 'Hide password' : 'Show password'}
                  tabIndex={-1}
                >
                  {showConfirm ? <FiEyeOff size={18} /> : <FiEye size={18} />}
                </button>
              </div>
              {errors.confirmPassword && <span className="error-text">{errors.confirmPassword}</span>}
            </div>

            {/* Submit */}
            <button
              type="submit"
              className="btn btn-accent btn-lg w-100 auth-submit"
              disabled={isLoading}
              id="signup-submit"
            >
              {isLoading ? (
                <span className="spinner"></span>
              ) : (
                <>
                  Create Account
                  <FiArrowRight size={18} />
                </>
              )}
            </button>
          </form>

          <div className="auth-footer">
            <p>
              Already have an account?{' '}
              <Link to="/login" className="auth-footer-link">Sign in</Link>
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}

export default SignUp;
