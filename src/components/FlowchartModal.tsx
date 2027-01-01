import { RotateCcw, X } from 'lucide-react';
import { ENDINGS, FLOWCHART_CHAPTERS, STORY_NODES } from '../game/story';
import type { SavedProgress } from '../game/storage';

interface FlowchartModalProps {
  open: boolean;
  progress: SavedProgress;
  canJump: boolean;
  onJumpCheckpoint: (nodeId: string) => void;
  onResetArchive: () => void;
  onClose: () => void;
}

const TIER_LABEL: Record<string, string> = {
  true: '真结局',
  good: '生还结局',
  neutral: '中立结局',
  bad: '坏结局',
};

export function FlowchartModal({
  open,
  progress,
  canJump,
  onJumpCheckpoint,
  onResetArchive,
  onClose,
}: FlowchartModalProps) {
  if (!open) return null;

  const endingKeys = Object.keys(ENDINGS);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 backdrop-blur-sm p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="剧情树与结局图鉴"
    >
      <div
        className="w-full max-w-3xl max-h-[86vh] overflow-y-auto bg-[#0F141C] border border-white/15 rounded-sm p-6 md:p-8 shadow-2xl animate-fade-in-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 pb-5 border-b border-white/10">
          <div>
            <h2
              className="text-xl font-bold text-[#E6EDF3]"
              style={{ fontFamily: 'var(--font-serif-display)' }}
            >
              命运分歧树与结局图鉴
            </h2>
            <p className="mt-1.5 text-xs text-[#8A99AC] flex flex-wrap items-center gap-2">
              <span>
                已探索节点{' '}
                <span className="font-mono tabular-nums text-[#E6EDF3]">
                  {progress.visitedNodes.length}
                </span>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                已解锁结局{' '}
                <span className="font-mono tabular-nums text-[#D99B26]">
                  {progress.unlockedEndings.length}/{endingKeys.length}
                </span>
              </span>
              {canJump && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>点击已抵达的章节节点可回溯重选</span>
                </>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-[#8A99AC] hover:text-white transition-colors"
            aria-label="关闭剧情树"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <section className="py-5 space-y-5 border-b border-white/10">
          <h3 className="text-sm font-medium text-[#CBD5E1]">章节节点</h3>
          {FLOWCHART_CHAPTERS.map((chapter) => (
            <div key={chapter.title} className="space-y-2">
              <div className="text-xs text-[#7C8EA6]">{chapter.title}</div>
              <div className="flex flex-wrap gap-2">
                {chapter.nodes.map((nodeId) => {
                  const node = STORY_NODES[nodeId];
                  const visited = progress.visitedNodes.includes(nodeId);
                  const jumpable = Boolean(canJump && node?.isCheckpoint && progress.checkpoints[nodeId]);
                  if (jumpable) {
                    return (
                      <button
                        key={nodeId}
                        type="button"
                        onClick={() => onJumpCheckpoint(nodeId)}
                        className="px-3 py-1.5 text-xs rounded-sm border border-[#4FD1C5]/50 text-[#E6EDF3] bg-[#4FD1C5]/10 hover:bg-[#4FD1C5]/20 transition-colors whitespace-nowrap"
                      >
                        {node.nodeTitle} · 回溯
                      </button>
                    );
                  }
                  return (
                    <span
                      key={nodeId}
                      className={`px-3 py-1.5 text-xs rounded-sm border whitespace-nowrap ${
                        visited
                          ? 'border-white/20 text-[#CBD5E1] bg-white/[0.04]'
                          : 'border-white/8 text-[#4E5C70] bg-transparent'
                      }`}
                    >
                      {visited ? node?.nodeTitle ?? nodeId : '未探索'}
                    </span>
                  );
                })}
              </div>
            </div>
          ))}
        </section>

        <section className="py-5 space-y-1">
          <h3 className="text-sm font-medium text-[#CBD5E1] pb-2">全部结局</h3>
          <div className="divide-y divide-white/10">
            {endingKeys.map((id) => {
              const meta = ENDINGS[id];
              const unlocked = progress.unlockedEndings.includes(id);
              return (
                <div key={id} className="py-3.5">
                  <div className="flex items-baseline justify-between gap-4">
                    <div className="flex items-baseline gap-2.5">
                      <span
                        className={`font-mono text-xs tabular-nums ${
                          unlocked
                            ? meta.tier === 'true'
                              ? 'text-[#D99B26]'
                              : meta.tier === 'good'
                                ? 'text-[#4FD1C5]'
                                : meta.tier === 'bad'
                                  ? 'text-[#E14949]'
                                  : 'text-[#CBD5E1]'
                            : 'text-[#4E5C70]'
                        }`}
                      >
                        {meta.code}
                      </span>
                      <span
                        className={`text-sm font-medium ${
                          unlocked ? 'text-[#E6EDF3]' : 'text-[#5A6779]'
                        }`}
                      >
                        {unlocked ? meta.title : '未解锁结局'}
                      </span>
                    </div>
                    <span className="text-xs text-[#6B7A90] whitespace-nowrap shrink-0">
                      {unlocked ? TIER_LABEL[meta.tier] : '待达成'}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#9AA8BA]">
                    {unlocked ? meta.summary : `达成提示：${meta.conditionHint}`}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        <div className="pt-4 border-t border-white/10 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onResetArchive}
            className="inline-flex items-center gap-1.5 text-xs text-[#7C8EA6] hover:text-[#E14949] transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>清空本地档案</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 text-sm font-medium bg-[#E6EDF3] text-[#080B0F] rounded-sm hover:bg-white transition-colors"
          >
            关闭
          </button>
        </div>
      </div>
    </div>
  );
}
