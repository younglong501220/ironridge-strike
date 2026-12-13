import React from 'react';
import { RotateCcw, Volume2, VolumeX, Maximize2, Pause, Play } from 'lucide-react';

interface VirtualControlsProps {
  onButtonDown: (code: string) => void;
  onButtonUp: (code: string) => void;
  isPaused: boolean;
  onTogglePause: () => void;
  isMuted: boolean;
  onToggleMute: () => void;
  onToggleFullscreen: () => void;
  onRestart: () => void;
  gameOver: boolean;
  isAutoFire: boolean;
  onToggleAutoFire: () => void;
}

export const VirtualControls: React.FC<VirtualControlsProps> = ({
  onButtonDown,
  onButtonUp,
  isPaused,
  onTogglePause,
  isMuted,
  onToggleMute,
  onToggleFullscreen,
  onRestart,
  gameOver,
  isAutoFire,
  onToggleAutoFire,
}) => {
  const createTouchHandler = (code: string) => ({
    onTouchStart: (e: React.TouchEvent) => {
      e.preventDefault();
      onButtonDown(code);
    },
    onTouchEnd: (e: React.TouchEvent) => {
      e.preventDefault();
      onButtonUp(code);
    },
    onMouseDown: (e: React.MouseEvent) => {
      e.preventDefault();
      onButtonDown(code);
    },
    onMouseUp: (e: React.MouseEvent) => {
      e.preventDefault();
      onButtonUp(code);
    },
    onMouseLeave: () => {
      onButtonUp(code);
    },
  });

  return (
    <div id="virtual-gamepad" className="w-full max-w-4xl px-2 py-3 select-none">
      {/* Top quick utility bar */}
      <div className="flex items-center justify-between gap-2 mb-3 bg-zinc-900/90 border border-zinc-800 rounded-lg px-3 py-2 text-xs">
        <div className="flex items-center gap-2">
          <button
            id="toggle-pause-btn"
            onClick={onTogglePause}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700 transition active:scale-95 cursor-pointer font-mono"
            title="暫停遊戲 (P)"
          >
            {isPaused ? <Play size={14} className="text-emerald-400" /> : <Pause size={14} className="text-amber-400" />}
            <span>{isPaused ? '繼續' : '暫停'}</span>
          </button>

          <button
            id="toggle-mute-btn"
            onClick={onToggleMute}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700 transition active:scale-95 cursor-pointer font-mono"
            title="切換音效 (M)"
          >
            {isMuted ? <VolumeX size={14} className="text-red-400" /> : <Volume2 size={14} className="text-emerald-400" />}
            <span>{isMuted ? '靜音' : '音效'}</span>
          </button>

          <button
            id="toggle-autofire-btn"
            onClick={onToggleAutoFire}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded border transition active:scale-95 cursor-pointer font-mono ${
              isAutoFire ? 'bg-amber-600/30 border-amber-500 text-amber-300 font-bold' : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-400 border-zinc-700'
            }`}
            title="連發開關"
          >
            <span>連射: {isAutoFire ? 'ON' : 'OFF'}</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          {gameOver && (
            <button
              id="gameover-restart-btn"
              onClick={onRestart}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-red-600 hover:bg-red-500 text-white font-bold transition active:scale-95 cursor-pointer animate-pulse font-mono shadow-md shadow-red-900/40"
            >
              <RotateCcw size={14} />
              <span>重新開始 (R)</span>
            </button>
          )}

          <button
            id="toggle-fullscreen-btn"
            onClick={onToggleFullscreen}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border border-zinc-700 transition active:scale-95 cursor-pointer font-mono"
            title="全螢幕"
          >
            <Maximize2 size={14} />
            <span className="hidden sm:inline">全螢幕</span>
          </button>
        </div>
      </div>

      {/* Touch/Mouse On-Screen Controller (Visible on touch/small screens or expandable) */}
      <div data-lf="controls" className="grid grid-cols-2 gap-4 bg-zinc-950/80 border border-zinc-800/80 rounded-xl p-3 sm:p-4 shadow-xl">
        {/* D-Pad (Left side) */}
        <div className="flex flex-col items-center justify-center">
          <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-400 mb-2 font-semibold">
            十字方向鍵 (D-PAD)
          </div>
          <div className="relative w-36 h-36 sm:w-40 sm:h-40 flex items-center justify-center">
            {/* Center cross body */}
            <div className="absolute w-12 h-36 sm:w-14 sm:h-40 bg-zinc-800/90 rounded-md border border-zinc-700 pointer-events-none" />
            <div className="absolute w-36 h-12 sm:w-40 sm:h-14 bg-zinc-800/90 rounded-md border border-zinc-700 pointer-events-none" />

            {/* UP */}
            <button
              id="pad-up"
              {...createTouchHandler('ArrowUp')}
              className="absolute top-0 w-12 sm:w-14 h-12 sm:h-14 bg-zinc-700 hover:bg-zinc-600 active:bg-red-700 text-zinc-200 font-black rounded-t-md flex items-center justify-center border-t border-x border-zinc-600 shadow cursor-pointer transition active:scale-95"
              aria-label="Up"
            >
              ▲
            </button>

            {/* DOWN */}
            <button
              id="pad-down"
              {...createTouchHandler('ArrowDown')}
              className="absolute bottom-0 w-12 sm:w-14 h-12 sm:h-14 bg-zinc-700 hover:bg-zinc-600 active:bg-red-700 text-zinc-200 font-black rounded-b-md flex items-center justify-center border-b border-x border-zinc-600 shadow cursor-pointer transition active:scale-95"
              aria-label="Down"
            >
              ▼
            </button>

            {/* LEFT */}
            <button
              id="pad-left"
              {...createTouchHandler('ArrowLeft')}
              className="absolute left-0 w-12 sm:w-14 h-12 sm:h-14 bg-zinc-700 hover:bg-zinc-600 active:bg-red-700 text-zinc-200 font-black rounded-l-md flex items-center justify-center border-l border-y border-zinc-600 shadow cursor-pointer transition active:scale-95"
              aria-label="Left"
            >
              ◀
            </button>

            {/* RIGHT */}
            <button
              id="pad-right"
              {...createTouchHandler('ArrowRight')}
              className="absolute right-0 w-12 sm:w-14 h-12 sm:h-14 bg-zinc-700 hover:bg-zinc-600 active:bg-red-700 text-zinc-200 font-black rounded-r-md flex items-center justify-center border-r border-y border-zinc-600 shadow cursor-pointer transition active:scale-95"
              aria-label="Right"
            >
              ▶
            </button>

            {/* Center disc */}
            <div className="w-8 h-8 rounded-full bg-zinc-900 border border-zinc-700/80 z-10 flex items-center justify-center pointer-events-none">
              <div className="w-2.5 h-2.5 rounded-full bg-zinc-700" />
            </div>
          </div>
        </div>

        {/* Action Buttons (Right side: Jump & Fire) */}
        <div className="flex flex-col items-center justify-center">
          <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-400 mb-2 font-semibold">
            動作鍵 (ACTIONS)
          </div>
          <div className="flex items-center justify-center gap-3 sm:gap-6 h-36 sm:h-40">
            {/* Fire Button (B style: J / X) */}
            <div className="flex flex-col items-center gap-1.5">
              <button
                id="btn-fire"
                {...createTouchHandler('KeyJ')}
                className="w-16 h-16 sm:w-18 sm:h-18 rounded-full bg-gradient-to-b from-red-500 to-red-700 hover:from-red-400 hover:to-red-600 active:from-red-700 active:to-red-900 text-white font-black text-lg border-2 border-red-400/80 shadow-lg shadow-red-900/50 flex flex-col items-center justify-center cursor-pointer transition transform active:scale-90"
              >
                <span>開火</span>
                <span className="text-[9px] opacity-75 font-mono">J / X</span>
              </button>
              <span className="text-[10px] font-mono text-zinc-400 font-medium">SHOOT</span>
            </div>

            {/* Jump Button (A style: K / Space) */}
            <div className="flex flex-col items-center gap-1.5 -translate-y-3">
              <button
                id="btn-jump"
                {...createTouchHandler('KeyK')}
                className="w-16 h-16 sm:w-18 sm:h-18 rounded-full bg-gradient-to-b from-amber-500 to-amber-700 hover:from-amber-400 hover:to-amber-600 active:from-amber-700 active:to-amber-900 text-zinc-950 font-black text-lg border-2 border-amber-300/80 shadow-lg shadow-amber-900/40 flex flex-col items-center justify-center cursor-pointer transition transform active:scale-90"
              >
                <span>跳躍</span>
                <span className="text-[9px] opacity-75 font-mono">K / 空白</span>
              </button>
              <span className="text-[10px] font-mono text-zinc-400 font-medium">JUMP</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
