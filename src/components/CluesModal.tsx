import { X } from 'lucide-react';
import { CLUES } from '../game/story';

interface CluesModalProps {
  open: boolean;
  clues: string[];
  discoveredClues: string[];
  onClose: () => void;
}

export function CluesModal({ open, clues, discoveredClues, onClose }: CluesModalProps) {
  if (!open) return null;
  const allClueIds = Object.keys(CLUES);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="线索档案"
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
              线索档案
            </h2>
            <p className="mt-1.5 text-xs text-[#8A99AC]">
              本局持有 <span className="font-mono tabular-nums text-[#E6EDF3]">{clues.length}</span>{' '}
              项 · 累计发现{' '}
              <span className="font-mono tabular-nums text-[#E6EDF3]">
                {discoveredClues.length}/{allClueIds.length}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-[#8A99AC] hover:text-white transition-colors"
            aria-label="关闭线索档案"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="divide-y divide-white/10">
          {allClueIds.map((id) => {
            const meta = CLUES[id];
            const heldNow = clues.includes(id);
            const everFound = heldNow || discoveredClues.includes(id);
            return (
              <div key={id} className="py-4">
                <div className="flex items-baseline justify-between gap-4">
                  <h3
                    className={`text-sm font-medium ${
                      everFound ? 'text-[#E6EDF3]' : 'text-[#5A6779]'
                    }`}
                  >
                    {everFound ? meta.title : '未记录的档案'}
                  </h3>
                  <span className="text-xs text-[#6B7A90] whitespace-nowrap shrink-0">
                    {heldNow ? '本局已获取' : everFound ? '历史已发现' : '尚未解锁'}
                  </span>
                </div>
                {everFound ? (
                  <>
                    <p className="mt-1 text-xs text-[#D99B26]">{meta.origin}</p>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#A8B4C4]">{meta.detail}</p>
                  </>
                ) : (
                  <p className="mt-1 text-sm text-[#4F5B6D]">
                    在特定分歧中探索或违背常规守则后可获取此项线索。
                  </p>
                )}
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
            返回
          </button>
        </div>
      </div>
    </div>
  );
}
