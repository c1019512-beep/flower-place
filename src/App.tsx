import {
  BookHeart,
  Eraser,
  Flower2,
  Info,
  Maximize2,
  RotateCcw,
  Save,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {ambientAudio} from './audio/ambientAudio';
import {exportGardenToPngBlob} from './canvas/watercolorRenderer';
import {AboutRestSpaceModal} from './components/AboutRestSpaceModal';
import {DailyMessageCard} from './components/DailyMessageCard';
import {FlowerCanvas} from './components/FlowerCanvas';
import {FlowerIcon} from './components/FlowerIcon';
import {FullscreenViewingModal} from './components/FullscreenViewingModal';
import {MonthlyArchiveView} from './components/MonthlyArchiveView';
import {OfflineIndicator} from './components/OfflineIndicator';
import {PWAInstallButton} from './components/PWAInstallButton';
import {SaveShareModal} from './components/SaveShareModal';
import {SoundPanel} from './components/SoundPanel';
import {
  getDailyComfortMessage,
  getTodayDateKey,
  markDailyMessageSeen,
} from './data/messages';
import {COLOR_MAP, DENSITY_LEVELS, FLOWER_TYPES, PASTEL_COLORS} from './data/palette';
import type {
  DensityLevel,
  FlowerItem,
  FlowerType,
  PastelColorId,
  SavedGarden,
  SoundType,
  ToolMode,
} from './types/garden';
import {
  clearAllLocalData,
  deleteGardenForDate,
  formatKoreanDate,
  loadDraft,
  loadSavedGardens,
  saveDraft,
  saveGardenForDate,
} from './utils/storage';

type ActiveTab = 'garden' | 'archive';

export default function App() {
  const todayKey = useMemo(() => getTodayDateKey(), []);
  const dailyComfort = useMemo(() => getDailyComfortMessage(todayKey), [todayKey]);

  const [activeTab, setActiveTab] = useState<ActiveTab>('garden');
  const [activeDate, setActiveDate] = useState<string>(() => {
    const draft = loadDraft();
    return draft?.date || todayKey;
  });
  const [flowers, setFlowers] = useState<FlowerItem[]>(() => {
    const draft = loadDraft();
    if (draft && draft.flowers.length > 0) return draft.flowers;
    const saved = loadSavedGardens();
    return saved[todayKey]?.flowers ?? [];
  });
  const [currentNote, setCurrentNote] = useState<string>(() => {
    const draft = loadDraft();
    if (draft) return draft.note;
    const saved = loadSavedGardens();
    return saved[todayKey]?.note ?? '';
  });

  const [history, setHistory] = useState<FlowerItem[][]>([]);
  const [selectedFlower, setSelectedFlower] = useState<FlowerType>('cherry');
  const [selectedColor, setSelectedColor] = useState<PastelColorId>('sakura');
  const [density, setDensity] = useState<DensityLevel>(() => {
    const draft = loadDraft();
    return draft?.density || 'cozy';
  });
  const [toolMode, setToolMode] = useState<ToolMode>('bloom');

  // Audio defaults to silent (기본 무음)
  const [soundType, setSoundType] = useState<SoundType>('off');
  const [lastActiveSound, setLastActiveSound] = useState<Exclude<SoundType, 'off'>>('piano');
  const [volume, setVolume] = useState<number>(0.45);

  // Saved gardens archive in localStorage
  const [savedGardens, setSavedGardens] = useState<Record<string, SavedGarden>>(() =>
    loadSavedGardens(),
  );

  // UI overlays
  const [messageExpanded, setMessageExpanded] = useState<boolean>(true);
  const [saveModalOpen, setSaveModalOpen] = useState<boolean>(false);
  const [aboutModalOpen, setAboutModalOpen] = useState<boolean>(false);
  const [clearConfirmOpen, setClearConfirmOpen] = useState<boolean>(false);
  const [fullscreenGarden, setFullscreenGarden] = useState<{
    flowers: FlowerItem[];
    dateLabel: string;
    note?: string;
  } | null>(null);
  const [canvasRatio, setCanvasRatio] = useState<number>(1);

  // Gentle toast feedback
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const eraseSnapshotTakenRef = useRef<boolean>(false);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3000);
  }, []);

  // Cleanup audio & timers on unmount
  useEffect(() => {
    return () => {
      ambientAudio.stop();
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Auto-save working draft locally so a refresh never loses planted flowers
  useEffect(() => {
    saveDraft({
      date: activeDate,
      flowers,
      note: currentNote,
      density,
      updatedAt: Date.now(),
    });
  }, [activeDate, flowers, currentNote, density]);

  // Mark daily comfort message seen gently
  useEffect(() => {
    if (messageExpanded && !dailyComfort.seen) {
      markDailyMessageSeen(todayKey);
    }
  }, [messageExpanded, dailyComfort.seen, todayKey]);

  const handleChangeSound = useCallback((next: SoundType) => {
    setSoundType(next);
    if (next !== 'off') {
      setLastActiveSound(next);
    }
    ambientAudio.setSound(next);
  }, []);

  const handleChangeVolume = useCallback((nextVol: number) => {
    setVolume(nextVol);
    ambientAudio.setVolume(nextVol);
  }, []);

  const handleQuickToggleSound = useCallback(() => {
    if (soundType === 'off') {
      handleChangeSound(lastActiveSound);
    } else {
      handleChangeSound('off');
    }
  }, [soundType, lastActiveSound, handleChangeSound]);

  const handleAddFlowers = useCallback((batch: FlowerItem[]) => {
    eraseSnapshotTakenRef.current = false;
    setFlowers((prev) => {
      setHistory((h) => [...h.slice(-39), prev]);
      return [...prev, ...batch];
    });
  }, []);

  const handleEraseAt = useCallback((nx: number, ny: number, normalizedRadius: number) => {
    setFlowers((prev) => {
      const remaining = prev.filter((f) => Math.hypot(f.x - nx, f.y - ny) > normalizedRadius);
      if (remaining.length !== prev.length) {
        if (!eraseSnapshotTakenRef.current) {
          setHistory((h) => [...h.slice(-39), prev]);
          eraseSnapshotTakenRef.current = true;
        }
        return remaining;
      }
      return prev;
    });
  }, []);

  // Reset erase stroke snapshot flag when pointer lifts anywhere
  useEffect(() => {
    const resetEraseFlag = () => {
      eraseSnapshotTakenRef.current = false;
    };
    window.addEventListener('pointerup', resetEraseFlag);
    window.addEventListener('pointercancel', resetEraseFlag);
    return () => {
      window.removeEventListener('pointerup', resetEraseFlag);
      window.removeEventListener('pointercancel', resetEraseFlag);
    };
  }, []);

  const handleUndo = useCallback(() => {
    setHistory((h) => {
      if (h.length === 0) return h;
      const previous = h[h.length - 1];
      setFlowers(previous);
      return h.slice(0, -1);
    });
  }, []);

  const handleConfirmNewGarden = useCallback(() => {
    setFlowers((prev) => {
      if (prev.length > 0) {
        setHistory((h) => [...h.slice(-39), prev]);
      }
      return [];
    });
    setCurrentNote('');
    setToolMode('bloom');
    setClearConfirmOpen(false);
    notify('새 종이를 펼쳤어요. 천천히 다시 피워보세요.');
  }, [notify]);

  const handleSaveToArchive = useCallback(
    (dateKey: string, note: string) => {
      const next = saveGardenForDate({
        date: dateKey,
        flowers,
        note,
        density,
        updatedAt: Date.now(),
      });
      setSavedGardens(next);
      setActiveDate(dateKey);
      setCurrentNote(note);
    },
    [flowers, density],
  );

  const handleLoadGarden = useCallback(
    (garden: SavedGarden) => {
      setHistory((h) => [...h.slice(-39), flowers]);
      setFlowers(garden.flowers);
      setActiveDate(garden.date);
      setCurrentNote(garden.note);
      setDensity(garden.density);
      setToolMode('bloom');
      setActiveTab('garden');
      notify(`${formatKoreanDate(garden.date)}의 꽃밭을 불러왔어요.`);
    },
    [flowers, notify],
  );

  const handleStartGardenForDate = useCallback(
    (dateKey: string) => {
      setHistory((h) => [...h.slice(-39), flowers]);
      setFlowers([]);
      setActiveDate(dateKey);
      setCurrentNote('');
      setToolMode('bloom');
      setActiveTab('garden');
      notify(`${formatKoreanDate(dateKey)}의 새 꽃밭을 열었어요.`);
    },
    [flowers, notify],
  );

  const handleDeleteGarden = useCallback(
    (dateKey: string) => {
      const next = deleteGardenForDate(dateKey);
      setSavedGardens(next);
      notify(`${formatKoreanDate(dateKey)}의 기록을 삭제했어요.`);
    },
    [notify],
  );

  const handleClearAllData = useCallback(() => {
    clearAllLocalData();
    setSavedGardens({});
    setFlowers([]);
    setHistory([]);
    setCurrentNote('');
    setActiveDate(todayKey);
    notify('이 기기에 저장된 모든 기록을 깨끗이 지웠어요.');
  }, [todayKey, notify]);

  const handleExportGardenBlob = useCallback(
    async (targetFlowers: FlowerItem[], dateKey: string, note?: string) => {
      try {
        const blob = await exportGardenToPngBlob({
          flowers: targetFlowers,
          dateLabel: formatKoreanDate(dateKey),
          note,
          includeStamp: true,
          aspectRatio: canvasRatio,
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `꽃자리_${dateKey}.png`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1500);
        notify('고화질 PNG 이미지를 저장했어요.');
      } catch {
        notify('이미지 저장 중 문제가 생겼어요.');
      }
    },
    [canvasRatio, notify],
  );

  const openCurrentFullscreen = useCallback(() => {
    setFullscreenGarden({
      flowers,
      dateLabel: formatKoreanDate(activeDate),
      note: currentNote,
    });
  }, [flowers, activeDate, currentNote]);

  const activeColorSpec = COLOR_MAP[selectedColor];
  const activeDensitySpec =
    DENSITY_LEVELS.find((d) => d.id === density) ?? DENSITY_LEVELS[1];

  return (
    <div className="min-h-dvh flex flex-col bg-[#FAF7F2] text-[#3A332E]">
      {/* Top Bar: strict 3-zone contract, compact height for mobile sticky <= 15% cap */}
      <header className="sticky top-0 z-30 bg-[#FAF7F2]/90 backdrop-blur-md border-b border-[#EAE2D7]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-8">
          {/* Zone 1: Single wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('garden')}
            className="font-editorial text-xl font-bold tracking-tight text-[#3A332E] whitespace-nowrap shrink-0"
          >
            꽃자리
          </button>

          {/* Zone 2: Clean single-line text nav links (desktop/tablet) */}
          <nav
            aria-label="주요 메뉴"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#6D625A]"
          >
            <button
              type="button"
              onClick={() => setActiveTab('garden')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                activeTab === 'garden'
                  ? 'text-[#3A332E] border-[#B56576]'
                  : 'border-transparent hover:text-[#3A332E]'
              }`}
            >
              오늘의 꽃밭
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('archive')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                activeTab === 'archive'
                  ? 'text-[#3A332E] border-[#B56576]'
                  : 'border-transparent hover:text-[#3A332E]'
              }`}
            >
              마음 정원
            </button>
            <button
              type="button"
              onClick={openCurrentFullscreen}
              className="py-1 border-b-2 border-transparent hover:text-[#3A332E] transition-colors whitespace-nowrap shrink-0"
            >
              감상 모드
            </button>
            <button
              type="button"
              onClick={() => setAboutModalOpen(true)}
              className="py-1 border-b-2 border-transparent hover:text-[#3A332E] transition-colors whitespace-nowrap shrink-0"
            >
              쉼터 안내
            </button>
          </nav>

          {/* Zone 3: Single primary action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setSaveModalOpen(true)}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-[#3A332E] text-[#FAF7F2] text-xs sm:text-sm font-medium hover:bg-[#2B2521] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Save className="w-3.5 h-3.5" />
              <span>저장 · 공유</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-24 md:pb-10">
        {activeTab === 'garden' ? (
          <div className="space-y-4 sm:space-y-5">
            {/* Poetic subtitle & unboxed metadata header */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div>
                <p className="text-xs font-medium text-[#8E5B67] tracking-wide">
                  오늘 하루, 꽃 한 송이
                </p>
                <h1 className="mt-0.5 font-editorial text-xl sm:text-2xl lg:text-[26px] font-bold text-[#3A332E] leading-snug text-balance">
                  마음이 머문 자리에 꽃이 피어납니다.
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#72675F] tabular-nums">
                <span>{formatKoreanDate(activeDate)}</span>
                <span aria-hidden="true">·</span>
                <span>피어난 꽃 {flowers.length}송이</span>
                <span aria-hidden="true">·</span>
                <span>다 피우지 않아도 괜찮아요</span>
              </div>
            </div>

            {/* Responsive 2-column atelier layout (Desktop 12-col, Mobile stacked canvas-first) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
              {/* Left / Primary Canvas Column */}
              <div className="lg:col-span-8 space-y-3.5">
                {/* Daily once-a-day warm comfort card */}
                <DailyMessageCard
                  message={dailyComfort.message}
                  dateLabel={formatKoreanDate(todayKey)}
                  expanded={messageExpanded}
                  onToggle={() => setMessageExpanded((v) => !v)}
                />

                {/* Interactive Watercolor Canvas */}
                <div className="h-[52dvh] min-h-[340px] sm:h-[58dvh] lg:h-[620px]">
                  <FlowerCanvas
                    flowers={flowers}
                    selectedFlower={selectedFlower}
                    selectedColor={selectedColor}
                    density={density}
                    toolMode={toolMode}
                    onAddFlowers={handleAddFlowers}
                    onEraseAt={handleEraseAt}
                    onCanvasRatioChange={setCanvasRatio}
                  />
                </div>

                {/* Canvas Action Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleUndo}
                      disabled={history.length === 0}
                      className="min-h-[44px] px-3.5 rounded-2xl border border-[#EAE2D7] bg-[#FFFDF9] text-xs sm:text-sm font-medium text-[#4C433D] hover:bg-[#F4EFE6] disabled:opacity-40 disabled:pointer-events-none transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>되돌리기</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setToolMode((m) => (m === 'eraser' ? 'bloom' : 'eraser'))
                      }
                      aria-pressed={toolMode === 'eraser'}
                      className={`min-h-[44px] px-3.5 rounded-2xl border text-xs sm:text-sm font-medium transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                        toolMode === 'eraser'
                          ? 'border-[#C97F93] bg-[#FBF3F5] text-[#8E4A59]'
                          : 'border-[#EAE2D7] bg-[#FFFDF9] text-[#4C433D] hover:bg-[#F4EFE6]'
                      }`}
                    >
                      <Eraser className="w-4 h-4" />
                      <span>{toolMode === 'eraser' ? '지우개 사용 중' : '지우개'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setClearConfirmOpen(true)}
                      disabled={flowers.length === 0}
                      className="min-h-[44px] px-3.5 rounded-2xl border border-[#EAE2D7] bg-[#FFFDF9] text-xs sm:text-sm font-medium text-[#4C433D] hover:bg-[#F4EFE6] disabled:opacity-40 disabled:pointer-events-none transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      <Sparkles className="w-4 h-4 text-[#B56576]" />
                      <span>새 꽃밭</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleQuickToggleSound}
                      aria-label={soundType === 'off' ? '배경 소리 켜기' : '배경 소리 끄기'}
                      className={`min-h-[44px] min-w-[44px] px-3 rounded-2xl border text-xs sm:text-sm font-medium transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 ${
                        soundType !== 'off'
                          ? 'border-[#C97F93] bg-[#FBF3F5] text-[#8E4A59]'
                          : 'border-[#EAE2D7] bg-[#FFFDF9] text-[#5E544D] hover:bg-[#F4EFE6]'
                      }`}
                    >
                      {soundType === 'off' ? (
                        <VolumeX className="w-4 h-4" />
                      ) : (
                        <Volume2 className="w-4 h-4" />
                      )}
                      <span className="hidden sm:inline">
                        {soundType === 'off' ? '무음' : '소리 켜짐'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={openCurrentFullscreen}
                      className="min-h-[44px] px-4 rounded-2xl border border-[#DFD5C8] bg-[#FFFDF9] text-xs sm:text-sm font-medium text-[#3A332E] hover:bg-[#F4EFE6] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      <Maximize2 className="w-4 h-4 text-[#B56576]" />
                      <span>감상 모드</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Right / Atelier Controls Panel */}
              <aside
                aria-label="꽃과 색감 도구함"
                className="lg:col-span-4 rounded-3xl border border-[#EAE2D7] bg-[#FFFDF9] p-5 sm:p-6 space-y-6"
              >
                {/* 1. 6 Flower Types */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs text-[#72675F]">
                    <span className="font-medium text-[#3A332E]">꽃 선택</span>
                    <span>
                      {FLOWER_TYPES.find((f) => f.id === selectedFlower)?.subLabel}
                    </span>
                  </div>
                  <div
                    className="grid grid-cols-3 gap-2"
                    role="radiogroup"
                    aria-label="꽃 종류 6종 선택"
                  >
                    {FLOWER_TYPES.map((flower) => {
                      const active = selectedFlower === flower.id && toolMode === 'bloom';
                      return (
                        <button
                          key={flower.id}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => {
                            setSelectedFlower(flower.id);
                            setToolMode('bloom');
                          }}
                          className={`min-h-[68px] px-2 py-2.5 rounded-2xl border flex flex-col items-center justify-center gap-1.5 transition-all ${
                            active
                              ? 'border-[#C97F93] bg-[#FBF4F6] text-[#3A332E]'
                              : 'border-[#EFE8DE] bg-[#FAF7F2]/60 text-[#5E544D] hover:bg-[#F5EFE7]'
                          }`}
                        >
                          <FlowerIcon
                            type={flower.id}
                            colorId={selectedColor}
                            className="w-7 h-7"
                          />
                          <span className="text-xs font-medium whitespace-nowrap">
                            {flower.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="border-t border-[#F0E9DF]" />

                {/* 2. 8 Pastel Watercolor Pigments */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs text-[#72675F]">
                    <span className="font-medium text-[#3A332E]">파스텔 색감</span>
                    <span>{activeColorSpec.name}</span>
                  </div>
                  <div
                    className="grid grid-cols-4 gap-2.5"
                    role="radiogroup"
                    aria-label="파스텔 색상 8종 선택"
                  >
                    {PASTEL_COLORS.map((color) => {
                      const active = selectedColor === color.id;
                      return (
                        <button
                          key={color.id}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          aria-label={color.name}
                          title={color.name}
                          onClick={() => {
                            setSelectedColor(color.id);
                            setToolMode('bloom');
                          }}
                          className={`min-h-[48px] rounded-2xl border flex flex-col items-center justify-center gap-1 p-1.5 transition-all ${
                            active
                              ? 'border-[#3A332E] bg-[#FAF7F2]'
                              : 'border-transparent hover:bg-[#FAF7F2]'
                          }`}
                        >
                          <span
                            className="w-7 h-7 rounded-full border shadow-inner flex items-center justify-center"
                            style={{
                              background: `radial-gradient(circle at 35% 35%, ${color.light}, ${color.base})`,
                              borderColor: color.border,
                            }}
                          >
                            {active && (
                              <span
                                aria-hidden="true"
                                className="w-2 h-2 rounded-full bg-[#3A332E]/75"
                              />
                            )}
                          </span>
                          <span className="text-[11px] text-[#5E544D] truncate max-w-full">
                            {color.name.split(' ')[0]}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="border-t border-[#F0E9DF]" />

                {/* 3. 3 Density Levels */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs text-[#72675F]">
                    <span className="font-medium text-[#3A332E]">꽃밭 밀도</span>
                    <span>{activeDensitySpec.description}</span>
                  </div>
                  <div
                    className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-[#F4EFE6]"
                    role="radiogroup"
                    aria-label="꽃밭 밀도 3단계 선택"
                  >
                    {DENSITY_LEVELS.map((level) => {
                      const active = density === level.id;
                      return (
                        <button
                          key={level.id}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => setDensity(level.id)}
                          className={`min-h-[42px] px-2 rounded-xl text-xs font-medium transition-all whitespace-nowrap ${
                            active
                              ? 'bg-[#FFFDF9] text-[#3A332E] shadow-xs'
                              : 'text-[#6D625A] hover:text-[#3A332E]'
                          }`}
                        >
                          {level.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="border-t border-[#F0E9DF]" />

                {/* 4. Ambient Nature Sounds (default mute) */}
                <SoundPanel
                  soundType={soundType}
                  volume={volume}
                  onChangeSound={handleChangeSound}
                  onChangeVolume={handleChangeVolume}
                />
              </aside>
            </div>
          </div>
        ) : (
          <MonthlyArchiveView
            gardens={savedGardens}
            activeDate={activeDate}
            onLoadGarden={handleLoadGarden}
            onViewFullscreen={(g) =>
              setFullscreenGarden({
                flowers: g.flowers,
                dateLabel: formatKoreanDate(g.date),
                note: g.note,
              })
            }
            onExportGarden={(g) => handleExportGardenBlob(g.flowers, g.date, g.note)}
            onDeleteGarden={handleDeleteGarden}
            onStartGardenForDate={handleStartGardenForDate}
          />
        )}

        {/* Quiet Mobile Rest-Space Notice & Attribution */}
        <div className="md:hidden mt-8 pt-5 border-t border-[#EAE2D7] space-y-3 text-center">
          <p className="text-[11px] text-[#72675F] leading-relaxed">
            꽃자리는 심리 치료나 진단을 대신하지 않는 일상 속 마음 쉼터입니다.
            <br />
            개인정보를 수집하지 않으며 기록은 이 기기에만 저장됩니다.
          </p>
          <div className="flex items-center justify-center gap-3">
            <PWAInstallButton compact onInstalledToast={notify} />
            <span className="text-[11px] text-[#8A7E75]">제작: 최지은</span>
          </div>
        </div>
      </main>

      {/* Quiet Honest Footer */}
      <footer className="hidden md:block border-t border-[#EAE2D7] bg-[#FAF7F2]">
        <div className="max-w-7xl mx-auto px-6 lg:px-8 py-5 flex flex-wrap items-center justify-between gap-4 text-xs text-[#72675F]">
          <p className="leading-relaxed">
            꽃자리는 심리 치료나 진단을 대신하지 않는 일상 속 마음 쉼터입니다. 개인정보를 수집하지 않으며 기록은 브라우저에만 저장됩니다.
          </p>
          <div className="flex items-center gap-4 shrink-0">
            <PWAInstallButton compact onInstalledToast={notify} />
            <span className="text-[#8A7E75]">제작: 최지은</span>
          </div>
        </div>
      </footer>

      {/* Mobile Fixed Bottom Navigation Bar (56px height; total sticky <= 14%) */}
      <nav
        aria-label="모바일 하단 메뉴"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-[#FFFDF9]/92 backdrop-blur-md border-t border-[#EAE2D7] pb-safe"
      >
        <div className="grid grid-cols-4 h-14 items-center">
          <button
            type="button"
            onClick={() => setActiveTab('garden')}
            className={`h-full flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
              activeTab === 'garden' ? 'text-[#B56576]' : 'text-[#72675F]'
            }`}
          >
            <Flower2 className="w-5 h-5" />
            <span>꽃 피우기</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('archive')}
            className={`h-full flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
              activeTab === 'archive' ? 'text-[#B56576]' : 'text-[#72675F]'
            }`}
          >
            <BookHeart className="w-5 h-5" />
            <span>마음 정원</span>
          </button>

          <button
            type="button"
            onClick={openCurrentFullscreen}
            className="h-full flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-[#72675F] active:text-[#B56576]"
          >
            <Maximize2 className="w-5 h-5" />
            <span>감상 모드</span>
          </button>

          <button
            type="button"
            onClick={() => setAboutModalOpen(true)}
            className="h-full flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-[#72675F] active:text-[#B56576]"
          >
            <Info className="w-5 h-5" />
            <span>쉼터 안내</span>
          </button>
        </div>
      </nav>

      {/* New Garden Confirmation Modal */}
      {clearConfirmOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="새 꽃밭 펼치기 확인"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#3A332E]/35 backdrop-blur-xs p-0 sm:p-4"
          onClick={() => setClearConfirmOpen(false)}
        >
          <div
            className="w-full sm:max-w-sm rounded-t-3xl sm:rounded-3xl bg-[#FFFDF9] border border-[#EAE2D7] p-6 pb-safe shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sm:hidden w-10 h-1 rounded-full bg-[#DDD4C8] mx-auto mb-4" />
            <h3 className="font-editorial text-lg font-bold text-[#3A332E]">
              새 꽃밭을 펼칠까요?
            </h3>
            <p className="mt-2 text-sm text-[#6D625A] leading-relaxed">
              지금 화면의 꽃들을 비우고 깨끗한 종이를 꺼냅니다. 마음이 바뀌면 되돌리기 버튼으로 다시 불러올 수 있어요.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setClearConfirmOpen(false)}
                className="min-h-[44px] rounded-2xl border border-[#DFD5C8] bg-[#FFFDF9] text-sm font-medium text-[#4C433D] hover:bg-[#F4EFE6]"
              >
                잠시 그대로
              </button>
              <button
                type="button"
                onClick={handleConfirmNewGarden}
                className="min-h-[44px] rounded-2xl bg-[#3A332E] text-sm font-medium text-[#FAF7F2] hover:bg-[#2B2521]"
              >
                새 종이 펼치기
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Save & Share Modal */}
      <SaveShareModal
        isOpen={saveModalOpen}
        flowers={flowers}
        dateKey={activeDate}
        initialNote={currentNote}
        canvasRatio={canvasRatio}
        onSaveToArchive={handleSaveToArchive}
        onClose={() => setSaveModalOpen(false)}
        onNotify={notify}
      />

      {/* Fullscreen Swaying Viewing Mode */}
      <FullscreenViewingModal
        isOpen={Boolean(fullscreenGarden)}
        flowers={fullscreenGarden?.flowers ?? flowers}
        dateLabel={fullscreenGarden?.dateLabel ?? formatKoreanDate(activeDate)}
        note={fullscreenGarden?.note}
        soundType={soundType}
        onToggleSound={handleQuickToggleSound}
        onExportPng={() =>
          handleExportGardenBlob(
            fullscreenGarden?.flowers ?? flowers,
            activeDate,
            fullscreenGarden?.note,
          )
        }
        onClose={() => setFullscreenGarden(null)}
      />

      {/* About / Disclaimer / Privacy / Delete All Data Modal */}
      <AboutRestSpaceModal
        isOpen={aboutModalOpen}
        savedCount={Object.keys(savedGardens).length}
        onClearAllData={handleClearAllData}
        onClose={() => setAboutModalOpen(false)}
        onNotify={notify}
      />

      {/* Offline Status Notice */}
      <OfflineIndicator />

      {/* Gentle Toast Message */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 max-w-[90vw] rounded-2xl bg-[#3A332E]/95 px-5 py-3 text-xs sm:text-sm text-[#FAF7F2] shadow-lg backdrop-blur-sm text-center"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
