import {CloudRain, Music, Trees, Volume2, VolumeX} from 'lucide-react';
import React from 'react';
import type {SoundType} from '../types/garden';

interface SoundPanelProps {
  soundType: SoundType;
  volume: number;
  onChangeSound: (sound: SoundType) => void;
  onChangeVolume: (volume: number) => void;
}

const SOUND_OPTIONS: Array<{
  id: SoundType;
  label: string;
  icon: React.ComponentType<{className?: string}>;
}> = [
  {id: 'off', label: '무음', icon: VolumeX},
  {id: 'rain', label: '빗소리', icon: CloudRain},
  {id: 'forest', label: '숲소리', icon: Trees},
  {id: 'piano', label: '피아노', icon: Music},
];

export const SoundPanel: React.FC<SoundPanelProps> = ({
  soundType,
  volume,
  onChangeSound,
  onChangeVolume,
}) => {
  const percent = Math.round(volume * 100);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-xs text-[#72675F]">
        <span className="font-medium text-[#3A332E]">잔잔한 배경 소리</span>
        <span>{soundType === 'off' ? '기본 무음' : `볼륨 ${percent}%`}</span>
      </div>

      <div className="grid grid-cols-4 gap-1.5" role="radiogroup" aria-label="배경 소리 선택">
        {SOUND_OPTIONS.map((opt) => {
          const Icon = opt.icon;
          const active = soundType === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChangeSound(opt.id)}
              className={`min-h-[48px] px-2 py-2 rounded-2xl border flex flex-col items-center justify-center gap-1 text-xs font-medium transition-all whitespace-nowrap ${
                active
                  ? 'border-[#C97F93] bg-[#FBF3F5] text-[#8E4A59]'
                  : 'border-[#EAE2D7] bg-[#FFFDF9] text-[#5E544D] hover:bg-[#F6F1EA]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{opt.label}</span>
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-3 pt-1">
        <Volume2
          className={`w-4 h-4 shrink-0 ${soundType === 'off' ? 'text-[#B8ABA0]' : 'text-[#B56576]'}`}
          aria-hidden="true"
        />
        <input
          type="range"
          min={0}
          max={1}
          step={0.02}
          value={volume}
          onChange={(e) => onChangeVolume(parseFloat(e.target.value))}
          aria-label="배경 소리 볼륨 조절"
          disabled={soundType === 'off'}
          className="calm-slider flex-1 disabled:opacity-45"
        />
        <span className="w-9 text-right text-xs text-[#72675F] tabular-nums">{percent}%</span>
      </div>
    </div>
  );
};
