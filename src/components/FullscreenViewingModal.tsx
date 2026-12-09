import {Download, Volume2, VolumeX, X} from 'lucide-react';
import React, {useEffect, useRef, useState} from 'react';
import {
  drawDriftingPetals,
  renderGardenCanvas,
  type DriftingPetal,
} from '../canvas/watercolorRenderer';
import {PASTEL_COLORS} from '../data/palette';
import type {FlowerItem, SoundType} from '../types/garden';

interface FullscreenViewingModalProps {
  isOpen: boolean;
  flowers: FlowerItem[];
  dateLabel: string;
  note?: string;
  soundType: SoundType;
  onToggleSound: () => void;
  onExportPng: () => void;
  onClose: () => void;
}

export const FullscreenViewingModal: React.FC<FullscreenViewingModalProps> = ({
  isOpen,
  flowers,
  dateLabel,
  note,
  soundType,
  onToggleSound,
  onExportPng,
  onClose,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [controlsVisible, setControlsVisible] = useState(true);

  // Gracefully request native fullscreen when possible, and clean up on exit
  useEffect(() => {
    if (!isOpen) return;
    setControlsVisible(true);

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);

    const el = containerRef.current;
    if (el && el.requestFullscreen) {
      el.requestFullscreen().catch(() => {
        // Fallback overlay works identically in iframe or iOS Safari
      });
    }

    return () => {
      window.removeEventListener('keydown', handleKey);
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reduced = mq.matches;
    const onMq = (e: MediaQueryListEvent) => {
      reduced = e.matches;
    };
    mq.addEventListener('change', onMq);

    let width = window.innerWidth;
    let height = window.innerHeight;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      const ctx = canvas.getContext('2d');
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    // Gentle floating translucent watercolor petals
    const paletteHexes = PASTEL_COLORS.slice(0, 7).map((c) => c.base);
    const petals: DriftingPetal[] = Array.from({length: 14}, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: 0.18 + Math.random() * 0.25,
      vy: 0.24 + Math.random() * 0.34,
      size: 6 + Math.random() * 6,
      angle: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.015,
      color: paletteHexes[i % paletteHexes.length],
      alpha: 0.22 + Math.random() * 0.26,
      phase: Math.random() * Math.PI * 2,
    }));

    let rafId = 0;
    const tick = () => {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        const now = Date.now();
        renderGardenCanvas(ctx, width, height, flowers, {
          now,
          swayIntensity: 1.55,
          reducedMotion: reduced,
          skipAnimation: true,
        });

        if (!reduced) {
          for (const p of petals) {
            p.x += p.vx + Math.sin(now * 0.001 + p.phase) * 0.28;
            p.y += p.vy;
            p.angle += p.spin;
            if (p.y > height + 24) {
              p.y = -20;
              p.x = Math.random() * width;
            }
            if (p.x > width + 24) {
              p.x = -20;
            }
          }
          drawDriftingPetals(ctx, petals);
        }
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      mq.removeEventListener('change', onMq);
    };
  }, [isOpen, flowers]);

  if (!isOpen) return null;

  return (
    <div
      ref={containerRef}
      role="dialog"
      aria-modal="true"
      aria-label="전체 화면 감상 모드"
      className="fixed inset-0 z-50 bg-[#FAF7F2] select-none"
    >
      <canvas
        ref={canvasRef}
        onClick={() => setControlsVisible((v) => !v)}
        className="block w-full h-full cursor-pointer"
      />

      {/* Quiet top bar controls */}
      <div
        className={`fixed top-0 left-0 right-0 pt-safe px-4 sm:px-8 py-4 flex items-center justify-between transition-opacity duration-300 ${
          controlsVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        <div className="bg-[#FFFDF9]/85 backdrop-blur-md border border-[#EAE2D7] rounded-2xl px-4 py-2 text-xs sm:text-sm text-[#5E544D]">
          <span className="font-editorial font-bold text-[#3A332E]">꽃자리</span>
          <span className="mx-2 text-[#B8ABA0]" aria-hidden="true">
            ·
          </span>
          <span>{dateLabel}</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundType === 'off' ? '잔잔한 소리 켜기' : '소리 끄기'}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-2xl bg-[#FFFDF9]/88 backdrop-blur-md border border-[#EAE2D7] text-[#4C433D] hover:bg-[#FFFDF9] transition-colors"
          >
            {soundType === 'off' ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5 text-[#B56576]" />}
          </button>

          <button
            type="button"
            onClick={onExportPng}
            aria-label="고화질 이미지 저장"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-2xl bg-[#FFFDF9]/88 backdrop-blur-md border border-[#EAE2D7] text-[#4C433D] hover:bg-[#FFFDF9] transition-colors"
          >
            <Download className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="감상 모드 닫기"
            className="min-h-[44px] px-4 flex items-center gap-1.5 rounded-2xl bg-[#3A332E] text-[#FAF7F2] text-sm font-medium hover:bg-[#2B2521] transition-colors whitespace-nowrap shrink-0"
          >
            <X className="w-4 h-4" />
            <span>돌아가기</span>
          </button>
        </div>
      </div>

      {/* Serene bottom poetic caption */}
      <div
        className={`fixed bottom-0 left-0 right-0 pb-safe px-6 py-6 pointer-events-none flex flex-col items-center text-center transition-opacity duration-500 ${
          controlsVisible ? 'opacity-100' : 'opacity-65'
        }`}
      >
        <div className="max-w-md rounded-2xl bg-[#FAF7F2]/75 backdrop-blur-sm px-5 py-3">
          <p className="font-editorial text-base sm:text-lg text-[#3A332E] text-balance">
            {note?.trim() || '마음이 머문 자리에 꽃이 피어납니다.'}
          </p>
          <p className="mt-1 text-xs text-[#72675F]">
            화면을 가볍게 터치하면 메뉴를 숨기거나 다시 볼 수 있어요
          </p>
        </div>
      </div>
    </div>
  );
};
