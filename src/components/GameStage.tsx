import { useEffect, useState } from 'react';
import { BookOpen, FileText, GitBranch, RotateCcw } from 'lucide-react';
import { SCENE_IMAGES } from '../game/assets';
import {
  ENDINGS,
  type GameMode,
  type NarrativeState,
  type PlayerRole,
  type StoryChoice,
  type StoryNode,
} from '../game/story';

interface GameStageProps {
  mode: GameMode;
  node: StoryNode;
  narrativeState: NarrativeState;
  availableChoices: StoryChoice[];
  myRole: PlayerRole | null;
  roomCode: string | null;
  partnerConnected: boolean;
  secretMasked: boolean;
  glitching: boolean;
  timerRemainingSec: number | null;
  timerTotalSec: number | null;
  qteHits: number;
  qteTarget: number;
  typewriterText: string;
  isTyping: boolean;
  mutatedRuleCount: number;
  onSkipTypewriter: () => void;
  onChoose: (choice: StoryChoice) => void;
  onQteHit: () => void;
  onRestart: () => void;
  onOpenRules: () => void;
  onOpenClues: () => void;
  onOpenFlowchart: () => void;
}

const SPEAKER_COLOR: Record<string, string> = {
  sys: 'text-[#9AA8BA]',
  p1: 'text-[#4FD1C5]',
  p2: 'text-[#A78BFA]',
  red: 'text-[#E14949]',
  amber: 'text-[#D99B26]',
};

const TIER_LABEL: Record<string, string> = {
  true: '真结局',
  good: '生还结局',
  neutral: '中立结局',
  bad: '坏结局',
};

