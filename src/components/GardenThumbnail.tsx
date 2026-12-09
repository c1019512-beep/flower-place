import React, {useEffect, useRef} from 'react';
import {renderGardenCanvas} from '../canvas/watercolorRenderer';
import type {FlowerItem} from '../types/garden';

interface GardenThumbnailProps {
  flowers: FlowerItem[];
  className?: string;
}

export const GardenThumbnail: React.FC<GardenThumbnailProps> = ({
  flowers,
  className = 'w-full aspect-[4/3]',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const width = 420;
    const height = 315;
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    renderGardenCanvas(ctx, width, height, flowers, {
      now: Date.now() + 5000,
      swayIntensity: 0,
      reducedMotion: true,
      skipAnimation: true,
    });
  }, [flowers]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`block rounded-2xl border border-[#EAE2D7] bg-[#FAF7F2] object-cover ${className}`}
    />
  );
};
