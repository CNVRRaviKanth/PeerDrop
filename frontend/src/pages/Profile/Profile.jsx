import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import { fetchApi } from '../../utils/api';
import { FiUser, FiMail, FiCalendar, FiActivity, FiShield, FiArrowUpRight, FiArrowDownLeft, FiHardDrive, FiLock, FiTrash2, FiAlertTriangle, FiX } from 'react-icons/fi';
import './Profile.css';

function Profile() {
  const { user, logout } = useAuth();
  const [stats, setStats] = useState({
    totalCount: 0,
    sentCount: 0,
    receivedCount: 0,
    totalVolume: 0 // in bytes
  });
  const [isLoading, setIsLoading] = useState(true);
  
  // Settings State
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [passwords, setPasswords] = useState({ current: '', new: '', confirm: '' });
  const [status, setStatus] = useState({ type: '', message: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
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
      { threshold: 0.1 }
    );

    const elements = document.querySelectorAll('.reveal');
    elements.forEach(el => observerRef.current.observe(el));

    return () => {
      if (observerRef.current) observerRef.current.disconnect();
    };
  }, []);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await fetchApi('/transfers');
        if (res.success) {
          const transfers = res.transfers;
          const sent = transfers.filter(t => t.direction === 'sent').length;
          const received = transfers.filter(t => t.direction === 'received').length;
          const volume = transfers.reduce((acc, t) => acc + (t.fileSize || 0), 0);

          setStats({
            totalCount: transfers.length,
            sentCount: sent,
            receivedCount: received,
            totalVolume: volume
          });
        }
      } catch (err) {
        console.error('Failed to fetch stats:', err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchStats();
  }, []);

  const handlePasswordUpdate = async (e) => {
    e.preventDefault();
    if (passwords.new !== passwords.confirm) {
      return setStatus({ type: 'error', message: 'Passwords do not match' });
    }
    
    setIsSubmitting(true);
    setStatus({ type: '', message: '' });
    
    try {
      const res = await fetchApi('/auth/password', {
        method: 'PUT',
        body: JSON.stringify({
          currentPassword: passwords.current,
          newPassword: passwords.new
        })
      });
      
      if (res.success) {
        setStatus({ type: 'success', message: 'Password updated successfully!' });
        setPasswords({ current: '', new: '', confirm: '' });
        setTimeout(() => setShowPasswordForm(false), 2000);
      } else {
        setStatus({ type: 'error', message: res.message || 'Update failed' });
      }
    } catch (err) {
      setStatus({ type: 'error', message: 'Network error. Please try again.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteAccount = async () => {
    setIsSubmitting(true);
    try {
      const res = await fetchApi('/auth/account', { method: 'DELETE' });
      if (res.success) {
        logout(); // Clear context
        window.location.href = '/'; // Redirect to home
      } else {
        setStatus({ type: 'error', message: res.message || 'Deletion failed' });
        setIsSubmitting(false);
      }
    } catch (err) {
      setStatus({ type: 'error', message: 'Network error.' });
      setIsSubmitting(false);
    }
  };

  const formatBytes = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="profile-container">
      <div className="profile-header reveal">
        <div className="profile-avatar-large">
          {user?.fullName?.charAt(0) || 'U'}
        </div>
        <h1>{user?.fullName}</h1>
        <p className="profile-badge">
          <FiShield style={{ marginRight: '6px' }} /> Verified PeerDrop User
        </p>
      </div>

      <div className="profile-grid">
        {/* Info Card */}
        <div className="profile-card info-card reveal">
          <h3>Account Information</h3>
          <div className="info-item">
            <FiUser className="info-icon" />
            <div className="info-content">
              <label>Full Name</label>
              <span>{user?.fullName}</span>
            </div>
          </div>
          <div className="info-item">
            <FiMail className="info-icon" />
            <div className="info-content">
              <label>Email Address</label>
              <span>{user?.email}</span>
            </div>
          </div>
          <div className="info-item">
            <FiCalendar className="info-icon" />
            <div className="info-content">
              <label>Member Since</label>
              <span>{user?.createdAt ? new Date(user.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) : 'Recent'}</span>
            </div>
          </div>
        </div>

        {/* Stats Card */}
        <div className="profile-card stats-card reveal">
          <h3>Transfer Statistics</h3>
          <div className="stats-overview">
            <div className="stat-box">
              <FiActivity className="stat-icon" />
              <div className="stat-value">{stats.totalCount}</div>
              <div className="stat-label">Total Transfers</div>
            </div>
            <div className="stat-box">
              <FiHardDrive className="stat-icon" />
              <div className="stat-value">{formatBytes(stats.totalVolume)}</div>
              <div className="stat-label">Total Volume</div>
            </div>
          </div>

          <div className="stats-breakdown">
            <div className="breakdown-item">
              <div className="breakdown-header">
                <span><FiArrowUpRight style={{ color: 'var(--primary-color)' }} /> Sent</span>
                <span>{stats.sentCount}</span>
              </div>
              <div className="breakdown-bar">
                <div 
                  className="breakdown-fill sent" 
                  style={{ width: `${stats.totalCount > 0 ? (stats.sentCount / stats.totalCount) * 100 : 0}%` }}
                ></div>
              </div>
            </div>
            <div className="breakdown-item">
              <div className="breakdown-header">
                <span><FiArrowDownLeft style={{ color: '#10B981' }} /> Received</span>
                <span>{stats.receivedCount}</span>
              </div>
              <div className="breakdown-bar">
                <div 
                  className="breakdown-fill received" 
                  style={{ width: `${stats.totalCount > 0 ? (stats.receivedCount / stats.totalCount) * 100 : 0}%` }}
                ></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="profile-actions reveal">
        {!showPasswordForm && (
          <button className="btn btn-outline-accent" onClick={() => setShowPasswordForm(true)}>
            <FiLock style={{ marginRight: '8px' }} /> Change Password
          </button>
        )}
        {!showDeleteConfirm && (
          <button className="btn btn-outline-danger" onClick={() => setShowDeleteConfirm(true)}>
            <FiTrash2 style={{ marginRight: '8px' }} /> Delete Account
          </button>
        )}
      </div>

      {/* Forms Section */}
      <div className="profile-settings-area">
        {showPasswordForm && (
          <div className="settings-form-card">
            <div className="form-header">
              <h3>Change Password</h3>
              <button className="close-btn" onClick={() => setShowPasswordForm(false)}><FiX /></button>
            </div>
            <form onSubmit={handlePasswordUpdate}>
              <div className="form-group">
                <label>Current Password</label>
                <input 
                  type="password" 
                  className="form-input" 
                  value={passwords.current}
                  onChange={(e) => setPasswords({...passwords, current: e.target.value})}
                  required 
                />
              </div>
              <div className="form-group">
                <label>New Password</label>
                <input 
                  type="password" 
                  className="form-input" 
                  value={passwords.new}
                  onChange={(e) => setPasswords({...passwords, new: e.target.value})}
                  required 
                />
              </div>
              <div className="form-group">
                <label>Confirm New Password</label>
                <input 
                  type="password" 
                  className="form-input" 
                  value={passwords.confirm}
                  onChange={(e) => setPasswords({...passwords, confirm: e.target.value})}
                  required 
                />
              </div>
              {status.message && (
                <div className={`form-status ${status.type}`}>
                  {status.message}
                </div>
              )}
              <button type="submit" className="btn btn-primary w-100" disabled={isSubmitting}>
                {isSubmitting ? 'Updating...' : 'Update Password'}
              </button>
            </form>
          </div>
        )}

        {showDeleteConfirm && (
          <div className="settings-form-card danger-card">
            <div className="form-header">
              <h3>Delete Account</h3>
              <button className="close-btn" onClick={() => setShowDeleteConfirm(false)}><FiX /></button>
            </div>
            <div className="danger-content">
              <FiAlertTriangle className="danger-icon" />
              <h4>Are you absolutely sure?</h4>
              <p>This action is irreversible. All your transfer history and account data will be permanently deleted.</p>
              <button 
                className="btn btn-danger w-100" 
                onClick={handleDeleteAccount}
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Deleting...' : 'Yes, Delete My Account'}
              </button>
              <button className="btn btn-ghost w-100" onClick={() => setShowDeleteConfirm(false)}>
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default Profile;