export function GameStage({
  mode,
  node,
  narrativeState,
  availableChoices,
  myRole,
  roomCode,
  partnerConnected,
  secretMasked,
  glitching,
  timerRemainingSec,
  timerTotalSec,
  qteHits,
  qteTarget,
  typewriterText,
  isTyping,
  mutatedRuleCount,
  onSkipTypewriter,
  onChoose,
  onQteHit,
  onRestart,
  onOpenRules,
  onOpenClues,
  onOpenFlowchart,
}: GameStageProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [node.scene]);

  const ending = node.endingId ? ENDINGS[node.endingId] : null;
  const isWaitingForOtherPlayer =
    mode === 'online2p' &&
    !ending &&
    !node.qte &&
    myRole !== null &&
    node.activeRole !== myRole;

  const timerPct =
    timerRemainingSec !== null && timerTotalSec && timerTotalSec > 0
      ? Math.max(0, Math.min(100, (timerRemainingSec / timerTotalSec) * 100))
      : null;

  const qtePct = qteTarget > 0 ? Math.max(0, Math.min(100, (qteHits / qteTarget) * 100)) : 0;
  const highTension = timerPct !== null && timerPct < 35;

  return (
    <main
      className={`flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 md:px-8 py-5 md:py-7 flex flex-col gap-5 ${
        glitching ? 'animate-anomaly-glitch' : ''
      }`}
    >
      {/* Top quiet status strip (unboxed typography) */}
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-xs text-[#9AA8BA]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[#E6EDF3] font-medium">{node.chapterTitle}</span>
          <span aria-hidden="true">·</span>
          <span
            className={
              node.activeRole === 'p2' ? 'text-[#A78BFA]' : 'text-[#4FD1C5]'
            }
          >
            {node.activeRole === 'p2' ? '当前视角：P2 零号' : '当前视角：P1 林默'}
          </span>
          {mode === 'online2p' && roomCode && (
            <>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1.5 font-mono tabular-nums text-[#CBD5E1]">
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    partnerConnected ? 'bg-[#4FD1C5]' : 'bg-[#D99B26]'
                  }`}
                />
                房间 {roomCode}（{myRole === 'p1' ? 'P1' : 'P2'}）
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-5 font-mono tabular-nums">
          <span>
            双生信任 <strong className="text-[#E6EDF3] font-medium">{narrativeState.trust}</strong>
          </span>
          <span>
            精神污染{' '}
            <strong
              className={`font-medium ${
                narrativeState.contamination >= 50 ? 'text-[#E14949]' : 'text-[#E6EDF3]'
              }`}
            >
              {narrativeState.contamination}%
            </strong>
          </span>
        </div>
      </div>

      {/* 2D Cinematic Illustration Viewport */}
      <div className="relative w-full aspect-[16/9] max-h-[430px] bg-[#0B1017] rounded-sm overflow-hidden border border-white/10">
        {!imgFailed ? (
          <img
            key={node.scene}
            src={SCENE_IMAGES[node.scene]}
            alt={node.chapterTitle}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className={`w-full h-full object-cover object-center animate-ken-burns transition-opacity duration-500 ${
              secretMasked ? 'blur-sm opacity-45' : 'opacity-100'
            }`}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#0F1722] via-[#131922] to-[#1A0D10] text-sm text-[#7C8EA6]">
            {node.chapterTitle}
          </div>
        )}

        <div className="absolute inset-0 film-vignette pointer-events-none" />
        <div className="absolute inset-0 scanlines opacity-25 pointer-events-none" />

        {/* Timer numeric readout inside bottom edge when active */}
        {timerPct !== null && !ending && (
          <div className="absolute inset-x-0 bottom-0">
            <div className="flex justify-end px-4 pb-1.5">
              <span
                className={`font-mono text-xs tabular-nums ${
                  highTension ? 'text-[#E14949]' : 'text-[#E6EDF3]/85'
                }`}
              >
                剩余 {Math.ceil(timerRemainingSec ?? 0)}s
              </span>
            </div>
            <div className="w-full h-1 bg-white/10 overflow-hidden">
              <div
                className={`h-full origin-left transition-transform duration-100 ease-linear ${
                  highTension ? 'bg-[#E14949]' : 'bg-[#4FD1C5]'
                }`}
                style={{ transform: `scaleX(${timerPct / 100})` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Narrative Dialogue & Interactive Choices */}
      <section className="flex-1 flex flex-col justify-between gap-6">
        <div
          className="space-y-2.5 cursor-pointer select-text"
          onClick={onSkipTypewriter}
        >
          <div className="flex items-center justify-between gap-4">
            <div
              className={`text-sm font-medium ${
                secretMasked ? 'text-[#A78BFA]' : SPEAKER_COLOR[node.speakerTone] || 'text-[#CBD5E1]'
              }`}
            >
              {secretMasked ? '神经链路传输中' : node.speaker}
            </div>
            {isTyping && !secretMasked && (
              <span className="text-xs text-[#6B7A90]">点击显示全文</span>
            )}
          </div>

          <p className="text-base md:text-[17px] leading-[1.85] text-[#E6EDF3] max-w-[70ch] min-h-[3.8rem]">
            {secretMasked
              ? node.p1WaitText || '零号正在执行秘密扫描，等待它传回侦察结果……'
              : typewriterText}
          </p>
        </div>

        {/* Ending Panel */}
        {ending ? (
          <div className="border-t border-white/12 pt-6 space-y-5 animate-fade-in-up">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h2
                className="text-2xl font-bold text-[#F0F4F8]"
                style={{ fontFamily: 'var(--font-serif-display)' }}
              >
                结局 {ending.code} · {ending.title}
              </h2>
              <span
                className={`text-xs font-medium ${
                  ending.tier === 'true'
                    ? 'text-[#D99B26]'
                    : ending.tier === 'good'
                      ? 'text-[#4FD1C5]'
                      : ending.tier === 'bad'
                        ? 'text-[#E14949]'
                        : 'text-[#CBD5E1]'
                }`}
              >
                {TIER_LABEL[ending.tier]}
              </span>
            </div>

            <p className="text-sm leading-relaxed text-[#A8B4C4] max-w-2xl">
              {ending.summary}
            </p>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#8A99AC] font-mono tabular-nums">
              <span>最终信任度 {narrativeState.trust}</span>
              <span>精神污染度 {narrativeState.contamination}%</span>
              <span>已收集线索 {narrativeState.clues.length}</span>
              <span>关键抉择 {narrativeState.history.length} 步</span>
            </div>

            {narrativeState.history.length > 0 && (
              <div className="pt-2 space-y-1.5">
                <div className="text-xs text-[#7C8EA6]">本局关键路径复盘</div>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#B6C2D2]">
                  {narrativeState.history.map((step, idx) => (
                    <span key={`${step.nodeId}-${idx}`} className="inline-flex items-center gap-2">
                      {idx > 0 && <span className="text-[#4E5C70]">→</span>}
                      <span>{step.choiceLabel.replace(/^遵守守则 \d+：/, '')}</span>
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="pt-3 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onRestart}
                className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-medium bg-[#E6EDF3] text-[#080B0F] rounded-sm hover:bg-white transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                <span>再玩一局</span>
              </button>
              <button
                type="button"
                onClick={onOpenFlowchart}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium border border-white/20 text-[#E6EDF3] rounded-sm hover:bg-white/10 transition-colors"
              >
                <GitBranch className="w-4 h-4" />
                <span>查看剧情树与其余结局</span>
              </button>
            </div>
          </div>
        ) : node.qte ? (
          /* QTE Interaction Panel */
          <div className="border-t border-[#E14949]/40 pt-5 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div className="text-sm font-medium text-[#E6EDF3]">{node.qte.prompt}</div>
              <span className="font-mono text-sm text-[#E14949] tabular-nums whitespace-nowrap">
                {qteHits} / {qteTarget}
              </span>
            </div>
            <div className="w-full h-2.5 bg-[#1B1214] rounded-sm overflow-hidden">
              <div
                className="h-full bg-[#E14949] origin-left transition-transform duration-75"
                style={{ transform: `scaleX(${qtePct / 100})` }}
              />
            </div>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={onQteHit}
                className="px-8 py-3 bg-[#E14949] text-white text-sm font-semibold tracking-wider rounded-sm hover:bg-[#ef5858] active:scale-[0.98] transition-all"
              >
                立即执行（连按空格）
              </button>
              {mode === 'online2p' && (
                <span className="text-xs text-[#9AA8BA]">两名玩家均可协助连击</span>
              )}
            </div>
          </div>
        ) : isWaitingForOtherPlayer ? (
          /* Online Waiting Screen */
          <div className="border-t border-white/12 pt-5 flex items-center justify-between gap-4">
            <p className="text-sm text-[#9AA8BA]">
              {node.activeRole === 'p2'
                ? '等待 P2（零号）完成本次抉择……'
                : '等待 P1（林默）做出决定……'}
            </p>
            <span className="text-xs font-mono text-[#6B7A90]">实时同步中</span>
          </div>
        ) : (
          /* Standard Branching Choices */
          <div className="divide-y divide-white/10 border-t border-white/12">
            {availableChoices.map((choice, idx) => (
              <button
                key={choice.id}
                type="button"
                onClick={() => onChoose(choice)}
                className="w-full py-3.5 px-2 flex items-center justify-between gap-4 text-left group hover:bg-white/[0.04] transition-colors rounded-sm"
              >
                <div className="flex items-baseline gap-3.5 min-w-0">
                  <span className="font-mono text-xs text-[#6B7A90] tabular-nums shrink-0">
                    {idx + 1}
                  </span>
                  <span
                    className={`text-sm md:text-[15px] leading-snug transition-colors ${
                      choice.isSpecial
                        ? 'text-[#D99B26] group-hover:text-[#ecc05b]'
                        : choice.role === 'p2'
                          ? 'text-[#C4B5FD] group-hover:text-white'
                          : 'text-[#E6EDF3] group-hover:text-white'
                    }`}
                  >
                    {choice.label}
                  </span>
                </div>
                {choice.hint && (
                  <span className="hidden sm:inline text-xs text-[#7C8EA6] whitespace-nowrap shrink-0">
                    {choice.hint}
                  </span>
                )}
              </button>
            ))}
          </div>
        )}

        {/* Mobile quick drawer bar */}
        <div className="md:hidden pt-3 border-t border-white/10 flex items-center justify-around text-xs text-[#9AA8BA]">
          <button
            type="button"
            onClick={onOpenRules}
            className="inline-flex items-center gap-1.5 py-2"
          >
            <BookOpen className="w-4 h-4" />
            <span>守则{mutatedRuleCount > 0 ? ` (${mutatedRuleCount})` : ''}</span>
          </button>
          <button
            type="button"
            onClick={onOpenClues}
            className="inline-flex items-center gap-1.5 py-2"
          >
            <FileText className="w-4 h-4" />
            <span>线索 ({narrativeState.clues.length})</span>
          </button>
          <button
            type="button"
            onClick={onOpenFlowchart}
            className="inline-flex items-center gap-1.5 py-2"
          >
            <GitBranch className="w-4 h-4" />
            <span>剧情树</span>
          </button>
        </div>
      </section>
    </main>
  );
}
