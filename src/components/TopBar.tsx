import { BookOpen, FileText, GitBranch, Volume2, VolumeX } from 'lucide-react';

interface TopBarProps {
  inGame: boolean;
  mutatedRuleCount: number;
  clueCount: number;
  unlockedEndingsCount: number;
  totalEndings: number;
  muted: boolean;
  onOpenRules: () => void;
  onOpenClues: () => void;
  onOpenFlowchart: () => void;
  onToggleMute: () => void;
  onPrimaryAction: () => void;
}

export function TopBar({
  inGame,
  mutatedRuleCount,
  clueCount,
  unlockedEndingsCount,
  totalEndings,
  muted,
  onOpenRules,
  onOpenClues,
  onOpenFlowchart,
  onToggleMute,
  onPrimaryAction,
}: TopBarProps) {
  return (
    <header className="w-full h-14 px-5 md:px-8 flex items-center justify-between gap-6 border-b border-white/10 bg-[#080B0F]/95 backdrop-blur-sm shrink-0 z-30">
      <button
        type="button"
        onClick={inGame ? onPrimaryAction : undefined}
        className="text-base md:text-lg font-bold tracking-wide text-[#E6EDF3] whitespace-nowrap shrink-0 hover:text-white transition-colors"
        style={{ fontFamily: 'var(--font-serif-display)' }}
      >
        幽灵协议：第7观测站
      </button>

      <nav className="hidden md:flex items-center gap-6 text-sm text-[#9AA8BA]">
        <button
          type="button"
          onClick={onOpenRules}
          className="inline-flex items-center gap-1.5 hover:text-[#E6EDF3] transition-colors whitespace-nowrap shrink-0"
        >
          <BookOpen className="w-4 h-4" />
          <span>员工守则</span>
          {mutatedRuleCount > 0 && (
            <span className="text-[#E14949] font-mono text-xs tabular-nums">
              {mutatedRuleCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={onOpenClues}
          className="inline-flex items-center gap-1.5 hover:text-[#E6EDF3] transition-colors whitespace-nowrap shrink-0"
        >
          <FileText className="w-4 h-4" />
          <span>线索档案</span>
          <span className="font-mono text-xs text-[#6B7A90] tabular-nums">{clueCount}</span>
        </button>

        <button
          type="button"
          onClick={onOpenFlowchart}
          className="inline-flex items-center gap-1.5 hover:text-[#E6EDF3] transition-colors whitespace-nowrap shrink-0"
        >
          <GitBranch className="w-4 h-4" />
          <span>剧情树</span>
          <span className="font-mono text-xs text-[#6B7A90] tabular-nums">
            {unlockedEndingsCount}/{totalEndings}
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleMute}
          className="inline-flex items-center gap-1.5 hover:text-[#E6EDF3] transition-colors whitespace-nowrap shrink-0"
          aria-label={muted ? '开启音效' : '关闭音效'}
        >
          {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          <span>{muted ? '静音' : '音效'}</span>
        </button>
      </nav>

      <div className="flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={onToggleMute}
          className="md:hidden p-2 text-[#9AA8BA] hover:text-[#E6EDF3] transition-colors"
          aria-label={muted ? '开启音效' : '关闭音效'}
        >
          {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>
        <button
          type="button"
          onClick={onPrimaryAction}
          className="px-4 py-1.5 text-sm font-medium rounded-sm border border-white/20 text-[#E6EDF3] hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
        >
          {inGame ? '返回标题' : '开始游戏'}
        </button>
      </div>
    </header>
  );
}
