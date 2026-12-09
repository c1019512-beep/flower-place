import React from 'react';
import {COLOR_MAP} from '../data/palette';
import type {FlowerType, PastelColorId} from '../types/garden';

interface FlowerIconProps {
  type: FlowerType;
  colorId?: PastelColorId;
  className?: string;
}

export const FlowerIcon: React.FC<FlowerIconProps> = ({
  type,
  colorId = 'sakura',
  className = 'w-6 h-6',
}) => {
  const spec = COLOR_MAP[colorId] ?? COLOR_MAP.sakura;

  switch (type) {
    case 'daisy':
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
          {[0, 36, 72, 108, 144, 180, 216, 252, 288, 324].map((deg) => (
            <ellipse
              key={deg}
              cx="18"
              cy="8.5"
              rx="2.3"
              ry="5.8"
              fill={spec.base}
              fillOpacity="0.82"
              stroke={spec.deep}
              strokeWidth="0.9"
              transform={`rotate(${deg} 18 18)`}
            />
          ))}
          <circle cx="18" cy="18" r="4.4" fill={spec.center} stroke="#B88E46" strokeWidth="1" />
        </svg>
      );

    case 'rose':
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
          <circle cx="18" cy="18" r="11" fill={spec.light} stroke={spec.deep} strokeWidth="0.9" />
          <circle cx="18" cy="18" r="7.8" fill={spec.base} fillOpacity="0.86" stroke={spec.deep} strokeWidth="0.9" />
          <path
            d="M18 18 C18 15.2 21.5 14.8 22 17.6 C22.6 21 17.5 23.2 14.6 21 C11.4 18.6 12.6 13 17.4 12.2 C22.6 11.4 25.4 16.4 23.6 21.2"
            stroke={spec.deep}
            strokeWidth="1.25"
            strokeLinecap="round"
            fill="none"
          />
        </svg>
      );

    case 'tulip':
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
          <path d="M18 24 L18 32" stroke="#7A9C84" strokeWidth="1.5" strokeLinecap="round" />
          <path
            d="M18 24 C11 24 10 14 14 8 C16.2 11.5 17 15 18 24 Z"
            fill={spec.base}
            fillOpacity="0.82"
            stroke={spec.deep}
            strokeWidth="1"
          />
          <path
            d="M18 24 C25 24 26 14 22 8 C19.8 11.5 19 15 18 24 Z"
            fill={spec.base}
            fillOpacity="0.82"
            stroke={spec.deep}
            strokeWidth="1"
          />
          <path
            d="M18 24 C13.5 20 14.2 11 18 6.5 C21.8 11 22.5 20 18 24 Z"
            fill={spec.light}
            fillOpacity="0.92"
            stroke={spec.deep}
            strokeWidth="1"
          />
        </svg>
      );

    case 'cosmos':
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <path
              key={deg}
              d="M18 16 C15.2 11 15.2 7 16.8 6.2 L18 7.5 L19.2 6.2 C20.8 7 20.8 11 18 16 Z"
              fill={spec.base}
              fillOpacity="0.82"
              stroke={spec.deep}
              strokeWidth="0.85"
              transform={`rotate(${deg} 18 18)`}
            />
          ))}
          <circle cx="18" cy="18" r="3.4" fill={spec.center} stroke="#B88E46" strokeWidth="0.9" />
        </svg>
      );

    case 'heart':
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
          {[45, 135, 225, 315].map((deg) => (
            <path
              key={deg}
              d="M18 17 C13 13 13 7.5 18 10 C23 7.5 23 13 18 17 Z"
              fill={spec.base}
              fillOpacity="0.86"
              stroke={spec.deep}
              strokeWidth="0.9"
              transform={`rotate(${deg} 18 18)`}
            />
          ))}
          <circle cx="18" cy="18" r="2.9" fill="#FCECC0" stroke={spec.deep} strokeWidth="0.9" />
        </svg>
      );

    case 'cherry':
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
          {[0, 72, 144, 216, 288].map((deg) => (
            <path
              key={deg}
              d="M18 16 C13.5 12 13 6.8 16.5 6 L18 8 L19.5 6 C23 6.8 22.5 12 18 16 Z"
              fill={spec.base}
              fillOpacity="0.85"
              stroke={spec.deep}
              strokeWidth="0.9"
              transform={`rotate(${deg} 18 18)`}
            />
          ))}
          <circle cx="18" cy="18" r="2.6" fill={spec.deep} fillOpacity="0.65" />
          <circle cx="18" cy="14" r="0.9" fill="#DFB45C" />
          <circle cx="21.5" cy="16.5" r="0.9" fill="#DFB45C" />
          <circle cx="20.2" cy="20.6" r="0.9" fill="#DFB45C" />
          <circle cx="15.8" cy="20.6" r="0.9" fill="#DFB45C" />
          <circle cx="14.5" cy="16.5" r="0.9" fill="#DFB45C" />
        </svg>
      );
  }
};
