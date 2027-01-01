import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CluesModal } from './components/CluesModal';
import { FlowchartModal } from './components/FlowchartModal';
import { GameStage } from './components/GameStage';
import { OnlineLobbyModal } from './components/OnlineLobbyModal';
import { PrivacyCurtainModal } from './components/PrivacyCurtainModal';
import { RulebookModal } from './components/RulebookModal';
import { TitleView } from './components/TitleView';
import { TopBar } from './components/TopBar';
import { soundEngine } from './game/audio';
import { clearProgress, loadProgress, saveProgress, type SavedProgress } from './game/storage';
import {
  ENDINGS,
  INITIAL_NARRATIVE_STATE,
  STORY_NODES,
  getAvailableChoices,
  getCorruptedRuleCount,
  transitionState,
  type GameMode,
  type NarrativeState,
  type PlayerRole,
  type StoryChoice,
} from './game/story';

type Screen = 'TITLE' | 'PLAYING';

function getOrCreateClientId(): string {
  try {
    const key = 'ghost_station_client_id';
    const existing = window.sessionStorage.getItem(key);
    if (existing) return existing;
    const created = `c_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
    window.sessionStorage.setItem(key, created);
    return created;
  } catch {
    return `c_${Math.random().toString(36).slice(2, 10)}`;
  }
}

interface ServerRoomStatePayload {
  type: 'room:state';
  code: string;
  role: PlayerRole;
  phase: 'LOBBY' | 'PLAYING';
  players: { p1: { connected: boolean }; p2: { connected: boolean } };
  state: NarrativeState;
  qteHits: number;
  qteTarget: number;
  deadline: number | null;
  secretMasked: boolean;
  serverNow: number;
}

export default function App() {
  const [screen, setScreen] = useState<Screen>('TITLE');
  const [mode, setMode] = useState<GameMode>('1p');
  const [narrative, setNarrative] = useState<NarrativeState>(() => ({
    ...INITIAL_NARRATIVE_STATE,
    flags: {},
    clues: [],
    history: [],
  }));
  const [progress, setProgress] = useState<SavedProgress>(() => loadProgress());

  // UI modals & audio
  const [rulesOpen, setRulesOpen] = useState(false);
  const [cluesOpen, setCluesOpen] = useState(false);
  const [flowOpen, setFlowOpen] = useState(false);
  const [lobbyOpen, setLobbyOpen] = useState(false);
  const [privacyCurtainOpen, setPrivacyCurtainOpen] = useState(false);
  const [muted, setMuted] = useState(false);
  const [glitching, setGlitching] = useState(false);

  // Timers & QTE (local)
  const [localDeadline, setLocalDeadline] = useState<number | null>(null);
  const [timerRemainingSec, setTimerRemainingSec] = useState<number | null>(null);
  const [qteHits, setQteHits] = useState(0);

  // Typewriter
  const [typedLength, setTypedLength] = useState(0);

  // Online WebSocket state
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const shouldReconnectRef = useRef(false);
  const clientIdRef = useRef<string>('');
  const roomCodeRef = useRef<string | null>(null);

  const [wsConnected, setWsConnected] = useState(false);
  const [roomCode, setRoomCode] = useState<string | null>(null);
  const [myRole, setMyRole] = useState<PlayerRole | null>(null);
  const [p1Connected, setP1Connected] = useState(false);
  const [p2Connected, setP2Connected] = useState(false);
  const [onlineDeadline, setOnlineDeadline] = useState<number | null>(null);
  const [onlineServerOffsetMs, setOnlineServerOffsetMs] = useState(0);
  const [secretMasked, setSecretMasked] = useState(false);
  const [lobbyError, setLobbyError] = useState<string | null>(null);

  useEffect(() => {
    clientIdRef.current = getOrCreateClientId();
    return () => {
      shouldReconnectRef.current = false;
      if (reconnectTimerRef.current) window.clearTimeout(reconnectTimerRef.current);
      wsRef.current?.close();
      soundEngine.dispose();
    };
  }, []);

  const currentNode = STORY_NODES[narrative.currentNodeId] ?? STORY_NODES.ch1_wake;
  const availableChoices = useMemo(
    () => getAvailableChoices(currentNode, narrative),
    [currentNode, narrative],
  );
  const mutatedRuleCount = useMemo(
    () => getCorruptedRuleCount(narrative.contamination),
    [narrative.contamination],
  );
  const anyModalOpen = rulesOpen || cluesOpen || flowOpen || privacyCurtainOpen;

  const triggerGlitch = useCallback(() => {
    soundEngine.playGlitch();
    setGlitching(true);
    window.setTimeout(() => setGlitching(false), 450);
  }, []);

  // Persist visited nodes, endings, clues, and solo checkpoints
  const recordProgress = useCallback(
    (nextState: NarrativeState, saveCheckpoint: boolean) => {
      setProgress((prev) => {
        const node = STORY_NODES[nextState.currentNodeId];
        const visitedSet = new Set(prev.visitedNodes);
        visitedSet.add(nextState.currentNodeId);

        const endingSet = new Set(prev.unlockedEndings);
        if (node?.endingId) {
          endingSet.add(node.endingId);
        }

        const clueSet = new Set(prev.discoveredClues);
        for (const c of nextState.clues) clueSet.add(c);

        const nextCheckpoints = { ...prev.checkpoints };
        if (saveCheckpoint && node?.isCheckpoint) {
          nextCheckpoints[node.id] = {
            ...nextState,
            flags: { ...nextState.flags },
            clues: [...nextState.clues],
            history: [...nextState.history],
          };
        }

        const updated: SavedProgress = {
          visitedNodes: Array.from(visitedSet),
          unlockedEndings: Array.from(endingSet),
          discoveredClues: Array.from(clueSet),
          checkpoints: nextCheckpoints,
        };
        saveProgress(updated);
        return updated;
      });
    },
    [],
  );

  const scheduleLocalTimers = useCallback(
    (nextState: NarrativeState) => {
      const node = STORY_NODES[nextState.currentNodeId];
      if (!node || node.endingId) {
        setLocalDeadline(null);
        setQteHits(0);
        return;
      }
      if (node.qte) {
        setQteHits(0);
        setLocalDeadline(Date.now() + node.qte.durationMs);
      } else if (node.timerSeconds && node.timeoutNode) {
        setQteHits(0);
        setLocalDeadline(Date.now() + node.timerSeconds * 1000);
      } else {
        setQteHits(0);
        setLocalDeadline(null);
      }
    },
    [],
  );

  const applyLocalTransition = useCallback(
    (
      prev: NarrativeState,
      targetNodeId: string,
      choiceMeta?: { choiceLabel: string; byRole: PlayerRole; effect?: StoryChoice['effect'] },
      activeMode: GameMode = mode,
    ) => {
      const next = transitionState(prev, targetNodeId, choiceMeta);
      const nextNode = STORY_NODES[next.currentNodeId];
      setNarrative(next);
      recordProgress(next, activeMode === '1p');
      scheduleLocalTimers(next);
      if (nextNode?.glitchOnEnter) {
        triggerGlitch();
      }
      if (nextNode?.endingId) {
        const meta = ENDINGS[nextNode.endingId];
        soundEngine.playEnding(meta?.tier === 'true' || meta?.tier === 'good');
      }
      if (nextNode?.isP2Secret && activeMode === 'local2p') {
        setPrivacyCurtainOpen(true);
      }
    },
    [mode, recordProgress, scheduleLocalTimers, triggerGlitch],
  );

  // WebSocket connector for real-time online multiplayer
  const ensureSocket = useCallback(() => {
    if (
      wsRef.current &&
      (wsRef.current.readyState === WebSocket.OPEN ||
        wsRef.current.readyState === WebSocket.CONNECTING)
    ) {
      return wsRef.current;
    }

    shouldReconnectRef.current = true;
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${proto}//${window.location.host}/ws`);
    wsRef.current = ws;

    ws.onopen = () => {
      setWsConnected(true);
      setLobbyError(null);
      if (roomCodeRef.current) {
        ws.send(
          JSON.stringify({
            type: 'room:join',
            code: roomCodeRef.current,
            clientId: clientIdRef.current,
          }),
        );
      }
    };

    ws.onmessage = (event) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(event.data)) as Record<string, unknown>;
      } catch {
        return;
      }

      if (msg.type === 'room:error') {
        setLobbyError(String(msg.message || '连接出错，请重试。'));
        return;
      }

      if (msg.type === 'room:state') {
        const payload = msg as unknown as ServerRoomStatePayload;
        roomCodeRef.current = payload.code;
        setRoomCode(payload.code);
        setMyRole(payload.role);
        setP1Connected(payload.players.p1.connected);
        setP2Connected(payload.players.p2.connected);
        setQteHits(payload.qteHits);
        setOnlineDeadline(payload.deadline);
        setOnlineServerOffsetMs(payload.serverNow - Date.now());
        setSecretMasked(payload.secretMasked);
        setLobbyError(null);

        if (payload.phase === 'PLAYING') {
          setMode('online2p');
          setLobbyOpen(false);
          setScreen('PLAYING');
          setNarrative((prev) => {
            if (prev.currentNodeId !== payload.state.currentNodeId) {
              const incomingNode = STORY_NODES[payload.state.currentNodeId];
              if (incomingNode?.glitchOnEnter) triggerGlitch();
              if (incomingNode?.endingId) {
                const meta = ENDINGS[incomingNode.endingId];
                soundEngine.playEnding(meta?.tier === 'true' || meta?.tier === 'good');
              }
            }
            return payload.state;
          });
          recordProgress(payload.state, false);
        }
      }
    };

    ws.onclose = () => {
      setWsConnected(false);
      if (shouldReconnectRef.current) {
        reconnectTimerRef.current = window.setTimeout(() => {
          ensureSocket();
        }, 1800);
      }
    };

    return ws;
  }, [recordProgress, triggerGlitch]);

  // Typewriter effect synced to current node text
  const displayText = secretMasked
    ? currentNode.p1WaitText || '零号正在执行秘密扫描，等待它传回侦察结果……'
    : currentNode.text;

  useEffect(() => {
    setTypedLength(0);
    if (screen !== 'PLAYING') return;
    let i = 0;
    const id = window.setInterval(() => {
      i += 1;
      setTypedLength(i);
      if (i % 4 === 0 && !secretMasked) {
        soundEngine.playTypeTick();
      }
      if (i >= displayText.length) {
        window.clearInterval(id);
      }
    }, 22);
    return () => window.clearInterval(id);
  }, [displayText, screen, currentNode.id, secretMasked]);

  const isTyping = typedLength < displayText.length;

  // Countdown tick (local paused when modals are open; online server-authoritative)
  const lastHeartbeatSecRef = useRef<number | null>(null);
  const pauseStartedRef = useRef<number | null>(null);

  useEffect(() => {
    if (mode === 'online2p' || screen !== 'PLAYING') return;
    if (anyModalOpen && localDeadline !== null && pauseStartedRef.current === null) {
      pauseStartedRef.current = Date.now();
    } else if (!anyModalOpen && pauseStartedRef.current !== null && localDeadline !== null) {
      const pausedMs = Date.now() - pauseStartedRef.current;
      pauseStartedRef.current = null;
      setLocalDeadline((d) => (d !== null ? d + pausedMs : null));
    }
  }, [anyModalOpen, localDeadline, mode, screen]);

  const activeDeadline = mode === 'online2p' ? onlineDeadline : localDeadline;
  const timerTotalSec = useMemo(() => {
    if (currentNode.qte) return currentNode.qte.durationMs / 1000;
    return currentNode.timerSeconds ?? null;
  }, [currentNode]);

  useEffect(() => {
    if (screen !== 'PLAYING' || activeDeadline === null || currentNode.endingId) {
      setTimerRemainingSec(null);
      return;
    }

    const tick = () => {
      if (mode !== 'online2p' && anyModalOpen) return;
      const now = mode === 'online2p' ? Date.now() + onlineServerOffsetMs : Date.now();
      const leftSec = Math.max(0, (activeDeadline - now) / 1000);
      setTimerRemainingSec(leftSec);

      const total = timerTotalSec ?? 10;
      if (leftSec > 0 && leftSec / total < 0.35) {
        const rounded = Math.ceil(leftSec);
        if (lastHeartbeatSecRef.current !== rounded) {
          lastHeartbeatSecRef.current = rounded;
          soundEngine.playHeartbeat();
        }
      }

      if (leftSec <= 0 && mode !== 'online2p') {
        lastHeartbeatSecRef.current = null;
        if (currentNode.qte) {
          applyLocalTransition(narrative, currentNode.qte.failNode, {
            choiceLabel: 'QTE 超时失败',
            byRole: 'p1',
          });
        } else if (currentNode.timeoutNode) {
          applyLocalTransition(narrative, currentNode.timeoutNode, {
            choiceLabel: '倒计时耗尽',
            byRole: currentNode.activeRole,
          });
        }
      }
    };

    tick();
    const id = window.setInterval(tick, 100);
    return () => window.clearInterval(id);
  }, [
    activeDeadline,
    anyModalOpen,
    applyLocalTransition,
    currentNode,
    mode,
    narrative,
    onlineServerOffsetMs,
    screen,
    timerTotalSec,
  ]);

  // Actions
  const handleStartSolo = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playSelect();
    setMode('1p');
    setRoomCode(null);
    roomCodeRef.current = null;
    setSecretMasked(false);
    const fresh: NarrativeState = {
      ...INITIAL_NARRATIVE_STATE,
      flags: {},
      clues: [],
      history: [],
    };
    setNarrative(fresh);
    recordProgress(fresh, true);
    scheduleLocalTimers(fresh);
    setScreen('PLAYING');
  }, [recordProgress, scheduleLocalTimers]);

  const handleStartLocal2P = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playSelect();
    setMode('local2p');
    setRoomCode(null);
    roomCodeRef.current = null;
    setSecretMasked(false);
    const fresh: NarrativeState = {
      ...INITIAL_NARRATIVE_STATE,
      flags: {},
      clues: [],
      history: [],
    };
    setNarrative(fresh);
    recordProgress(fresh, false);
    scheduleLocalTimers(fresh);
    setScreen('PLAYING');
  }, [recordProgress, scheduleLocalTimers]);

  const handleOpenOnlineLobby = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playSelect();
    setLobbyError(null);
    setLobbyOpen(true);
    ensureSocket();
  }, [ensureSocket]);

  const handleCreateRoom = useCallback(() => {
    const ws = ensureSocket();
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'room:create', clientId: clientIdRef.current }));
    }
  }, [ensureSocket]);

  const handleJoinRoom = useCallback(
    (code: string) => {
      const ws = ensureSocket();
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(
          JSON.stringify({ type: 'room:join', code, clientId: clientIdRef.current }),
        );
      }
    },
    [ensureSocket],
  );

  const handleStartOnlineMatch = useCallback(() => {
    wsRef.current?.send(
      JSON.stringify({ type: 'room:start', clientId: clientIdRef.current }),
    );
  }, []);

  const handleLeaveRoom = useCallback(() => {
    wsRef.current?.send(
      JSON.stringify({ type: 'room:leave', clientId: clientIdRef.current }),
    );
    roomCodeRef.current = null;
    setRoomCode(null);
    setMyRole(null);
    setP1Connected(false);
    setP2Connected(false);
    setOnlineDeadline(null);
    setSecretMasked(false);
    setMode('1p');
    if (screen === 'PLAYING') {
      setScreen('TITLE');
    }
  }, [screen]);

  const handleChoose = useCallback(
    (choice: StoryChoice) => {
      soundEngine.unlock();
      soundEngine.playSelect();
      if (mode === 'online2p') {
        wsRef.current?.send(
          JSON.stringify({
            type: 'room:choice',
            choiceId: choice.id,
            clientId: clientIdRef.current,
          }),
        );
        return;
      }
      applyLocalTransition(narrative, choice.next, {
        choiceLabel: choice.label,
        byRole: choice.role ?? currentNode.activeRole,
        effect: choice.effect,
      });
    },
    [applyLocalTransition, currentNode.activeRole, mode, narrative],
  );

  const handleQteHit = useCallback(() => {
    if (!currentNode.qte || anyModalOpen) return;
    soundEngine.unlock();
    const target = currentNode.qte.target;
    const nextHits = qteHits + 1;
    soundEngine.playQteHit(Math.min(1, nextHits / target));

    if (mode === 'online2p') {
      wsRef.current?.send(
        JSON.stringify({ type: 'room:qte_hit', clientId: clientIdRef.current }),
      );
      return;
    }

    setQteHits(nextHits);
    if (nextHits >= target) {
      applyLocalTransition(narrative, currentNode.qte.successNode, {
        choiceLabel: 'QTE 成功',
        byRole: 'p1',
      });
    }
  }, [anyModalOpen, applyLocalTransition, currentNode.qte, mode, narrative, qteHits]);

  // Keyboard shortcuts: Space for QTE, 1-3 for quick choice selection
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (screen !== 'PLAYING' || anyModalOpen) return;
      if (e.code === 'Space' && currentNode.qte) {
        e.preventDefault();
        handleQteHit();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [anyModalOpen, currentNode.qte, handleQteHit, screen]);

  const handleRestart = useCallback(() => {
    soundEngine.playSelect();
    if (mode === 'online2p') {
      wsRef.current?.send(
        JSON.stringify({ type: 'room:restart', clientId: clientIdRef.current }),
      );
      return;
    }
    if (mode === 'local2p') {
      handleStartLocal2P();
    } else {
      handleStartSolo();
    }
  }, [handleStartLocal2P, handleStartSolo, mode]);

  const handleJumpCheckpoint = useCallback(
    (nodeId: string) => {
      const saved = progress.checkpoints[nodeId];
      if (!saved) return;
      soundEngine.unlock();
      soundEngine.playSelect();
      setFlowOpen(false);
      setMode('1p');
      const restored: NarrativeState = {
        ...saved,
        flags: { ...saved.flags },
        clues: [...saved.clues],
        history: [...saved.history],
      };
      setNarrative(restored);
      scheduleLocalTimers(restored);
      setScreen('PLAYING');
    },
    [progress.checkpoints, scheduleLocalTimers],
  );

  const handleToggleMute = useCallback(() => {
    soundEngine.unlock();
    setMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      return next;
    });
  }, []);

  const handleTopPrimaryAction = useCallback(() => {
    if (screen === 'PLAYING') {
      if (mode === 'online2p' && roomCode) {
        handleLeaveRoom();
      } else {
        setLocalDeadline(null);
        setScreen('TITLE');
      }
    } else {
      handleStartSolo();
    }
  }, [handleLeaveRoom, handleStartSolo, mode, roomCode, screen]);

  const handleResetArchive = useCallback(() => {
    setProgress(clearProgress());
  }, []);

  const partnerConnected = myRole === 'p1' ? p2Connected : p1Connected;
  const totalEndings = Object.keys(ENDINGS).length;

  return (
    <div className="min-h-screen flex flex-col bg-[#080B0F] text-[#E6EDF3]">
      <TopBar
        inGame={screen === 'PLAYING'}
        mutatedRuleCount={mutatedRuleCount}
        clueCount={narrative.clues.length}
        unlockedEndingsCount={progress.unlockedEndings.length}
        totalEndings={totalEndings}
        muted={muted}
        onOpenRules={() => setRulesOpen(true)}
        onOpenClues={() => setCluesOpen(true)}
        onOpenFlowchart={() => setFlowOpen(true)}
        onToggleMute={handleToggleMute}
        onPrimaryAction={handleTopPrimaryAction}
      />

      {screen === 'TITLE' ? (
        <TitleView
          unlockedEndingsCount={progress.unlockedEndings.length}
          totalEndings={totalEndings}
          onStartSolo={handleStartSolo}
          onStartLocal2P={handleStartLocal2P}
          onOpenOnlineLobby={handleOpenOnlineLobby}
          onOpenFlowchart={() => setFlowOpen(true)}
        />
      ) : (
        <GameStage
          mode={mode}
          node={currentNode}
          narrativeState={narrative}
          availableChoices={availableChoices}
          myRole={myRole}
          roomCode={roomCode}
          partnerConnected={partnerConnected}
          secretMasked={secretMasked}
          glitching={glitching}
          timerRemainingSec={timerRemainingSec}
          timerTotalSec={timerTotalSec}
          qteHits={qteHits}
          qteTarget={currentNode.qte?.target ?? 0}
          typewriterText={displayText.slice(0, typedLength)}
          isTyping={isTyping}
          mutatedRuleCount={mutatedRuleCount}
          onSkipTypewriter={() => setTypedLength(displayText.length)}
          onChoose={handleChoose}
          onQteHit={handleQteHit}
          onRestart={handleRestart}
          onOpenRules={() => setRulesOpen(true)}
          onOpenClues={() => setCluesOpen(true)}
          onOpenFlowchart={() => setFlowOpen(true)}
        />
      )}

      <RulebookModal
        open={rulesOpen}
        contamination={narrative.contamination}
        onClose={() => setRulesOpen(false)}
      />

      <CluesModal
        open={cluesOpen}
        clues={narrative.clues}
        discoveredClues={progress.discoveredClues}
        onClose={() => setCluesOpen(false)}
      />

      <FlowchartModal
        open={flowOpen}
        progress={progress}
        canJump={mode !== 'online2p'}
        onJumpCheckpoint={handleJumpCheckpoint}
        onResetArchive={handleResetArchive}
        onClose={() => setFlowOpen(false)}
      />

      <OnlineLobbyModal
        open={lobbyOpen}
        connected={wsConnected}
        roomCode={roomCode}
        myRole={myRole}
        p1Connected={p1Connected}
        p2Connected={p2Connected}
        errorMessage={lobbyError}
        onCreateRoom={handleCreateRoom}
        onJoinRoom={handleJoinRoom}
        onStartMatch={handleStartOnlineMatch}
        onLeaveRoom={handleLeaveRoom}
        onClose={() => setLobbyOpen(false)}
      />

      <PrivacyCurtainModal
        open={privacyCurtainOpen}
        onConfirm={() => setPrivacyCurtainOpen(false)}
      />
    </div>
  );
}
