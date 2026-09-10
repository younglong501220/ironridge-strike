import { useEffect, useRef, useState, useCallback } from 'react';
import { GameCanvas } from './components/GameCanvas';
import { VirtualControls } from './components/VirtualControls';
import { soundManager } from './audio';
import { WeaponType } from './types';
import { 
  Gamepad2, 
  Volume2, 
  VolumeX, 
  Tv, 
  Crosshair, 
  Sparkles, 
  Trophy, 
  Heart, 
  Zap, 
  HelpCircle,
  X
} from 'lucide-react';

export default function App() {
  const keysRef = useRef<Record<string, boolean>>({});
  const [isPaused, setIsPaused] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [crtFilter, setCrtFilter] = useState(false);
  const [isAutoFire, setIsAutoFire] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [gameOver, setGameOver] = useState(false);

  const [stats, setStats] = useState({
    score: 0,
    highScore: 0,
    lives: 3,
    weapon: 'NORMAL' as WeaponType,
  });

  // Handle global keyboard inputs
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Audio activation on first interaction
      soundManager.init();

      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
      }

      if (e.code === 'KeyP') {
        setIsPaused((prev) => !prev);
        return;
      }

      if (e.code === 'KeyM') {
        const nextMuted = soundManager.toggleMute();
        setIsMuted(nextMuted);
        return;
      }

      keysRef.current[e.code] = true;
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  // Handle Virtual Controls down/up
  const handleVirtualButtonDown = useCallback((code: string) => {
    soundManager.init();
    keysRef.current[code] = true;
  }, []);

  const handleVirtualButtonUp = useCallback((code: string) => {
    keysRef.current[code] = false;
  }, []);

  // Handle Auto-fire loop when enabled
  useEffect(() => {
    if (!isAutoFire) {
      keysRef.current['AutoFire'] = false;
      return;
    }
    const interval = setInterval(() => {
      if (!isPaused && !gameOver) {
        keysRef.current['AutoFire'] = true;
        setTimeout(() => {
          keysRef.current['AutoFire'] = false;
        }, 35);
      }
    }, 120);
    return () => clearInterval(interval);
  }, [isAutoFire, isPaused, gameOver]);

  const togglePause = useCallback(() => {
    setIsPaused((prev) => !prev);
  }, []);

  const toggleMute = useCallback(() => {
    const nextMuted = soundManager.toggleMute();
    setIsMuted(nextMuted);
  }, []);

  const toggleFullscreen = useCallback(() => {
    const container = document.getElementById('game-canvas-wrapper');
    if (!container) return;
    if (!document.fullscreenElement) {
      container.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  }, []);

  const handleRestart = useCallback(() => {
    keysRef.current['KeyR'] = true;
    setTimeout(() => {
      keysRef.current['KeyR'] = false;
    }, 100);
  }, []);

  const handleStatsUpdate = useCallback(
    (score: number, lives: number, weapon: WeaponType, highScore: number) => {
      setStats({ score, lives, weapon, highScore });
    },
    []
  );

  return (
    <div className="min-h-screen bg-[#0a0d14] text-zinc-100 flex flex-col items-center justify-start py-4 px-2 sm:px-4 font-sans selection:bg-red-500 selection:text-white">
      {/* Top Header Bar */}
      <header className="w-full max-w-4xl flex flex-col items-center mb-3">
        <div className="flex items-center justify-between w-full mb-1">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center justify-center p-1.5 rounded-md bg-red-600/20 text-red-500 border border-red-500/30">
              <Gamepad2 size={20} />
            </span>
            <div>
              <h1 className="text-xl sm:text-2xl font-black tracking-wider uppercase bg-gradient-to-r from-red-500 via-amber-400 to-red-500 bg-clip-text text-transparent font-mono">
                CONTRA 迷你魂斗羅
              </h1>
              <p className="text-[11px] text-zinc-400 font-mono hidden sm:block">
                8-Bit NES Style Side-Scrolling Arcade Shooter
              </p>
            </div>
          </div>

          {/* Quick Action Badges */}
          <div className="flex items-center gap-1.5">
            <button
              id="crt-toggle"
              onClick={() => setCrtFilter((v) => !v)}
              className={`px-2.5 py-1.5 rounded border text-xs font-mono flex items-center gap-1 transition cursor-pointer ${
                crtFilter
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50'
                  : 'bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-zinc-200'
              }`}
              title="切換復古 CRT 掃描線特效"
            >
              <Tv size={14} />
              <span className="hidden sm:inline">CRT濾鏡</span>
            </button>

            <button
              id="help-modal-toggle"
              onClick={() => setShowHelp(true)}
              className="p-1.5 sm:px-2.5 sm:py-1.5 rounded border border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200 text-xs font-mono flex items-center gap-1 cursor-pointer transition"
              title="玩法與操作說明"
            >
              <HelpCircle size={14} />
              <span className="hidden sm:inline">操作說明</span>
            </button>
          </div>
        </div>

        {/* Arcade Status Bar */}
        <div className="w-full grid grid-cols-4 gap-2 bg-zinc-900/90 border border-zinc-800 rounded-lg p-2 font-mono text-xs shadow-inner">
          <div className="flex items-center gap-1.5 pl-1">
            <Crosshair size={14} className="text-amber-400 shrink-0" />
            <div className="truncate">
              <span className="text-zinc-500 block text-[10px]">SCORE</span>
              <span className="font-bold text-amber-400">{stats.score.toString().padStart(6, '0')}</span>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <Trophy size={14} className="text-yellow-500 shrink-0" />
            <div className="truncate">
              <span className="text-zinc-500 block text-[10px]">BEST</span>
              <span className="font-bold text-yellow-500">{stats.highScore.toString().padStart(6, '0')}</span>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <Heart size={14} className="text-red-500 shrink-0" />
            <div className="truncate">
              <span className="text-zinc-500 block text-[10px]">LIVES</span>
              <div className="flex items-center gap-0.5">
                {Array.from({ length: Math.max(0, stats.lives) }).map((_, i) => (
                  <span key={i} className="inline-block w-2.5 h-3 bg-red-500 rounded-[1px]" />
                ))}
                {stats.lives === 0 && <span className="text-red-500 font-bold">LAST</span>}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <Zap size={14} className="text-cyan-400 shrink-0" />
            <div className="truncate">
              <span className="text-zinc-500 block text-[10px]">WEAPON</span>
              <span
                className={`font-bold px-1.5 py-0.5 rounded text-[11px] ${
                  stats.weapon === 'SPREAD'
                    ? 'bg-red-600/30 text-red-400 border border-red-500/40 animate-pulse'
                    : 'bg-amber-600/20 text-amber-300'
                }`}
              >
                {stats.weapon === 'SPREAD' ? 'S - 散彈槍' : 'R - 步槍'}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Canvas Area */}
      <main className="w-full max-w-4xl flex flex-col items-center">
        <GameCanvas
          keysRef={keysRef}
          isPaused={isPaused}
          onStatsUpdate={handleStatsUpdate}
          onGameOverChange={setGameOver}
          crtFilter={crtFilter}
        />

        {/* Virtual Gamepad & Action Buttons */}
        <VirtualControls
          onButtonDown={handleVirtualButtonDown}
          onButtonUp={handleVirtualButtonUp}
          isPaused={isPaused}
          onTogglePause={togglePause}
          isMuted={isMuted}
          onToggleMute={toggleMute}
          onToggleFullscreen={toggleFullscreen}
          onRestart={handleRestart}
          gameOver={gameOver}
          isAutoFire={isAutoFire}
          onToggleAutoFire={() => setIsAutoFire((v) => !v)}
        />
      </main>

      {/* Retro Feature Tags */}
      <footer className="w-full max-w-4xl mt-3 flex flex-wrap items-center justify-center gap-2 text-xs font-mono text-zinc-500 pb-6">
        <span className="flex items-center gap-1 bg-zinc-900 border border-zinc-800 px-2.5 py-1 rounded-full">
          <Sparkles size={12} className="text-amber-400" /> 八方向瞄準射擊
        </span>
        <span className="flex items-center gap-1 bg-zinc-900 border border-zinc-800 px-2.5 py-1 rounded-full">
          <Sparkles size={12} className="text-red-400" /> S 散彈槍強化膠囊
        </span>
        <span className="flex items-center gap-1 bg-zinc-900 border border-zinc-800 px-2.5 py-1 rounded-full">
          <Sparkles size={12} className="text-cyan-400" /> Web Audio 合成音效
        </span>
        <span className="flex items-center gap-1 bg-zinc-900 border border-zinc-800 px-2.5 py-1 rounded-full">
          <Sparkles size={12} className="text-emerald-400" /> 經典比爾·雷澤造型
        </span>
      </footer>

      {/* Instructions Modal */}
      {showHelp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs">
          <div className="bg-zinc-900 border border-zinc-700 rounded-xl max-w-md w-full p-5 shadow-2xl relative font-mono text-zinc-300">
            <button
              onClick={() => setShowHelp(false)}
              className="absolute top-4 right-4 text-zinc-400 hover:text-white p-1 rounded hover:bg-zinc-800 cursor-pointer"
            >
              <X size={18} />
            </button>

            <div className="flex items-center gap-2 text-red-500 mb-3">
              <Gamepad2 size={22} />
              <h2 className="text-lg font-bold">遊戲操作指南</h2>
            </div>

            <div className="space-y-3 text-xs leading-relaxed">
              <div className="bg-zinc-950 p-3 rounded-lg border border-zinc-800">
                <p className="font-semibold text-amber-400 mb-2">鍵盤按鍵對應：</p>
                <ul className="space-y-1 text-zinc-300">
                  <li>
                    <span className="text-red-400 font-bold">左右移動：</span>
                    <kbd className="bg-zinc-800 px-1.5 py-0.5 rounded">A</kbd> / <kbd className="bg-zinc-800 px-1.5 py-0.5 rounded">D</kbd> 或 <kbd className="bg-zinc-800 px-1.5 py-0.5 rounded">←</kbd> / <kbd className="bg-zinc-800 px-1.5 py-0.5 rounded">→</kbd>
                  </li>
                  <li>
                    <span className="text-red-400 font-bold">向上瞄準：</span>
                    <kbd className="bg-zinc-800 px-1.5 py-0.5 rounded">W</kbd> 或 <kbd className="bg-zinc-800 px-1.5 py-0.5 rounded">↑</kbd>（可配合左右鍵進行斜上射擊）
                  </li>
                  <li>
                    <span className="text-red-400 font-bold">蹲下：</span>
                    <kbd className="bg-zinc-800 px-1.5 py-0.5 rounded">S</kbd> 或 <kbd className="bg-zinc-800 px-1.5 py-0.5 rounded">↓</kbd>
                  </li>
                  <li>
                    <span className="text-red-400 font-bold">跳躍：</span>
                    <kbd className="bg-zinc-800 px-1.5 py-0.5 rounded">K</kbd> 或 <kbd className="bg-zinc-800 px-1.5 py-0.5 rounded">Space (空白鍵)</kbd>
                  </li>
                  <li>
                    <span className="text-red-400 font-bold">開火射擊：</span>
                    <kbd className="bg-zinc-800 px-1.5 py-0.5 rounded">J</kbd> 或 <kbd className="bg-zinc-800 px-1.5 py-0.5 rounded">X</kbd>
                  </li>
                  <li>
                    <span className="text-red-400 font-bold">暫停 / 繼續：</span>
                    <kbd className="bg-zinc-800 px-1.5 py-0.5 rounded">P</kbd>
                  </li>
                  <li>
                    <span className="text-red-400 font-bold">靜音切換：</span>
                    <kbd className="bg-zinc-800 px-1.5 py-0.5 rounded">M</kbd>
                  </li>
                  <li>
                    <span className="text-red-400 font-bold">重新開始：</span>
                    陣亡後按 <kbd className="bg-zinc-800 px-1.5 py-0.5 rounded">R</kbd>
                  </li>
                </ul>
              </div>

              <div className="bg-zinc-950 p-3 rounded-lg border border-zinc-800">
                <p className="font-semibold text-amber-400 mb-1">武器與道具小提示：</p>
                <p className="text-zinc-400">
                  空中會定期飛過紅色飛行膠囊，擊毀後會掉落經典的「<span className="text-red-400 font-bold">S</span>」散彈槍徽章。拾取後可發射五向擴散重型子彈，火力大幅提升！
                </p>
              </div>
            </div>

            <button
              onClick={() => setShowHelp(false)}
              className="mt-4 w-full py-2 bg-red-600 hover:bg-red-500 active:scale-98 text-white rounded-lg font-bold text-xs transition cursor-pointer"
            >
              進入戰鬥
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
