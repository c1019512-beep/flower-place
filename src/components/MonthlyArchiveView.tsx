import {
  ChevronLeft,
  ChevronRight,
  Download,
  FolderOpen,
  Maximize2,
  Trash2,
} from 'lucide-react';
import React, {useMemo, useState} from 'react';
import {COLOR_MAP} from '../data/palette';
import type {SavedGarden} from '../types/garden';
import {formatKoreanDate, formatShortKoreanDate} from '../utils/storage';
import {GardenThumbnail} from './GardenThumbnail';

interface MonthlyArchiveViewProps {
  gardens: Record<string, SavedGarden>;
  activeDate: string;
  onLoadGarden: (garden: SavedGarden) => void;
  onViewFullscreen: (garden: SavedGarden) => void;
  onExportGarden: (garden: SavedGarden) => void;
  onDeleteGarden: (date: string) => void;
  onStartGardenForDate: (date: string) => void;
}

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

export const MonthlyArchiveView: React.FC<MonthlyArchiveViewProps> = ({
  gardens,
  activeDate,
  onLoadGarden,
  onViewFullscreen,
  onExportGarden,
  onDeleteGarden,
  onStartGardenForDate,
}) => {
  const initialDate = useMemo(() => {
    const [y, m] = activeDate.split('-').map(Number);
    if (y && m) return new Date(y, m - 1, 1);
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  }, [activeDate]);

  const [viewMonth, setViewMonth] = useState<Date>(initialDate);
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(
    gardens[activeDate] ? activeDate : null,
  );
  const [confirmDeleteDate, setConfirmDeleteDate] = useState<string | null>(null);

  const year = viewMonth.getFullYear();
  const month = viewMonth.getMonth(); // 0-indexed
  const monthPrefix = `${year}-${String(month + 1).padStart(2, '0')}`;

  const monthGardens = useMemo(() => {
    return Object.values(gardens)
      .filter((g) => g.date.startsWith(monthPrefix))
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [gardens, monthPrefix]);

  const calendarCells = useMemo(() => {
    const firstDayOfWeek = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: Array<{day: number | null; dateKey: string | null}> = [];

    for (let i = 0; i < firstDayOfWeek; i++) {
      cells.push({day: null, dateKey: null});
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const dateKey = `${monthPrefix}-${String(day).padStart(2, '0')}`;
      cells.push({day, dateKey});
    }
    return cells;
  }, [year, month, monthPrefix]);

  const goPrevMonth = () => {
    setViewMonth((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1));
    setSelectedDateKey(null);
    setConfirmDeleteDate(null);
  };

  const goNextMonth = () => {
    setViewMonth((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1));
    setSelectedDateKey(null);
    setConfirmDeleteDate(null);
  };

  const selectedGarden = selectedDateKey ? gardens[selectedDateKey] : null;
  const totalSavedCount = Object.keys(gardens).length;

  return (
    <div className="space-y-6 pb-8">
      {/* Header summary */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="font-editorial text-2xl font-bold text-[#3A332E] text-balance">
            월별 마음 정원 보관함
          </h2>
          <p className="mt-1 text-sm text-[#72675F]">
            다 채우지 않아도 괜찮아요. 머물고 싶었던 날의 꽃밭만 조용히 남겨두세요.
          </p>
        </div>
        <div className="text-xs text-[#72675F] tabular-nums">
          <span>이달의 기록 {monthGardens.length}곳</span>
          <span className="mx-2 text-[#C4B8AC]" aria-hidden="true">
            ·
          </span>
          <span>전체 {totalSavedCount}곳</span>
        </div>
      </div>

      {/* Desktop 2-column split: Calendar on left, Selected / Gallery on right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Monthly Calendar Card */}
        <section
          aria-label="월별 꽃밭 달력"
          className="lg:col-span-5 rounded-3xl border border-[#EAE2D7] bg-[#FFFDF9] p-5 sm:p-6"
        >
          <div className="flex items-center justify-between mb-4">
            <button
              type="button"
              onClick={goPrevMonth}
              aria-label="이전 달"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#5E544D] hover:bg-[#F4EFE6] transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <h3 className="font-editorial text-lg font-bold text-[#3A332E] tabular-nums">
              {year}년 {month + 1}월
            </h3>
            <button
              type="button"
              onClick={goNextMonth}
              aria-label="다음 달"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#5E544D] hover:bg-[#F4EFE6] transition-colors"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center mb-2">
            {WEEKDAYS.map((wd) => (
              <div key={wd} className="text-xs font-medium text-[#8A7E75] py-1">
                {wd}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {calendarCells.map((cell, idx) => {
              if (!cell.day || !cell.dateKey) {
                return <div key={`empty-${idx}`} className="h-11" />;
              }
              const saved = gardens[cell.dateKey];
              const isSelected = selectedDateKey === cell.dateKey;
              const isActiveCanvas = activeDate === cell.dateKey;
              const dominantColor = saved?.flowers[0]
                ? COLOR_MAP[saved.flowers[0].colorId]?.base ?? '#F2B8C6'
                : null;

              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  onClick={() => {
                    setSelectedDateKey(cell.dateKey);
                    setConfirmDeleteDate(null);
                  }}
                  aria-label={`${month + 1}월 ${cell.day}일${saved ? `, 저장된 꽃밭 있음 (${saved.flowers.length}송이)` : ''}`}
                  className={`relative min-h-[44px] rounded-2xl flex flex-col items-center justify-center text-sm tabular-nums transition-all ${
                    isSelected
                      ? 'bg-[#3A332E] text-[#FAF7F2] font-semibold'
                      : saved
                        ? 'bg-[#FAF5EE] text-[#3A332E] hover:bg-[#F2E9DD] font-medium'
                        : 'text-[#6D625A] hover:bg-[#F7F2EA]'
                  } ${isActiveCanvas && !isSelected ? 'ring-1 ring-[#C97F93]/60' : ''}`}
                >
                  <span>{cell.day}</span>
                  {dominantColor && (
                    <span
                      aria-hidden="true"
                      className="mt-0.5 w-2 h-2 rounded-full"
                      style={{
                        backgroundColor: isSelected ? '#F2B8C6' : dominantColor,
                      }}
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Selected date quick detail inside calendar column on mobile/desktop */}
          {selectedDateKey && !selectedGarden && (
            <div className="mt-5 pt-4 border-t border-[#EFE8DE] flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-medium text-[#3A332E]">
                  {formatKoreanDate(selectedDateKey)}
                </p>
                <p className="text-xs text-[#72675F] mt-0.5">
                  아직 남겨둔 꽃밭이 없는 날이에요.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onStartGardenForDate(selectedDateKey)}
                className="min-h-[40px] px-3.5 rounded-xl bg-[#F4EFE6] text-xs font-medium text-[#3A332E] hover:bg-[#EAE2D7] transition-colors whitespace-nowrap shrink-0"
              >
                이 날 꽃 피우기
              </button>
            </div>
          )}
        </section>

        {/* Right column: Selected garden spotlight + Monthly gallery */}
        <section aria-label="저장된 꽃밭 목록" className="lg:col-span-7 space-y-5">
          {selectedGarden && (
            <div className="rounded-3xl border border-[#EAE2D7] bg-[#FFFDF9] p-5 sm:p-6">
              <div className="flex flex-col sm:flex-row gap-5">
                <div className="sm:w-56 shrink-0">
                  <GardenThumbnail flowers={selectedGarden.flowers} className="w-full aspect-[4/3]" />
                </div>
                <div className="flex-1 flex flex-col justify-between min-w-0">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-[#72675F] tabular-nums">
                      <span>{formatKoreanDate(selectedGarden.date)}</span>
                      <span aria-hidden="true">·</span>
                      <span>꽃 {selectedGarden.flowers.length}송이</span>
                    </div>
                    <p className="mt-2 font-editorial text-base text-[#3A332E] leading-relaxed">
                      {selectedGarden.note.trim() || '말없이 꽃을 피워둔 고요한 하루'}
                    </p>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onLoadGarden(selectedGarden)}
                      className="min-h-[44px] px-4 rounded-xl bg-[#3A332E] text-[#FAF7F2] text-xs font-medium hover:bg-[#2B2521] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      <FolderOpen className="w-4 h-4" />
                      <span>꽃밭 불러오기</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onViewFullscreen(selectedGarden)}
                      className="min-h-[44px] px-3.5 rounded-xl border border-[#DFD5C8] bg-[#FFFDF9] text-[#3A332E] text-xs font-medium hover:bg-[#F4EFE6] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      <Maximize2 className="w-4 h-4 text-[#B56576]" />
                      <span>감상 모드</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onExportGarden(selectedGarden)}
                      className="min-h-[44px] px-3.5 rounded-xl border border-[#DFD5C8] bg-[#FFFDF9] text-[#3A332E] text-xs font-medium hover:bg-[#F4EFE6] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      <Download className="w-4 h-4" />
                      <span>PNG 저장</span>
                    </button>

                    {confirmDeleteDate === selectedGarden.date ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteGarden(selectedGarden.date);
                            setConfirmDeleteDate(null);
                            setSelectedDateKey(null);
                          }}
                          className="min-h-[44px] px-3.5 rounded-xl bg-[#B55464] text-white text-xs font-medium hover:bg-[#9C4453] transition-colors whitespace-nowrap shrink-0"
                        >
                          정말 삭제
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteDate(null)}
                          className="min-h-[44px] px-3 rounded-xl text-xs text-[#72675F] hover:bg-[#F4EFE6] transition-colors whitespace-nowrap shrink-0"
                        >
                          취소
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteDate(selectedGarden.date)}
                        aria-label="이 날짜의 기록 삭제"
                        className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#8A7E75] hover:text-[#B55464] hover:bg-[#FBF0F2] transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Monthly Gallery Cards */}
          {monthGardens.length === 0 ? (
            <div className="rounded-3xl border border-[#EAE2D7] bg-[#FFFDF9] px-6 py-12 text-center">
              <p className="font-editorial text-lg text-[#3A332E]">
                {year}년 {month + 1}월에 담긴 꽃밭이 아직 없어요
              </p>
              <p className="mt-2 text-sm text-[#72675F] leading-relaxed">
                오늘의 꽃밭에서 마음에 드는 꽃 한 송이를 피운 뒤,
                <br className="hidden sm:inline" /> 저장 버튼을 눌러 나만의 정원을 모아보세요.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {monthGardens.map((garden) => {
                const isSelected = selectedDateKey === garden.date;
                return (
                  <article
                    key={garden.date}
                    className={`rounded-3xl border bg-[#FFFDF9] p-4 transition-all ${
                      isSelected ? 'border-[#C97F93]' : 'border-[#EAE2D7] hover:border-[#D5C9BA]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedDateKey(garden.date);
                        setConfirmDeleteDate(null);
                      }}
                      className="w-full text-left"
                    >
                      <GardenThumbnail flowers={garden.flowers} className="w-full aspect-[4/3]" />
                      <div className="mt-3 flex items-center justify-between gap-2 text-xs text-[#72675F] tabular-nums">
                        <span className="font-medium text-[#3A332E]">
                          {formatShortKoreanDate(garden.date)}
                        </span>
                        <span>꽃 {garden.flowers.length}송이</span>
                      </div>
                      <p className="mt-1 text-sm text-[#5E544D] truncate">
                        {garden.note.trim() || '조용히 피워낸 꽃밭'}
                      </p>
                    </button>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
