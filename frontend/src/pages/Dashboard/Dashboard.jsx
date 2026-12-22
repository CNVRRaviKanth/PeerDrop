import { useState, useRef, useEffect } from 'react';
import { FiSend, FiDownload, FiCopy, FiCheck, FiFile, FiAlertCircle, FiClock, FiArrowUpRight, FiArrowDownLeft } from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';
import { useWebRTC } from '../../utils/useWebRTC';
import { fetchApi } from '../../utils/api';
import './Dashboard.css';

function Dashboard() {
  const { user } = useAuth();
  const [joinCode, setJoinCode] = useState('');
  const [copied, setCopied] = useState(false);
  const [history, setHistory] = useState([]);
  const [isHistoryLoading, setIsHistoryLoading] = useState(true);
  const senderFileInputRef = useRef(null);
  const receiverFileInputRef = useRef(null);

  const {
    roomCode,
    connectionState,
    transferState,
    progress,
    speed,
    metadata,
    error,
    receivedFileUrl,
    isSender,
    transferDirection,
    createRoom,
    joinRoom,
    sendFile,
    resetTransfer,
    disconnect
  } = useWebRTC();

  const fetchHistory = async () => {
    try {
      const res = await fetchApi('/transfers');
      if (res.success) {
        setHistory(res.transfers);
      }
    } catch (err) {
      console.error('Failed to fetch history:', err);
    } finally {
      setIsHistoryLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  // Refetch history when a transfer completes
  useEffect(() => {
    if (transferState === 'completed') {
      fetchHistory();
    }
  }, [transferState]);

  // Protect against accidental refresh if connection is active
  useEffect(() => {
    const handleBeforeUnload = (e) => {
      if (connectionState !== 'idle' && connectionState !== 'creating') {
        const msg = 'Are you sure you want to leave? Your peer connection will be lost.';
        e.returnValue = msg;
        return msg;
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [connectionState]);

  const handleCreateRoom = () => {
    createRoom();
  };

  const handleJoinRoom = (e) => {
    e.preventDefault();
    if (!joinCode.trim()) return;
    joinRoom(joinCode.trim().toUpperCase());
  };

  const copyToClipboard = () => {
    if (roomCode) {
      navigator.clipboard.writeText(roomCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      sendFile(file);
      e.target.value = ''; // Reset to allow selecting same file again
    }
  };

  const renderProgressBar = () => (
    <div className="transfer-progress">
      <div className="progress-info">
        <span className="file-name"><FiFile style={{ marginRight: '8px' }}/> {metadata?.name || 'File Transfer'}</span>
        <span className="file-speed">{speed > 0 ? `${speed} MB/s` : '...'}</span>
      </div>
      <div className="progress-bar-container">
        <div className="progress-bar-fill" style={{ width: `${progress}%` }}></div>
      </div>
      <div className="progress-stats">
        <span>{progress.toFixed(1)}%</span>
        <span>{(metadata?.size / 1024 / 1024).toFixed(2)} MB</span>
      </div>
    </div>
  );

  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <h1>Welcome, {user?.fullName?.split(' ')[0] || 'User'} 👋</h1>
        <p>Ready to drop some files?</p>
      </div>

      {error && (
        <div className="global-error">
          <FiAlertCircle style={{ marginRight: '8px' }}/> {error}
        </div>
      )}

      <div className="dashboard-grid">
        {/* Sender Card */}
        <div className={`dashboard-card sender-card ${connectionState !== 'idle' && isSender ? 'active-card' : ''}`}>
          <div className="card-icon-wrapper">
            <FiSend className="card-icon" />
          </div>
          <h2>Send Files</h2>
          
          {connectionState === 'idle' && !isSender && (
            <>
              <p>Create a secure, peer-to-peer room to share files directly from your browser.</p>
              <button className="btn btn-primary create-btn" onClick={handleCreateRoom}>
                Create Room
              </button>
            </>
          )}

          {connectionState === 'waiting' && isSender && (
            <div className="room-code-display">
              <span className="code-label">Your Room Code</span>
              <div className="code-box" onClick={copyToClipboard}>
                <span className="code-text">{roomCode}</span>
                {copied ? <FiCheck className="copy-icon success" /> : <FiCopy className="copy-icon" />}
              </div>
              <p className="code-hint">Waiting for receiver to join...</p>
              <div className="pulse-indicator"></div>
            </div>
          )}

          {connectionState === 'connected' && transferState === 'idle' && isSender && (
            <div className="file-selection-area">
              <p className="success-text"><FiCheck/> Receiver connected!</p>
              <p>Select a file to start the transfer.</p>
              <input 
                type="file" 
                ref={senderFileInputRef} 
                style={{ display: 'none' }} 
                onChange={handleFileSelect}
              />
              <button className="btn btn-primary select-file-btn" onClick={() => senderFileInputRef.current.click()}>
                Select File
              </button>
            </div>
          )}

          {(transferState === 'transferring' || transferState === 'completed') && isSender && (
             <div className="transfer-area">
                {transferState === 'completed' ? (
                  <>
                    <p className="success-text"><FiCheck/> Transfer Complete!</p>
                    {transferDirection === 'receiving' && (
                      <>
                        <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>SHA-256 integrity verified.</p>
                        {receivedFileUrl && (
                          <a href={receivedFileUrl} download={metadata?.name || 'download'} className="btn btn-primary" style={{ display: 'block', textAlign: 'center', marginTop: '1rem', textDecoration: 'none' }}>
                            Save File
                          </a>
                        )}
                      </>
                    )}
                  </>
                ) : (
                  <p>{transferDirection === 'sending' ? 'Sending file...' : 'Receiving file...'}</p>
                )}
                {renderProgressBar()}
                {transferState === 'completed' && (
                  <button className="btn btn-primary select-file-btn" style={{ marginTop: '1.5rem' }} onClick={resetTransfer}>
                    {transferDirection === 'sending' ? 'Send Another File' : 'Done'}
                  </button>
                )}
                {connectionState !== 'idle' && (
                  <button className="btn btn-ghost" style={{ marginTop: '1rem', color: '#EF4444', fontSize: '0.875rem', width: '100%' }} onClick={disconnect}>
                    Disconnect & Close Room
                  </button>
                )}
             </div>
          )}
        </div>

        {/* Receiver Card */}
        <div className={`dashboard-card receiver-card ${connectionState !== 'idle' && !isSender ? 'active-card' : ''}`}>
          <div className="card-icon-wrapper">
            <FiDownload className="card-icon" />
          </div>
          <h2>Receive Files</h2>
          
          {connectionState === 'idle' && !isSender && (
            <>
              <p>Enter the 5-character room code provided by the sender to connect and download.</p>
              <form className="join-form" onSubmit={handleJoinRoom}>
                <input 
                  type="text" 
                  className="form-input code-input" 
                  placeholder="e.g., A7X9B" 
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  maxLength={5}
                />
                <button type="submit" className="btn btn-outline join-btn" disabled={!joinCode.trim()}>
                  Join Room
                </button>
              </form>
            </>
          )}

          {connectionState === 'joining' && !isSender && (
            <div className="joining-state">
               <p>Connecting to room <strong>{roomCode}</strong>...</p>
               <div className="pulse-indicator"></div>
            </div>
          )}

          {connectionState === 'connected' && !isSender && transferState === 'idle' && (
            <div className="file-selection-area">
              <p className="success-text"><FiCheck/> Connected to Sender!</p>
              <p>Wait to receive a file, or select one to send.</p>
              <input 
                type="file" 
                ref={receiverFileInputRef} 
                style={{ display: 'none' }} 
                onChange={handleFileSelect}
              />
              <button className="btn btn-primary select-file-btn" onClick={() => receiverFileInputRef.current.click()}>
                Select File
              </button>
            </div>
          )}

          {(transferState === 'transferring' || transferState === 'completed') && !isSender && (
             <div className="transfer-area">
                {transferState === 'completed' ? (
                  <>
                    <p className="success-text"><FiCheck/> Transfer Complete!</p>
                    {transferDirection === 'receiving' && (
                      <>
                        <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>SHA-256 integrity verified.</p>
                        {receivedFileUrl && (
                          <a href={receivedFileUrl} download={metadata?.name || 'download'} className="btn btn-primary" style={{ display: 'block', textAlign: 'center', marginTop: '1rem', textDecoration: 'none' }}>
                            Save File
                          </a>
                        )}
                      </>
                    )}
                  </>
                ) : (
                  <p>{transferDirection === 'sending' ? 'Sending file...' : 'Receiving file...'}</p>
                )}
                {renderProgressBar()}
                {transferState === 'completed' && (
                  <button className="btn btn-primary select-file-btn" style={{ marginTop: '1.5rem' }} onClick={resetTransfer}>
                    {transferDirection === 'sending' ? 'Send Another File' : 'Done'}
                  </button>
                )}
                {connectionState !== 'idle' && (
                  <button className="btn btn-ghost" style={{ marginTop: '1rem', color: '#EF4444', fontSize: '0.875rem', width: '100%' }} onClick={disconnect}>
                    Disconnect & Leave Room
                  </button>
                )}
             </div>
          )}
        </div>
      </div>

      {/* Transfer History Section */}
      <div className="history-section">
        <div className="history-header">
          <h2><FiClock style={{ marginRight: '8px' }}/> Recent Transfers</h2>
        </div>
        
        {isHistoryLoading ? (
          <div className="history-empty">Loading history...</div>
        ) : history.length === 0 ? (
          <div className="history-empty">
            <p>No transfers yet. Send a file to see it here!</p>
          </div>
        ) : (
          <div className="history-list">
            {history.map((transfer) => (
              <div key={transfer._id} className="history-item">
                <div className={`history-icon ${transfer.direction === 'received' ? 'received-icon' : 'sent-icon'}`}>
                  {transfer.direction === 'received' ? <FiArrowDownLeft /> : <FiArrowUpRight />}
                </div>
                <div className="history-details">
                  <span className="history-filename" title={transfer.fileName}>
                    {transfer.fileName}
                  </span>
                  <div className="history-meta">
                    <span className="history-size">{(transfer.fileSize / 1024 / 1024).toFixed(2)} MB</span>
                    <span className="history-date">
                      {new Date(transfer.createdAt).toLocaleDateString()} {new Date(transfer.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                    </span>
                  </div>
                </div>
                <div className="history-hash" title={`SHA-256: ${transfer.fileHash}`}>
                  <FiCheck className="hash-icon" /> Verified
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
}

export default Dashboard;
