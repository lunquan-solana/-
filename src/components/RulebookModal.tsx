import { X } from 'lucide-react';
import { RULES } from '../game/story';

interface RulebookModalProps {
  open: boolean;
  contamination: number;
  onClose: () => void;
}

export function RulebookModal({ open, contamination, onClose }: RulebookModalProps) {
  if (!open) return null;

  const mutatedCount = RULES.filter((r) => contamination >= r.corruptAt && r.whisperText).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="员工安全守则"
    >
      <div
        className="w-full max-w-2xl max-h-[85vh] overflow-y-auto bg-[#0F141C] border border-white/15 rounded-sm p-6 md:p-8 shadow-2xl animate-fade-in-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 pb-5 border-b border-white/10">
          <div>
            <h2
              className="text-xl font-bold text-[#E6EDF3]"
              style={{ fontFamily: 'var(--font-serif-display)' }}
            >
              第7观测站员工安全守则
            </h2>
            <p className="mt-1.5 text-xs text-[#8A99AC] flex items-center gap-2">
              <span>当前精神污染度</span>
              <span className="font-mono tabular-nums text-[#E6EDF3]">{contamination}%</span>
              <span aria-hidden="true">·</span>
              <span className={mutatedCount > 0 ? 'text-[#E14949]' : 'text-[#8A99AC]'}>
                {mutatedCount > 0 ? `已检测到 ${mutatedCount} 条异常篡改痕迹` : '未发现文本篡改'}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-[#8A99AC] hover:text-white transition-colors"
            aria-label="关闭守则"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="divide-y divide-white/10">
          {RULES.map((rule) => {
            const corrupted = Boolean(rule.whisperText && contamination >= rule.corruptAt);
            return (
              <div key={rule.index} className="py-4">
                <div className="flex items-baseline gap-3">
                  <span className="font-mono text-xs text-[#6B7A90] tabular-nums shrink-0">
                    {rule.index}
                  </span>
                  <div className="space-y-2">
                    <h3 className="text-sm font-medium text-[#E6EDF3]">{rule.title}</h3>
                    <p className="text-sm leading-relaxed text-[#A8B4C4]">{rule.officialText}</p>
                    {corrupted && rule.whisperText && (
                      <p className="text-sm leading-relaxed text-[#E14949] italic pt-1">
                        {rule.whisperText}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="pt-5 mt-2 border-t border-white/10 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 text-sm font-medium bg-[#E6EDF3] text-[#080B0F] rounded-sm hover:bg-white transition-colors"
          >
            合上手册
          </button>
        </div>
      </div>
    </div>
  );
}
