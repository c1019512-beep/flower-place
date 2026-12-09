import {ChevronDown, ChevronUp, Mail} from 'lucide-react';
import React from 'react';
import type {DailyComfortMessage} from '../data/messages';

interface DailyMessageCardProps {
  message: DailyComfortMessage;
  dateLabel: string;
  expanded: boolean;
  onToggle: () => void;
}

export const DailyMessageCard: React.FC<DailyMessageCardProps> = ({
  message,
  dateLabel,
  expanded,
  onToggle,
}) => {
  return (
    <section
      aria-label="오늘의 따뜻한 응원 문구"
      className="rounded-2xl border border-[#EAE2D7] bg-[#FFFDF9] px-4 py-3 transition-colors"
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        className="w-full min-h-[36px] flex items-center justify-between gap-3 text-left"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <Mail className="w-4 h-4 text-[#B56576] shrink-0" aria-hidden="true" />
          <div className="flex items-center gap-2 text-xs text-[#72675F] truncate">
            <span className="font-medium text-[#3A332E]">오늘의 작은 편지</span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{dateLabel}</span>
          </div>
        </div>
        <span className="text-[#72675F] shrink-0">
          {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </span>
      </button>

      {expanded && (
        <div className="pt-2.5 mt-2.5 border-t border-[#F0E9DF]">
          <p className="font-editorial text-sm sm:text-[15px] text-[#3A332E] leading-relaxed text-balance">
            “{message.text}”
          </p>
          <p className="mt-1.5 text-xs text-[#8A7E75]">— {message.closing}</p>
        </div>
      )}
    </section>
  );
};
