import http from 'http';
import path from 'path';
import express from 'express';
import { WebSocketServer, WebSocket } from 'ws';
import {
  INITIAL_NARRATIVE_STATE,
  STORY_NODES,
  getAvailableChoices,
  transitionState,
  type NarrativeState,
  type PlayerRole,
} from './src/game/story.ts';

interface RoomState {
  code: string;
  phase: 'LOBBY' | 'PLAYING';
  state: NarrativeState;
  players: Partial<Record<PlayerRole, { ws: WebSocket; clientId: string; connected: boolean }>>;
  qteHits: number;
  qteDeadline: number | null;
  nodeDeadline: number | null;
  timerHandle: NodeJS.Timeout | null;
  updatedAt: number;
}

const rooms = new Map<string, RoomState>();

const CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generateRoomCode(): string {
  for (let attempt = 0; attempt < 40; attempt++) {
    let code = '';
    for (let i = 0; i < 4; i++) {
      code += CHARS[Math.floor(Math.random() * CHARS.length)];
    }
    if (!rooms.has(code)) return code;
  }
  return String(Date.now()).slice(-4);
}

function clearRoomTimer(room: RoomState) {
  if (room.timerHandle) {
    clearTimeout(room.timerHandle);
    room.timerHandle = null;
  }
  room.nodeDeadline = null;
  room.qteDeadline = null;
}

function scheduleNodeTimers(room: RoomState) {
  clearRoomTimer(room);
  if (room.phase !== 'PLAYING') return;
  const node = STORY_NODES[room.state.currentNodeId];
  if (!node) return;

  if (node.qte) {
    room.qteHits = 0;
    room.qteDeadline = Date.now() + node.qte.durationMs;
    room.timerHandle = setTimeout(() => {
      if (room.state.currentNodeId !== node.id) return;
      room.state = transitionState(room.state, node.qte!.failNode, {
        choiceLabel: 'QTE 超时失败',
        byRole: 'p1',
      });
      scheduleNodeTimers(room);
      broadcastRoom(room);
    }, node.qte.durationMs);
  } else if (node.timerSeconds && node.timeoutNode) {
    room.nodeDeadline = Date.now() + node.timerSeconds * 1000;
    room.timerHandle = setTimeout(() => {
      if (room.state.currentNodeId !== node.id) return;
      room.state = transitionState(room.state, node.timeoutNode!, {
        choiceLabel: '倒计时耗尽',
        byRole: node.activeRole,
      });
      scheduleNodeTimers(room);
      broadcastRoom(room);
    }, node.timerSeconds * 1000);
  }
}

function buildPayloadForRole(room: RoomState, role: PlayerRole) {
  const node = STORY_NODES[room.state.currentNodeId];
  const p1Connected = Boolean(room.players.p1?.connected);
  const p2Connected = Boolean(room.players.p2?.connected);
  const secretMasked = Boolean(node?.isP2Secret && role === 'p1');

  return {
    type: 'room:state',
    code: room.code,
    role,
    phase: room.phase,
    players: {
      p1: { connected: p1Connected },
      p2: { connected: p2Connected },
    },
    state: room.state,
    qteHits: room.qteHits,
    qteTarget: node?.qte?.target ?? 0,
    deadline: room.qteDeadline ?? room.nodeDeadline,
    secretMasked,
    serverNow: Date.now(),
  };
}

function sendJson(ws: WebSocket | undefined, data: unknown) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(data));
  }
}

function broadcastRoom(room: RoomState) {
  room.updatedAt = Date.now();
  if (room.players.p1) {
    sendJson(room.players.p1.ws, buildPayloadForRole(room, 'p1'));
  }
  if (room.players.p2) {
    sendJson(room.players.p2.ws, buildPayloadForRole(room, 'p2'));
  }
}

