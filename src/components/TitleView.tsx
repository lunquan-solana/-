import { ArrowRight } from 'lucide-react';
import { SCENE_IMAGES } from '../game/assets';

interface TitleViewProps {
  unlockedEndingsCount: number;
  totalEndings: number;
  onStartSolo: () => void;
  onStartLocal2P: () => void;
  onOpenOnlineLobby: () => void;
  onOpenFlowchart: () => void;
}

export function TitleView({
  unlockedEndingsCount,
  totalEndings,
  onStartSolo,
  onStartLocal2P,
  onOpenOnlineLobby,
  onOpenFlowchart,
}: TitleViewProps) {
  return (
    <main className="relative flex-1 flex flex-col justify-between overflow-hidden min-h-[calc(100vh-3.5rem)]">
      {/* Full-bleed atmospheric artwork backdrop */}
      <div className="absolute inset-0 bg-[#080B0F]">
        <img
          src={SCENE_IMAGES.deck}
          alt="第7观测站主控观测台与深空赤红异常"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center opacity-55 animate-ken-burns"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(to top, rgba(8,11,15,0.98) 0%, rgba(8,11,15,0.72) 48%, rgba(8,11,15,0.45) 100%)',
          }}
        />
        <div className="absolute inset-0 scanlines opacity-35 pointer-events-none" />
      </div>

      {/* Main editorial centerpiece */}
      <div className="relative z-10 max-w-6xl w-full mx-auto px-6 md:px-12 pt-16 md:pt-24 pb-10 flex-1 flex flex-col justify-end">
        <div className="max-w-2xl space-y-5 animate-fade-in-up">
          <div className="text-xs text-[#9AA8BA] tracking-[0.18em]">
            科幻规则怪谈 · 多结局互动剧
          </div>
          <h1
            className="text-4xl sm:text-5xl md:text-6xl font-bold text-[#F0F4F8] leading-[1.15] tracking-tight"
            style={{ fontFamily: 'var(--font-serif-display)', textWrap: 'balance' }}
          >
            幽灵协议：第7观测站
          </h1>
          <p className="text-base md:text-lg leading-relaxed text-[#B6C2D2] max-w-xl">
            深空前哨站发生未知收容失效。你从低温休眠中醒来，脑海中绑定着共生神经AI“零号”。当《安全守则》被悄然篡改，每一次抉择都会改写你们的命运。
          </p>

          <div className="pt-3 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={onStartSolo}
              className="inline-flex items-center gap-2 px-7 py-3 bg-[#E6EDF3] text-[#080B0F] text-sm font-medium rounded-sm hover:bg-white transition-colors"
            >
              <span>开始单人双生体验</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onOpenOnlineLobby}
              className="px-6 py-3 border border-white/25 text-[#E6EDF3] text-sm font-medium rounded-sm hover:bg-white/10 transition-colors"
            >
              在线双人联机
            </button>
            <button
              type="button"
              onClick={onOpenFlowchart}
              className="px-3 py-3 text-sm text-[#9AA8BA] hover:text-[#E6EDF3] transition-colors"
            >
              剧情树 · {unlockedEndingsCount}/{totalEndings} 结局
            </button>
          </div>
        </div>

        {/* Clean 3-column mode breakdown separated by hairline dividers */}
        <div className="mt-14 pt-6 border-t border-white/12 grid grid-cols-1 md:grid-cols-3 gap-8">
          <button
            type="button"
            onClick={onStartSolo}
            className="text-left group space-y-1.5"
          >
            <div className="text-sm font-medium text-[#E6EDF3] group-hover:text-[#4FD1C5] transition-colors">
              01. 单人双生模式
            </div>
            <p className="text-xs leading-relaxed text-[#8A99AC]">
              一人自由切换人类调查员林默与共生AI零号的双重视角，解锁全部 {totalEndings} 种结局并支持剧情树回溯重选。
            </p>
          </button>

          <button
            type="button"
            onClick={onOpenOnlineLobby}
            className="text-left group space-y-1.5"
          >
            <div className="text-sm font-medium text-[#E6EDF3] group-hover:text-[#A78BFA] transition-colors">
              02. 在线双人联机
            </div>
            <p className="text-xs leading-relaxed text-[#8A99AC]">
              创建 4 位房间号实时联机。轮到 P2 秘密侦察时，系统自动对 P1 屏蔽关键信息，真正体验信息差博弈。
            </p>
          </button>

          <button
            type="button"
            onClick={onStartLocal2P}
            className="text-left group space-y-1.5"
          >
            <div className="text-sm font-medium text-[#E6EDF3] group-hover:text-[#D99B26] transition-colors">
              03. 同屏双人博弈
            </div>
            <p className="text-xs leading-relaxed text-[#8A99AC]">
              两人共用同一台设备轮流操作，P2 秘密回合自动弹出隐私遮罩，无需额外联网即可面对面推理与试探。
            </p>
          </button>
        </div>
      </div>
    </main>
  );
}
