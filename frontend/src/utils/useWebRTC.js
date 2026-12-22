import { useState, useEffect, useRef, useCallback } from 'react';
import { CHUNK_SIZE, calculateSHA256, downloadBlob } from './fileProcessor';
import { fetchApi } from './api';

const WS_URL =
  import.meta.env.VITE_WS_URL ||
  (import.meta.env.PROD ? `wss://${window.location.host}` : 'ws://localhost:5001');

const ICE_SERVERS = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    ...(import.meta.env.VITE_TURN_URL
      ? [{
          urls: import.meta.env.VITE_TURN_URL,
          username: import.meta.env.VITE_TURN_USERNAME,
          credential: import.meta.env.VITE_TURN_CREDENTIAL
        }]
      : [])
  ]
};

export const useWebRTC = () => {
  const [roomCode, setRoomCode] = useState('');
  const [connectionState, setConnectionState] = useState('idle'); // idle, creating, waiting, joining, connected
  const [transferState, setTransferState] = useState('idle'); // idle, transferring, completed, failed
  const [progress, setProgress] = useState(0); // 0 to 100
  const [speed, setSpeed] = useState(0); // MB/s
  const [metadata, setMetadata] = useState(null); // { name, size, hash }
  const [error, setError] = useState('');
  const [receivedFileUrl, setReceivedFileUrl] = useState(null);
  const receivedFileUrlRef = useRef(null);

  const updateReceivedFileUrl = useCallback((url) => {
    if (receivedFileUrlRef.current) {
      URL.revokeObjectURL(receivedFileUrlRef.current);
    }
    receivedFileUrlRef.current = url;
    setReceivedFileUrl(url);
  }, []);
  const [isSender, setIsSender] = useState(false);
  const isSenderRef = useRef(false);
  
  const updateIsSender = (val) => {
    setIsSender(val);
    isSenderRef.current = val;
  };

  const [transferDirection, setTransferDirection] = useState('idle'); // idle, sending, receiving
  
  const metadataRef = useRef(null);

  const connectionStateRef = useRef('idle');

  const updateConnectionState = useCallback((state) => {
    setConnectionState(state);
    connectionStateRef.current = state;
  }, []);

  const ws = useRef(null);
  const peerConnection = useRef(null);
  const dataChannel = useRef(null);
  
  // Receiver state
  const receivedBuffers = useRef([]);
  const receivedSize = useRef(0);
  
  // Metrics
  const lastTime = useRef(Date.now());
  const bytesSinceLastTime = useRef(0);

  // Queued ICE candidates if remote description isn't set yet
  const pendingIceCandidates = useRef([]);

  const sendSignalingMessage = useCallback((message) => {
    if (ws.current && ws.current.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify(message));
    } else {
      console.warn('[Signaling] WebSocket not open, state:', ws.current?.readyState);
      if (ws.current && ws.current.readyState === WebSocket.CONNECTING) {
        setTimeout(() => sendSignalingMessage(message), 500);
      } else {
        setError('Connection lost. Please refresh.');
      }
    }
  }, []);

  // Use a ref for the signaling handler to avoid closure stale state
  const handleMessageRef = useRef(null);

  // Initialize WebSocket connection
  useEffect(() => {
    let isUnmounted = false;
    console.log('[WebRTC] Initializing WebSocket...');
    const socket = new WebSocket(WS_URL);
    ws.current = socket;

    socket.onopen = () => {
      if (isUnmounted) {
        socket.close();
        return;
      }
      console.log('[Signaling] Connected');
      setError('');
    };
    
    socket.onmessage = async (event) => {
      if (isUnmounted) return;
      try {
        const message = JSON.parse(event.data);
        if (handleMessageRef.current) {
          handleMessageRef.current(message);
        }
      } catch (err) {
        console.error('[Signaling] Message parse error', err);
      }
    };

    socket.onerror = (err) => {
      if (isUnmounted) return;
      console.error('[Signaling] WebSocket error', err);
      setError('Signaling server unreachable');
    };

    socket.onclose = (event) => {
      if (!isUnmounted) {
        console.log('[Signaling] Disconnected', event.code);
        if (event.code === 4001) {
          setError('Authentication required. Please log in again.');
        }
      }
    };
    
    return () => {
      isUnmounted = true;
      if (socket.readyState === WebSocket.OPEN) {
        socket.close();
      }
      if (receivedFileUrlRef.current) {
        URL.revokeObjectURL(receivedFileUrlRef.current);
        receivedFileUrlRef.current = null;
      }
      cleanupWebRTC();
    };
  }, []);

  const cleanupWebRTC = () => {
    if (dataChannel.current) {
      dataChannel.current.close();
      dataChannel.current = null;
    }
    if (peerConnection.current) {
      peerConnection.current.close();
      peerConnection.current = null;
    }
    receivedBuffers.current = [];
    receivedSize.current = 0;
    pendingIceCandidates.current = [];
    updateIsSender(false); // Reset sender state to allow new room creation/joining
  };

  const flushPendingIceCandidates = async () => {
    if (peerConnection.current && peerConnection.current.remoteDescription) {
      console.log(`[WebRTC] Flushing ${pendingIceCandidates.current.length} pending ICE candidates`);
      while (pendingIceCandidates.current.length > 0) {
        const candidate = pendingIceCandidates.current.shift();
        try {
          await peerConnection.current.addIceCandidate(new RTCIceCandidate(candidate));
        } catch (e) {
          console.error('[WebRTC] Error adding pending ICE candidate', e);
        }
      }
    }
  };

  const setupPeerConnection = useCallback(() => {
    peerConnection.current = new RTCPeerConnection(ICE_SERVERS);

    peerConnection.current.onicecandidate = (event) => {
      if (event.candidate) {
        sendSignalingMessage({
          type: 'ice_candidate',
          candidate: event.candidate
        });
      }
    };

    peerConnection.current.onconnectionstatechange = () => {
      const state = peerConnection.current?.connectionState;
      console.log('[WebRTC] Connection state changed:', state);
      
      if (state === 'failed' || state === 'disconnected') {
        setError('Connection lost');
        updateConnectionState('idle');
      }
    };

    // Receiver: Listen for data channel
    peerConnection.current.ondatachannel = (event) => {
      const channel = event.channel;
      dataChannel.current = channel;
      setupDataChannelEvents(channel);
    };
  }, []);

  const setupDataChannelEvents = (channel) => {
    channel.binaryType = 'arraybuffer';
    channel.bufferedAmountLowThreshold = 256 * 1024;

    channel.onopen = () => {
      console.log('Data channel open');
      updateConnectionState('connected');
    };

    channel.onmessage = async (event) => {
      if (typeof event.data === 'string') {
        const msg = JSON.parse(event.data);
        if (msg.type === 'metadata') {
          setMetadata(msg.data);
          metadataRef.current = msg.data;
          setTransferState('transferring');
          setTransferDirection('receiving');
          setProgress(0);
          setSpeed(0);
          updateReceivedFileUrl(null);
          receivedBuffers.current = [];
          receivedSize.current = 0;
          lastTime.current = Date.now();
          bytesSinceLastTime.current = 0;
        } else if (msg.type === 'complete') {
          await handleTransferComplete();
        }
      } else if (event.data instanceof ArrayBuffer) {
        // Receiving chunk
        receivedBuffers.current.push(event.data);
        receivedSize.current += event.data.byteLength;
        bytesSinceLastTime.current += event.data.byteLength;

        // Calculate progress
        if (metadataRef.current) {
          setProgress(Math.min((receivedSize.current / metadataRef.current.size) * 100, 99.9));
        }

        // Calculate speed every second
        const now = Date.now();
        if (now - lastTime.current > 1000) {
          const mbs = (bytesSinceLastTime.current / 1024 / 1024) / ((now - lastTime.current) / 1000);
          setSpeed(mbs.toFixed(2));
          lastTime.current = now;
          bytesSinceLastTime.current = 0;
        }
      }
    };
  };

  const handleSignalingMessage = async (message) => {
    console.log('[WebRTC] Handling message:', message.type);
    try {
      switch (message.type) {
        case 'room_created':
          setRoomCode(message.roomCode);
          updateConnectionState('waiting');
          break;

        case 'error':
          setError(message.message);
          updateConnectionState('idle');
          break;

        case 'room_joined':
          setRoomCode(message.roomCode);
          updateConnectionState('joining');
          break;

        case 'peer_connected':
          // Sender initiates connection
          if (isSenderRef.current && (connectionStateRef.current === 'waiting' || connectionStateRef.current === 'creating' || connectionStateRef.current === 'connected')) {
            console.log('[WebRTC] Peer connected, initiating handshake...');
            
            // Clean up any existing connection first
            if (peerConnection.current) {
              console.log('[WebRTC] Closing existing peer connection before retry');
              peerConnection.current.close();
            }

            setupPeerConnection();
            
            // Create Data Channel
            dataChannel.current = peerConnection.current.createDataChannel('fileTransfer');
            setupDataChannelEvents(dataChannel.current);

            // Create Offer
            const offer = await peerConnection.current.createOffer();
            await peerConnection.current.setLocalDescription(offer);
            sendSignalingMessage({ type: 'offer', offer });
          }
          break;

        case 'offer':
          // Receiver handles offer
          console.log('[WebRTC] Received offer, setting up...');
          if (peerConnection.current) peerConnection.current.close();
          
          setupPeerConnection();
          await peerConnection.current.setRemoteDescription(new RTCSessionDescription(message.offer));
          await flushPendingIceCandidates();
          const answer = await peerConnection.current.createAnswer();
          await peerConnection.current.setLocalDescription(answer);
          sendSignalingMessage({ type: 'answer', answer });
          break;

        case 'answer':
          // Sender handles answer
          if (peerConnection.current) {
            console.log('[WebRTC] Received answer, establishing connection...');
            await peerConnection.current.setRemoteDescription(new RTCSessionDescription(message.answer));
            await flushPendingIceCandidates();
          }
          break;

        case 'ice_candidate':
          if (peerConnection.current && peerConnection.current.remoteDescription) {
            try {
              await peerConnection.current.addIceCandidate(new RTCIceCandidate(message.candidate));
            } catch (e) {
              console.error('[WebRTC] Error adding ICE candidate', e);
            }
          } else {
            console.log('[WebRTC] Queuing ICE candidate');
            pendingIceCandidates.current.push(message.candidate);
          }
          break;
          
        case 'peer_disconnected':
          console.log('[WebRTC] Peer disconnected notification');
          setError('Peer disconnected');
          updateConnectionState('idle');
          cleanupWebRTC();
          break;

        default:
          break;
      }
    } catch (err) {
      console.error('[WebRTC] Signaling error:', message.type, err);
      setError(`Connection error: ${err.message}`);
      updateConnectionState('idle');
    }
  };

  // Keep handleMessageRef in sync
  useEffect(() => {
    handleMessageRef.current = handleSignalingMessage;
  }, [handleSignalingMessage]);

  const createRoom = () => {
    setError('');
    updateIsSender(true);
    setTransferState('idle'); // Reset transfer state for new room
    updateConnectionState('creating');
    sendSignalingMessage({ type: 'create_room' });
  };

  const joinRoom = (code) => {
    setError('');
    updateIsSender(false);
    setTransferState('idle'); // Reset transfer state for new room
    updateConnectionState('joining');
    sendSignalingMessage({ type: 'join_room', roomCode: code });
  };

  const sendFile = async (file) => {
    if (!dataChannel.current || dataChannel.current.readyState !== 'open') {
      setError('Connection not ready');
      return;
    }

    setTransferState('transferring');
    setTransferDirection('sending');
    setProgress(0);
    
    // Hash file first
    const fileHash = await calculateSHA256(file);
    const meta = { name: file.name, size: file.size, hash: fileHash };
    setMetadata(meta);
    metadataRef.current = meta;

    // Send metadata
    dataChannel.current.send(JSON.stringify({ type: 'metadata', data: meta }));

    const reader = new FileReader();
    let offset = 0;
    lastTime.current = Date.now();
    bytesSinceLastTime.current = 0;

    const readSlice = (o) => {
      if (o < file.size) {
        const slice = file.slice(offset, o + CHUNK_SIZE);
        offset += CHUNK_SIZE;
        reader.readAsArrayBuffer(slice);
      } else {
        // Done reading all chunks
        finishSend();
      }
    };

    const finishSend = () => {
      if (!dataChannel.current || dataChannel.current.readyState !== 'open') {
        return;
      }
      // Wait for buffer to clear before sending complete message
      if (dataChannel.current.bufferedAmount > 0) {
        setTimeout(finishSend, 100);
        return;
      }

      setTimeout(async () => {
        if (!dataChannel.current || dataChannel.current.readyState !== 'open') {
          return;
        }
        dataChannel.current.send(JSON.stringify({ type: 'complete' }));
        setProgress(100);
        
        // Log to backend BEFORE setting state to completed
        try {
          await fetchApi('/transfers', {
            method: 'POST',
            body: JSON.stringify({
              fileName: meta.name,
              fileSize: meta.size,
              fileHash: meta.hash,
              direction: 'sent'
            })
          });
        } catch(err) {
          console.error('Failed to log transfer', err);
        }

        setTransferState('completed');
      }, 500);
    };

    reader.onload = (e) => {
      const channel = dataChannel.current;
      if (!channel || channel.readyState !== 'open') {
        return;
      }
      const chunk = e.target.result;
      
      // Better backpressure handling
      if (channel.bufferedAmount > 1024 * 1024) {
        // Wait for buffer to drain
        const listener = () => {
          channel.removeEventListener('bufferedamountlow', listener);
          if (channel.readyState !== 'open') return;
          channel.send(chunk);
          updateSendProgress(chunk.byteLength, file.size);
          readSlice(offset);
        };
        channel.addEventListener('bufferedamountlow', listener);
      } else {
        channel.send(chunk);
        updateSendProgress(chunk.byteLength, file.size);
        readSlice(offset);
      }
    };

    const updateSendProgress = (chunkSize, totalSize) => {
      bytesSinceLastTime.current += chunkSize;
      const now = Date.now();
      if (now - lastTime.current > 1000) {
        const mbs = (bytesSinceLastTime.current / 1024 / 1024) / ((now - lastTime.current) / 1000);
        setSpeed(mbs.toFixed(2));
        lastTime.current = now;
        bytesSinceLastTime.current = 0;
      }
      setProgress(Math.min((offset / totalSize) * 100, 99.9));
    };

    // Start reading
    readSlice(0);
  };

  const handleTransferComplete = async () => {
    if (!metadataRef.current) {
      setTransferState('failed');
      setError('Missing file metadata');
      return;
    }
    setProgress(100);
    const blob = new Blob(receivedBuffers.current);
    
    // Verify hash
    const receivedHash = await calculateSHA256(blob);
    if (receivedHash === metadataRef.current.hash) {
      updateReceivedFileUrl(URL.createObjectURL(blob));

      // Log to backend for Receiver BEFORE setting state to completed
      try {
        await fetchApi('/transfers', {
          method: 'POST',
          body: JSON.stringify({
            fileName: metadataRef.current.name,
            fileSize: metadataRef.current.size,
            fileHash: metadataRef.current.hash,
            direction: 'received'
          })
        });
      } catch(err) {
        console.error('Failed to log receiver transfer', err);
      }

      setTransferState('completed');
    } else {
      setTransferState('failed');
      setError('File integrity check failed (SHA-256 mismatch)');
    }
  };


  const resetTransfer = () => {
    setTransferState('idle');
    setProgress(0);
    setSpeed(0);
    setMetadata(null);
    updateReceivedFileUrl(null);
    setTransferDirection('idle');
    receivedBuffers.current = [];
    receivedSize.current = 0;
  };

  const disconnect = () => {
    if (ws.current && ws.current.readyState === WebSocket.OPEN) {
      sendSignalingMessage({ type: 'leave_room' });
    }
    cleanupWebRTC();
    updateConnectionState('idle');
    setRoomCode('');
    setTransferState('idle');
    setMetadata(null);
    updateReceivedFileUrl(null);
    setError('');
  };

  return {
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
  };
};