// Garbage-collect stale empty rooms every 10 minutes
setInterval(() => {
  const cutoff = Date.now() - 2 * 60 * 60 * 1000;
  for (const [code, room] of rooms.entries()) {
    const anyConnected = room.players.p1?.connected || room.players.p2?.connected;
    if (!anyConnected && room.updatedAt < cutoff) {
      clearRoomTimer(room);
      rooms.delete(code);
    }
  }
}, 10 * 60 * 1000);

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, rooms: rooms.size });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    let joinedRoom: RoomState | null = null;
    let joinedRole: PlayerRole | null = null;
    let joinedClientId = '';

    ws.on('message', (raw) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(raw)) as Record<string, unknown>;
      } catch {
        return;
      }

      const type = String(msg.type || '');
      const clientId = String(msg.clientId || '').slice(0, 64);

      if (type === 'room:create') {
        if (!clientId) return;
        const code = generateRoomCode();
        const room: RoomState = {
          code,
          phase: 'LOBBY',
          state: { ...INITIAL_NARRATIVE_STATE, flags: {}, clues: [], history: [] },
          players: {
            p1: { ws, clientId, connected: true },
          },
          qteHits: 0,
          qteDeadline: null,
          nodeDeadline: null,
          timerHandle: null,
          updatedAt: Date.now(),
        };
        rooms.set(code, room);
        joinedRoom = room;
        joinedRole = 'p1';
        joinedClientId = clientId;
        broadcastRoom(room);
        return;
      }

      if (type === 'room:join') {
        const code = String(msg.code || '').trim().toUpperCase();
        if (!code || !clientId) {
          sendJson(ws, { type: 'room:error', message: '请输入有效的 4 位房间号。' });
          return;
        }
        const room = rooms.get(code);
        if (!room) {
          sendJson(ws, { type: 'room:error', message: '未找到该房间，请确认房间号是否正确。' });
          return;
        }

        let role: PlayerRole | null = null;
        if (room.players.p1?.clientId === clientId) {
          role = 'p1';
        } else if (room.players.p2?.clientId === clientId) {
          role = 'p2';
        } else if (!room.players.p1?.connected) {
          role = 'p1';
        } else if (!room.players.p2?.connected) {
          role = 'p2';
        }

        if (!role) {
          sendJson(ws, { type: 'room:error', message: '该房间已满（最多 2 名玩家）。' });
          return;
        }

        room.players[role] = { ws, clientId, connected: true };
        joinedRoom = room;
        joinedRole = role;
        joinedClientId = clientId;
        broadcastRoom(room);
        return;
      }

      if (!joinedRoom || !joinedRole) return;

      if (type === 'room:start') {
        if (joinedRole !== 'p1') return;
        joinedRoom.phase = 'PLAYING';
        joinedRoom.state = { ...INITIAL_NARRATIVE_STATE, flags: {}, clues: [], history: [] };
        scheduleNodeTimers(joinedRoom);
        broadcastRoom(joinedRoom);
        return;
      }

      if (type === 'room:restart') {
        joinedRoom.phase = 'PLAYING';
        joinedRoom.state = { ...INITIAL_NARRATIVE_STATE, flags: {}, clues: [], history: [] };
        scheduleNodeTimers(joinedRoom);
        broadcastRoom(joinedRoom);
        return;
      }

      if (type === 'room:choice') {
        if (joinedRoom.phase !== 'PLAYING') return;
        const node = STORY_NODES[joinedRoom.state.currentNodeId];
        if (!node || node.qte || node.endingId) return;
        // Enforce authoritative role turn check
        if (node.activeRole !== joinedRole) {
          sendJson(ws, { type: 'room:error', message: '当前等待另一名玩家做出抉择。' });
          return;
        }
        const choiceId = String(msg.choiceId || '');
        const validChoice = getAvailableChoices(node, joinedRoom.state).find(
          (c) => c.id === choiceId,
        );
        if (!validChoice) return;
        joinedRoom.state = transitionState(joinedRoom.state, validChoice.next, {
          choiceLabel: validChoice.label,
          byRole: joinedRole,
          effect: validChoice.effect,
        });
        scheduleNodeTimers(joinedRoom);
        broadcastRoom(joinedRoom);
        return;
      }

      if (type === 'room:qte_hit') {
        if (joinedRoom.phase !== 'PLAYING') return;
        const node = STORY_NODES[joinedRoom.state.currentNodeId];
        if (!node?.qte) return;
        joinedRoom.qteHits += 1;
        if (joinedRoom.qteHits >= node.qte.target) {
          const successNode = node.qte.successNode;
          clearRoomTimer(joinedRoom);
          joinedRoom.state = transitionState(joinedRoom.state, successNode, {
            choiceLabel: 'QTE 成功',
            byRole: joinedRole,
          });
          scheduleNodeTimers(joinedRoom);
        }
        broadcastRoom(joinedRoom);
        return;
      }

      if (type === 'room:leave') {
        if (joinedRoom.players[joinedRole]?.clientId === joinedClientId) {
          joinedRoom.players[joinedRole]!.connected = false;
        }
        broadcastRoom(joinedRoom);
        joinedRoom = null;
        joinedRole = null;
      }
    });

    ws.on('close', () => {
      if (joinedRoom && joinedRole) {
        const slot = joinedRoom.players[joinedRole];
        if (slot && slot.ws === ws) {
          slot.connected = false;
          broadcastRoom(joinedRoom);
        }
      }
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT || 3000);
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Ghost Station 07 server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
