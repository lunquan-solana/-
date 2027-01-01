interface PrivacyCurtainModalProps {
  open: boolean;
  onConfirm: () => void;
}

export function PrivacyCurtainModal({ open, onConfirm }: PrivacyCurtainModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#07090E]/96 backdrop-blur-md p-6"
      role="dialog"
      aria-modal="true"
      aria-label="秘密回合遮罩"
    >
      <div className="w-full max-w-md text-center space-y-5 animate-fade-in-up">
        <div className="text-xs tracking-[0.2em] text-[#A78BFA]">
          秘密回合切换 · P2 零号
        </div>
        <h2
          className="text-2xl font-bold text-[#E6EDF3]"
          style={{ fontFamily: 'var(--font-serif-display)' }}
        >
          请 P1 暂时移开视线
        </h2>
        <p className="text-sm leading-relaxed text-[#9AA8BA]">
          接下来将展示只有高维共生AI“零号”可见的异常扫描结果。P2 可以选择协助林默，或暗中隐瞒真相。
        </p>
        <div className="pt-2">
          <button
            type="button"
            onClick={onConfirm}
            className="px-6 py-2.5 text-sm font-medium bg-[#A78BFA] text-[#080B0F] rounded-sm hover:bg-[#BFA7FB] transition-colors"
          >
            我是 P2，继续查看
          </button>
        </div>
      </div>
    </div>
  );
}
