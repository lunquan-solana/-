import { useState } from 'react';
import { Check, Copy, X } from 'lucide-react';
import type { PlayerRole } from '../game/story';

interface OnlineLobbyModalProps {
  open: boolean;
  connected: boolean;
  roomCode: string | null;
  myRole: PlayerRole | null;
  p1Connected: boolean;
  p2Connected: boolean;
  errorMessage: string | null;
  onCreateRoom: () => void;
  onJoinRoom: (code: string) => void;
  onStartMatch: () => void;
  onLeaveRoom: () => void;
  onClose: () => void;
}

export function OnlineLobbyModal({
  open,
  connected,
  roomCode,
  myRole,
  p1Connected,
  p2Connected,
  errorMessage,
  onCreateRoom,
  onJoinRoom,
  onStartMatch,
  onLeaveRoom,
  onClose,
}: OnlineLobbyModalProps) {
  const [joinInput, setJoinInput] = useState('');
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const handleCopy = async () => {
    if (!roomCode) return;
    try {
      await navigator.clipboard.writeText(roomCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 backdrop-blur-sm p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="在线双人联机"
    >
      <div
        className="w-full max-w-lg bg-[#0F141C] border border-white/15 rounded-sm p-6 md:p-8 shadow-2xl animate-fade-in-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 pb-5 border-b border-white/10">
          <div>
            <h2
              className="text-xl font-bold text-[#E6EDF3]"
              style={{ fontFamily: 'var(--font-serif-display)' }}
            >
              在线双人联机
            </h2>
            <p className="mt-1.5 text-xs text-[#8A99AC]">
              创建房间并分享 4 位房间号给同伴，即可通过独立屏幕同步体验 P1 人类与 P2 零号博弈。
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-[#8A99AC] hover:text-white transition-colors"
            aria-label="关闭联机大厅"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {!roomCode ? (
          <div className="py-6 space-y-6">
            <div className="space-y-2.5">
              <h3 className="text-sm font-medium text-[#E6EDF3]">作为房主（P1 林默）创建房间</h3>
              <p className="text-xs text-[#8A99AC]">
                生成 4 位房间号，等待好友接入担任 P2 零号（共生AI）。
              </p>
              <button
                type="button"
                onClick={onCreateRoom}
                disabled={!connected}
                className="w-full mt-2 px-5 py-2.5 text-sm font-medium bg-[#E6EDF3] text-[#080B0F] rounded-sm hover:bg-white transition-colors disabled:opacity-40"
              >
                {connected ? '创建房间' : '正在连接服务器…'}
              </button>
            </div>

            <div className="border-t border-white/10 pt-5 space-y-2.5">
              <h3 className="text-sm font-medium text-[#E6EDF3]">输入房间号加入</h3>
              <form
                className="flex items-center gap-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  onJoinRoom(joinInput.trim().toUpperCase());
                }}
              >
                <input
                  type="text"
                  maxLength={4}
                  value={joinInput}
                  onChange={(e) => setJoinInput(e.target.value.toUpperCase())}
                  placeholder="例如 A7K2"
                  className="flex-1 px-3.5 py-2.5 bg-[#080B0F] border border-white/15 rounded-sm font-mono text-sm tracking-widest uppercase text-[#E6EDF3] placeholder:text-[#4E5C70] focus:outline-none focus:border-[#4FD1C5]"
                />
                <button
                  type="submit"
                  disabled={!connected || joinInput.trim().length < 4}
                  className="px-5 py-2.5 text-sm font-medium border border-white/25 text-[#E6EDF3] rounded-sm hover:bg-white/10 transition-colors disabled:opacity-40 whitespace-nowrap"
                >
                  加入
                </button>
              </form>
            </div>

            {errorMessage && (
              <p className="text-xs text-[#E14949] pt-1">{errorMessage}</p>
            )}
          </div>
        ) : (
          <div className="py-6 space-y-6">
            <div className="flex items-center justify-between gap-4 pb-5 border-b border-white/10">
              <div>
                <div className="text-xs text-[#8A99AC]">房间号</div>
                <div className="mt-1 font-mono text-3xl font-semibold tracking-[0.22em] text-[#E6EDF3] tabular-nums">
                  {roomCode}
                </div>
              </div>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs border border-white/20 rounded-sm text-[#E6EDF3] hover:bg-white/10 transition-colors whitespace-nowrap"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? '已复制' : '复制房间号'}</span>
              </button>
            </div>

            <div className="space-y-3 text-sm">
              <div className="flex items-center justify-between py-2 border-b border-white/8">
                <span className="text-[#CBD5E1]">
                  P1 林默（人类调查员）{myRole === 'p1' ? ' · 你' : ''}
                </span>
                <span
                  className={`inline-flex items-center gap-2 text-xs ${
                    p1Connected ? 'text-[#4FD1C5]' : 'text-[#6B7A90]'
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      p1Connected ? 'bg-[#4FD1C5]' : 'bg-[#4E5C70]'
                    }`}
                  />
                  {p1Connected ? '已接入' : '等待中'}
                </span>
              </div>
              <div className="flex items-center justify-between py-2">
                <span className="text-[#CBD5E1]">
                  P2 零号（共生AI）{myRole === 'p2' ? ' · 你' : ''}
                </span>
                <span
                  className={`inline-flex items-center gap-2 text-xs ${
                    p2Connected ? 'text-[#A78BFA]' : 'text-[#6B7A90]'
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      p2Connected ? 'bg-[#A78BFA]' : 'bg-[#4E5C70]'
                    }`}
                  />
                  {p2Connected ? '已接入' : '等待好友加入'}
                </span>
              </div>
            </div>

            {errorMessage && <p className="text-xs text-[#E14949]">{errorMessage}</p>}

            <div className="flex items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={onLeaveRoom}
                className="px-4 py-2 text-sm text-[#9AA8BA] hover:text-[#E14949] transition-colors"
              >
                离开房间
              </button>
              {myRole === 'p1' ? (
                <button
                  type="button"
                  onClick={onStartMatch}
                  disabled={!p2Connected}
                  className="px-6 py-2 text-sm font-medium bg-[#E6EDF3] text-[#080B0F] rounded-sm hover:bg-white transition-colors disabled:opacity-40"
                >
                  {p2Connected ? '开始联机剧情' : '等待 P2 加入'}
                </button>
              ) : (
                <span className="text-xs text-[#8A99AC]">等待房主 P1 开始游戏…</span>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
