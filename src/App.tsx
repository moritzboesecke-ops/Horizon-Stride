import { useEffect, useRef, useState } from 'react';
import { RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { HorizonStrideEngine } from './game/engine';
import { BIOMES, HudSnapshot } from './game/types';

const INITIAL_HUD: HudSnapshot = {
  distance: 0,
  bestDistance: 0,
  newBest: false,
  biome: 'ICE',
  biomeProgress: 0,
  lap: 1,
  speedKmh: 0,
  phase: 'ready',
  deathReason: null,
  isRunningHeld: false,
  muted: false,
  biomeBanner: null,
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const speedLinesRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<HorizonStrideEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [webglError, setWebglError] = useState(false);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    try {
      const engine = new HorizonStrideEngine(mount, speedLinesRef.current, (snapshot) => {
        setHud(snapshot);
      });
      engineRef.current = engine;
    } catch {
      setWebglError(true);
    }

    return () => {
      if (engineRef.current) {
        engineRef.current.dispose();
        engineRef.current = null;
      }
    };
  }, []);

  const biomeMeta = BIOMES[hud.biome];

  if (webglError) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-[#091830] text-white p-6">
        <div className="max-w-sm text-center space-y-3">
          <h1 className="font-display text-2xl font-bold tracking-tight">Horizon Stride</h1>
          <p className="text-sm text-slate-300">
            WebGL is unavailable in this browser. Enable hardware acceleration or switch browsers to play.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#091830]">
      {/* Isolated WebGL Canvas Mount */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {/* Lightweight Speed-Lines Overlay Canvas (non-interactive) */}
      <canvas
        ref={speedLinesRef}
        className="pointer-events-none absolute inset-0 w-full h-full"
        aria-hidden="true"
      />

      {/* Minimal Arcade HUD (zero center occlusion, no backdrop-filter over WebGL) */}
      <header className="pointer-events-none absolute top-0 left-0 right-0 z-10 flex items-start justify-between px-5 pt-4 sm:px-7 sm:pt-6">
        {/* Top-Left: Distance & Best */}
        <div className="flex flex-col">
          <div className="flex items-baseline gap-1.5 hud-text-shadow">
            <span className="font-display text-4xl sm:text-5xl font-extrabold leading-none tracking-tight tabular-nums text-white">
              {hud.distance}
            </span>
            <span className="font-display text-base sm:text-lg font-semibold text-white/80">m</span>
          </div>
          <div className="mt-1 flex items-center gap-2 text-xs font-medium tracking-wide text-white/80 tabular-nums hud-text-shadow">
            <span>Best {hud.bestDistance} m</span>
            {hud.lap > 1 && (
              <>
                <span aria-hidden="true">·</span>
                <span style={{ color: biomeMeta.accentHex }}>Lap {hud.lap}</span>
              </>
            )}
            {hud.speedKmh > 0 && hud.phase === 'running' && (
              <>
                <span aria-hidden="true">·</span>
                <span>{hud.speedKmh} km/h</span>
              </>
            )}
          </div>
        </div>

        {/* Top-Right: Current Biome Badge + Next-Biome Bar + Mute */}
        <div className="flex items-center gap-3">
          <div
            className="flex flex-col items-end rounded-lg px-3.5 py-2 transition-shadow duration-300"
            style={{
              backgroundColor: 'rgba(8, 12, 22, 0.62)',
              border:
                hud.biome === 'TOKYO'
                  ? '1px solid rgba(0, 240, 255, 0.55)'
                  : hud.biome === 'VENICE'
                    ? '1px solid rgba(245, 184, 65, 0.58)'
                    : '1px solid rgba(255,255,255,0.14)',
              boxShadow:
                hud.biome === 'TOKYO'
                  ? '0 0 18px rgba(0, 240, 255, 0.28), 0 0 32px rgba(255, 46, 147, 0.2)'
                  : hud.biome === 'VENICE'
                    ? '0 0 18px rgba(245, 184, 65, 0.26), 0 0 28px rgba(45, 200, 188, 0.22)'
                    : 'none',
            }}
          >
            <div className="flex items-center gap-2">
              <span
                className="font-display text-sm sm:text-base font-bold tracking-wider"
                style={{
                  color: biomeMeta.accentHex,
                  textShadow:
                    hud.biome === 'TOKYO'
                      ? '0 0 10px rgba(0, 240, 255, 0.9), 0 0 22px rgba(255, 46, 147, 0.65)'
                      : hud.biome === 'VENICE'
                        ? '0 0 10px rgba(245, 184, 65, 0.75), 0 0 20px rgba(45, 200, 188, 0.45)'
                        : 'none',
                }}
              >
                {biomeMeta.label}
              </span>
            </div>
            <div className="mt-1.5 h-[3px] w-24 overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full transition-[width] duration-100 ease-linear"
                style={{
                  width: `${Math.round(hud.biomeProgress * 100)}%`,
                  background:
                    hud.biome === 'TOKYO'
                      ? 'linear-gradient(90deg, #00f0ff 0%, #ff2e93 100%)'
                      : hud.biome === 'VENICE'
                        ? 'linear-gradient(90deg, #f5b841 0%, #2dc8bc 100%)'
                        : biomeMeta.accentHex,
                  boxShadow:
                    hud.biome === 'TOKYO'
                      ? '0 0 8px rgba(0, 240, 255, 0.8)'
                      : hud.biome === 'VENICE'
                        ? '0 0 8px rgba(45, 200, 188, 0.7)'
                        : 'none',
                }}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() => engineRef.current?.toggleMute()}
            aria-label={hud.muted ? 'Unmute audio' : 'Mute audio'}
            className="pointer-events-auto flex h-10 w-10 items-center justify-center rounded-lg text-white/90 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-white/80 cursor-pointer"
            style={{ backgroundColor: 'rgba(8, 12, 22, 0.56)', border: '1px solid rgba(255,255,255,0.14)' }}
          >
            {hud.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {/* Biome Transition Announcement Banner (brief, top-center, unobtrusive) */}
      {hud.biomeBanner && (
        <div
          key={hud.biomeBanner.seq}
          className="pointer-events-none absolute top-20 left-1/2 z-10 animate-biome-banner text-center hud-text-shadow"
        >
          <div
            className="font-display text-2xl sm:text-3xl font-extrabold tracking-widest"
            style={{
              color: BIOMES[hud.biomeBanner.id].accentHex,
              textShadow:
                hud.biomeBanner.id === 'TOKYO'
                  ? '0 0 16px rgba(0, 240, 255, 0.95), 0 0 34px rgba(255, 46, 147, 0.85)'
                  : hud.biomeBanner.id === 'VENICE'
                    ? '0 0 14px rgba(245, 184, 65, 0.88), 0 0 28px rgba(45, 200, 188, 0.65)'
                    : undefined,
            }}
          >
            {BIOMES[hud.biomeBanner.id].label}
          </div>
          <div className="text-xs font-medium tracking-wider text-white/90">
            {hud.biomeBanner.subtitle}
          </div>
        </div>
      )}

      {/* Subtle Idle Prompt at Start (disappears immediately when running) */}
      {hud.phase === 'ready' && (
        <div className="pointer-events-none absolute bottom-16 left-1/2 z-10 -translate-x-1/2 text-center hud-text-shadow">
          <p className="font-display text-sm sm:text-base font-semibold tracking-wider text-white/95 whitespace-nowrap">
            Hold W to run · Space to jump
          </p>
        </div>
      )}

      {/* Minimal Crash Overlay (no auto-restart — waits for F key or button) */}
      {hud.phase === 'dead' && (
        <div className="pointer-events-auto absolute inset-0 z-20 flex items-center justify-center px-4">
          <div
            className="animate-crash-reveal w-full max-w-xs rounded-xl p-6 text-center text-white"
            style={{
              backgroundColor: 'rgba(9, 13, 24, 0.86)',
              border: '1px solid rgba(255, 255, 255, 0.16)',
              boxShadow: '0 24px 64px rgba(0, 0, 0, 0.55)',
            }}
          >
            <div className="text-xs font-semibold tracking-wider text-white/65">
              {hud.deathReason === 'gap' ? 'Fell in gap' : 'Crashed'} · {biomeMeta.label}
            </div>
            <div className="mt-2 font-display text-5xl font-extrabold leading-none tabular-nums">
              {hud.distance}
              <span className="ml-1 text-xl font-semibold text-white/70">m</span>
            </div>
            <div className="mt-2 text-xs font-medium tabular-nums text-white/75">
              {hud.newBest ? (
                <span style={{ color: biomeMeta.accentHex }}>New best distance</span>
              ) : (
                <span>Best {hud.bestDistance} m</span>
              )}
            </div>
            <button
              type="button"
              onClick={() => engineRef.current?.restart()}
              className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg px-5 py-2.5 font-display text-sm font-bold tracking-wider text-[#08101c] transition-transform active:scale-[0.98] cursor-pointer"
              style={{ backgroundColor: biomeMeta.accentHex }}
            >
              <RotateCcw className="h-4 w-4" />
              <span>Restart (F)</span>
            </button>
          </div>
        </div>
      )}

      {/* Subtle Bottom Key Hint */}
      <footer className="pointer-events-none absolute bottom-4 left-1/2 z-10 -translate-x-1/2">
        <div
          className="whitespace-nowrap rounded-md px-3 py-1 text-[11px] font-medium tracking-wide text-white/80"
          style={{ backgroundColor: 'rgba(8, 12, 22, 0.42)' }}
        >
          W: Run | SPACE: Jump | F: Restart
        </div>
      </footer>

      {/* Mobile Touch Controls (hidden on desktop md+) */}
      {hud.phase !== 'dead' && (
        <div className="pointer-events-none absolute bottom-12 left-0 right-0 z-10 flex items-center justify-between px-5 md:hidden">
          <button
            type="button"
            onPointerDown={() => engineRef.current?.setTouchRun(true)}
            onPointerUp={() => engineRef.current?.setTouchRun(false)}
            onPointerCancel={() => engineRef.current?.setTouchRun(false)}
            onPointerLeave={() => engineRef.current?.setTouchRun(false)}
            className="pointer-events-auto flex h-12 min-w-[88px] items-center justify-center rounded-lg px-4 font-display text-xs font-bold tracking-wider text-white active:scale-95"
            style={{ backgroundColor: 'rgba(8, 12, 22, 0.62)', border: '1px solid rgba(255,255,255,0.2)' }}
          >
            HOLD RUN
          </button>
          <button
            type="button"
            onPointerDown={() => engineRef.current?.triggerTouchJump()}
            className="pointer-events-auto flex h-12 min-w-[88px] items-center justify-center rounded-lg px-4 font-display text-xs font-bold tracking-wider text-[#08101c] active:scale-95"
            style={{ backgroundColor: biomeMeta.accentHex }}
          >
            JUMP
          </button>
        </div>
      )}
    </div>
  );
}
