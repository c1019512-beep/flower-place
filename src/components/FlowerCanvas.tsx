import React, {useCallback, useEffect, useRef, useState} from 'react';
import {renderGardenCanvas} from '../canvas/watercolorRenderer';
import {DENSITY_MAP} from '../data/palette';
import type {
  DensityLevel,
  FlowerItem,
  FlowerType,
  PastelColorId,
  ToolMode,
} from '../types/garden';

interface FlowerCanvasProps {
  flowers: FlowerItem[];
  selectedFlower: FlowerType;
  selectedColor: PastelColorId;
  density: DensityLevel;
  toolMode: ToolMode;
  onAddFlowers: (newFlowers: FlowerItem[]) => void;
  onEraseAt: (nx: number, ny: number, normalizedRadius: number) => void;
  onCanvasRatioChange?: (ratio: number) => void;
  className?: string;
}

function createUid(): string {
  return `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export const FlowerCanvas: React.FC<FlowerCanvasProps> = ({
  flowers,
  selectedFlower,
  selectedColor,
  density,
  toolMode,
  onAddFlowers,
  onEraseAt,
  onCanvasRatioChange,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const flowersRef = useRef<FlowerItem[]>(flowers);
  flowersRef.current = flowers;

  const isPointerDownRef = useRef(false);
  const lastPlantPosRef = useRef<{x: number; y: number} | null>(null);
  const sizeRef = useRef<{width: number; height: number}>({width: 600, height: 600});
  const [eraserCursor, setEraserCursor] = useState<{x: number; y: number; visible: boolean}>({
    x: 0,
    y: 0,
    visible: false,
  });

  // Check prefers-reduced-motion
  const reducedMotionRef = useRef(false);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    reducedMotionRef.current = mq.matches;
    const listener = (e: MediaQueryListEvent) => {
      reducedMotionRef.current = e.matches;
    };
    mq.addEventListener('change', listener);
    return () => mq.removeEventListener('change', listener);
  }, []);

  // Resize observer for crisp HiDPI rendering
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const updateSize = () => {
      const rect = container.getBoundingClientRect();
      const width = Math.max(200, Math.floor(rect.width));
      const height = Math.max(200, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);

      sizeRef.current = {width, height};
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      if (onCanvasRatioChange && height > 0) {
        onCanvasRatioChange(width / height);
      }
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(container);
    return () => observer.disconnect();
  }, [onCanvasRatioChange]);

  // Continuous gentle animation loop for bloom unfurling and delicate sway
  useEffect(() => {
    let rafId = 0;

    const draw = () => {
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const {width, height} = sizeRef.current;
          renderGardenCanvas(ctx, width, height, flowersRef.current, {
            now: Date.now(),
            swayIntensity: 0.65,
            reducedMotion: reducedMotionRef.current,
          });
        }
      }
      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const buildBloomBatch = useCallback(
    (px: number, py: number): FlowerItem[] => {
      const {width, height} = sizeRef.current;
      const spec = DENSITY_MAP[density];
      const [minS, maxS] = spec.scaleRange;
      const now = Date.now();
      const nx = Math.max(0.04, Math.min(0.96, px / width));
      const ny = Math.max(0.05, Math.min(0.92, py / height));

      const mainScale = minS + Math.random() * (maxS - minS);
      const mainFlower: FlowerItem = {
        id: createUid(),
        x: nx,
        y: ny,
        type: selectedFlower,
        colorId: selectedColor,
        scale: mainScale,
        rotation: (Math.random() - 0.5) * 0.45,
        seed: Math.random() * 10000,
        stemFactor: 1.25 + Math.random() * 0.95,
        createdAt: now,
      };

      const batch: FlowerItem[] = [mainFlower];

      // Add delicate companion buds in cozy or lush modes
      for (let i = 0; i < spec.companionCount; i++) {
        // In cozy mode, add a soft companion bud ~55% of the time for natural rhythm
        if (density === 'cozy' && Math.random() > 0.58) continue;

        const angle = Math.random() * Math.PI * 2;
        const distPx = 28 + Math.random() * 34;
        const cx = Math.max(0.04, Math.min(0.96, (px + Math.cos(angle) * distPx) / width));
        const cy = Math.max(0.05, Math.min(0.92, (py + Math.sin(angle) * distPx) / height));
        const isSmallBud = i === 1 || Math.random() > 0.52;

        batch.push({
          id: createUid(),
          x: cx,
          y: cy,
          type: selectedFlower,
          colorId: selectedColor,
          scale: mainScale * (isSmallBud ? 0.52 + Math.random() * 0.14 : 0.62 + Math.random() * 0.16),
          rotation: (Math.random() - 0.5) * 0.7,
          seed: Math.random() * 10000,
          stemFactor: 0.95 + Math.random() * 0.7,
          createdAt: now + 90 + i * 70,
          isBud: isSmallBud,
        });
      }

      return batch;
    },
    [density, selectedColor, selectedFlower],
  );

  const getLocalPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    isPointerDownRef.current = true;

    const pt = getLocalPoint(e);
    const {width, height} = sizeRef.current;

    if (toolMode === 'eraser') {
      setEraserCursor({x: pt.x, y: pt.y, visible: true});
      const radiusNorm = 42 / Math.min(width, height);
      onEraseAt(pt.x / width, pt.y / height, radiusNorm);
      return;
    }

    lastPlantPosRef.current = pt;
    onAddFlowers(buildBloomBatch(pt.x, pt.y));
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = getLocalPoint(e);
    if (toolMode === 'eraser') {
      setEraserCursor({x: pt.x, y: pt.y, visible: true});
    }

    if (!isPointerDownRef.current) return;

    const {width, height} = sizeRef.current;

    if (toolMode === 'eraser') {
      const radiusNorm = 42 / Math.min(width, height);
      onEraseAt(pt.x / width, pt.y / height, radiusNorm);
      return;
    }

    const last = lastPlantPosRef.current;
    const minDist = DENSITY_MAP[density].dragSpacingPx;
    if (!last || Math.hypot(pt.x - last.x, pt.y - last.y) >= minDist) {
      lastPlantPosRef.current = pt;
      onAddFlowers(buildBloomBatch(pt.x, pt.y));
    }
  };

  const handlePointerUp = () => {
    isPointerDownRef.current = false;
    lastPlantPosRef.current = null;
  };

  const handlePointerLeave = () => {
    isPointerDownRef.current = false;
    lastPlantPosRef.current = null;
    setEraserCursor((prev) => ({...prev, visible: false}));
  };

  return (
    <div
      ref={containerRef}
      className={`relative w-full h-full select-none overflow-hidden rounded-3xl border border-[#EAE2D7] bg-[#FAF7F2] shadow-[0_8px_32px_rgba(58,51,46,0.045)] ${className}`}
    >
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={handlePointerLeave}
        aria-label="꽃자리 수채화 꽃밭 캔버스. 화면을 터치하거나 드래그하여 꽃을 피울 수 있습니다."
        className={`block w-full h-full touch-none ${
          toolMode === 'eraser' ? 'cursor-cell' : 'cursor-pointer'
        }`}
      />

      {/* Subtle empty state invitation overlay */}
      {flowers.length === 0 && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
          <div className="max-w-xs space-y-2.5">
            <p className="font-editorial text-lg sm:text-xl text-[#4C433D] leading-relaxed text-balance">
              화면을 가볍게 터치해
              <br />
              오늘의 첫 꽃을 피워보세요
            </p>
            <p className="text-xs sm:text-sm text-[#7A6F67] leading-relaxed">
              다 피우지 않아도 괜찮아요.
            </p>
          </div>
        </div>
      )}

      {/* Subtle visual eraser circle when eraser tool is active */}
      {toolMode === 'eraser' && eraserCursor.visible && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-16 h-16 rounded-full border border-dashed border-[#B56576]/70 bg-[#FFFDF9]/40 transition-transform duration-75"
          style={{left: eraserCursor.x, top: eraserCursor.y}}
        />
      )}
    </div>
  );
};
