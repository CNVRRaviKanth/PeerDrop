const { WebSocketServer, WebSocket } = require('ws');
const { v4: uuidv4 } = require('uuid');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { getPublicKey } = require('../config/keys');

// In-memory state for rooms
// Structure:
// rooms[roomId] = {
//   sender: ws,
//   receiver: ws | null,
//   createdAt: timestamp
// }
const rooms = new Map();

const parseCookies = (cookieHeader = '') => {
  const cookies = {};
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      try {
        cookies[key] = decodeURIComponent(val);
      } catch {
        cookies[key] = val;
      }
    }
  }
  return cookies;
};

const generateUniqueRoomCode = () => {
  let code;
  do {
    code = crypto.randomBytes(3).toString('hex').toUpperCase().slice(0, 5);
  } while (rooms.has(code));
  return code;
};

const initSignalingServer = (server) => {
  const wss = new WebSocketServer({ server });

  wss.on('connection', (ws, req) => {
    // Authenticate WebSocket connection via accessToken cookie
    const cookies = parseCookies(req.headers.cookie);
    const token = cookies.accessToken;
    if (!token) {
      ws.close(4001, 'Authentication required');
      return;
    }

    try {
      const decoded = jwt.verify(token, getPublicKey(), { algorithms: ['RS256'] });
      ws.userId = decoded.userId;
    } catch {
      ws.close(4001, 'Invalid or expired token');
      return;
    }

    // Give each connection a unique ID for debugging
    ws.id = uuidv4();
    console.log(`[Signaling] New client connected: ${ws.id}`);

    ws.on('message', (message) => {
      try {
        const data = JSON.parse(message);
        handleSignalingMessage(ws, data, wss);
      } catch (err) {
        console.error('[Signaling] Failed to parse message', err);
      }
    });

    ws.on('close', () => {
      console.log(`[Signaling] Client disconnected: ${ws.id}`);
      handleDisconnect(ws);
    });
  });

  console.log('[Signaling] WebSocket server initialized');
};

const handleSignalingMessage = (ws, data, wss) => {
  switch (data.type) {
    case 'create_room': {
      // Leave any existing room before creating a new one
      if (ws.currentRoom) {
        handleDisconnect(ws);
        ws.currentRoom = null;
      }

      let roomCode = data.roomCode;
      if (roomCode) {
        if (rooms.has(roomCode)) {
          ws.send(JSON.stringify({ type: 'error', message: 'Room code already in use' }));
          return;
        }
      } else {
        roomCode = generateUniqueRoomCode();
      }

      rooms.set(roomCode, {
        sender: ws,
        receiver: null,
        createdAt: Date.now()
      });
      ws.currentRoom = roomCode;
      ws.send(JSON.stringify({ type: 'room_created', roomCode }));
      console.log(`[Signaling] Room ${roomCode} created by ${ws.id}`);
      break;
    }

    case 'join_room':
      // Phase 3 Scaffolding: Join an existing room
      const { roomCode: codeToJoin } = data;
      const room = rooms.get(codeToJoin);

      if (!room) {
        ws.send(JSON.stringify({ type: 'error', message: 'Room not found' }));
        return;
      }

      if (room.receiver) {
        ws.send(JSON.stringify({ type: 'error', message: 'Room is full' }));
        return;
      }

      room.receiver = ws;
      ws.currentRoom = codeToJoin;
      
      // Notify both parties that connection is ready for WebRTC handshake
      ws.send(JSON.stringify({ type: 'room_joined', roomCode: codeToJoin }));
      room.sender.send(JSON.stringify({ type: 'peer_connected' }));
      console.log(`[Signaling] Client ${ws.id} joined room ${codeToJoin}`);
      break;

    // WebRTC Signaling Events (Phase 4)
    case 'offer':
    case 'answer':
    case 'ice_candidate':
      // Relay the message to the other peer in the room
      const currentRoom = rooms.get(ws.currentRoom);
      if (currentRoom) {
        const targetWs = (ws === currentRoom.sender) ? currentRoom.receiver : currentRoom.sender;
        if (targetWs && targetWs.readyState === WebSocket.OPEN) {
          targetWs.send(JSON.stringify(data));
        }
      }
      break;

    case 'leave_room':
      handleDisconnect(ws);
      ws.currentRoom = null;
      break;

    default:
      console.warn(`[Signaling] Unknown message type: ${data.type}`);
  }
};

const handleDisconnect = (ws) => {
  if (ws.currentRoom) {
    const room = rooms.get(ws.currentRoom);
    if (room) {
      // Notify the other peer
      const targetWs = (ws === room.sender) ? room.receiver : room.sender;
      if (targetWs && targetWs.readyState === WebSocket.OPEN) {
        targetWs.send(JSON.stringify({ type: 'peer_disconnected' }));
      }
      
      // Clean up the room
      rooms.delete(ws.currentRoom);
      console.log(`[Signaling] Room ${ws.currentRoom} closed due to disconnect`);
    }
  }
};

module.exports = {
  initSignalingServer
};
