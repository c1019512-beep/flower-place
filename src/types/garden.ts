export type FlowerType = 'daisy' | 'rose' | 'tulip' | 'cosmos' | 'heart' | 'cherry';

export type PastelColorId =
  | 'sakura'
  | 'apricot'
  | 'lavender'
  | 'mint'
  | 'butter'
  | 'hydrangea'
  | 'coral'
  | 'ivory';

export type DensityLevel = 'spacious' | 'cozy' | 'lush';

export type SoundType = 'off' | 'rain' | 'forest' | 'piano';

export type ToolMode = 'bloom' | 'eraser';

export interface FlowerItem {
  id: string;
  /** Normalized x coordinate in [0, 1] relative to canvas width */
  x: number;
  /** Normalized y coordinate in [0, 1] relative to canvas height */
  y: number;
  type: FlowerType;
  colorId: PastelColorId;
  /** Relative scale factor (e.g. 0.65 - 1.35) */
  scale: number;
  /** Slight resting rotation in radians */
  rotation: number;
  /** Deterministic pseudo-random seed for organic hand-drawn petal jitter & sway phase */
  seed: number;
  /** Stem height factor relative to bloom size */
  stemFactor: number;
  /** Timestamp (ms) when planted; used for bloom-in animation */
  createdAt: number;
  /** Optional tiny companion bud flag */
  isBud?: boolean;
}

export interface SavedGarden {
  /** YYYY-MM-DD */
  date: string;
  flowers: FlowerItem[];
  note: string;
  updatedAt: number;
  density: DensityLevel;
}

export interface PastelColorSpec {
  id: PastelColorId;
  name: string;
  /** Main petal pigment */
  base: string;
  /** Highlight watercolor glaze */
  light: string;
  /** Deeper inner pigment & subtle hand-drawn contour */
  deep: string;
  /** Translucent watercolor bleed wash */
  wash: string;
  /** Warm center / pollen tone */
  center: string;
  /** Swatch border tone */
  border: string;
}

export interface FlowerSpec {
  id: FlowerType;
  name: string;
  subLabel: string;
}

export interface DensitySpec {
  id: DensityLevel;
  label: string;
  description: string;
  scaleRange: [number, number];
  dragSpacingPx: number;
  companionCount: number;
}
