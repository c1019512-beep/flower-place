import {BookmarkCheck, Check, Copy, Download, Share2, X} from 'lucide-react';
import React, {useEffect, useState} from 'react';
import {exportGardenToPngBlob} from '../canvas/watercolorRenderer';
import type {FlowerItem} from '../types/garden';
import {formatKoreanDate} from '../utils/storage';

interface SaveShareModalProps {
  isOpen: boolean;
  flowers: FlowerItem[];
  dateKey: string;
  initialNote: string;
  canvasRatio: number;
  onSaveToArchive: (dateKey: string, note: string) => void;
  onClose: () => void;
  onNotify: (message: string) => void;
}

export const SaveShareModal: React.FC<SaveShareModalProps> = ({
  isOpen,
  flowers,
  dateKey,
  initialNote,
  canvasRatio,
  onSaveToArchive,
  onClose,
  onNotify,
}) => {
  const [targetDate, setTargetDate] = useState(dateKey);
  const [note, setNote] = useState(initialNote);
  const [includeStamp, setIncludeStamp] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [copiedText, setCopiedText] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setTargetDate(dateKey);
      setNote(initialNote);
      setCopiedText(false);
    }
  }, [isOpen, dateKey, initialNote]);

  if (!isOpen) return null;

  const dateLabel = formatKoreanDate(targetDate);

  const handleSaveArchive = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveToArchive(targetDate, note.trim());
    onNotify(`${dateLabel}의 마음 정원에 저장했어요.`);
    onClose();
  };

  const triggerPngDownload = async () => {
    setIsExporting(true);
    try {
      const blob = await exportGardenToPngBlob({
        flowers,
        dateLabel,
        note: note.trim(),
        includeStamp,
        aspectRatio: canvasRatio,
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `꽃자리_${targetDate}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
      onNotify('고화질 PNG 이미지를 저장했어요.');
    } catch {
      onNotify('이미지 저장 중 문제가 생겼어요. 다시 시도해 주세요.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleNativeShare = async () => {
    setIsExporting(true);
    try {
      const blob = await exportGardenToPngBlob({
        flowers,
        dateLabel,
        note: note.trim(),
        includeStamp,
        aspectRatio: canvasRatio,
      });
      const file = new File([blob], `꽃자리_${targetDate}.png`, {type: 'image/png'});
      const shareText = note.trim()
        ? `${note.trim()} — 꽃자리 · 마음이 머문 자리에 꽃이 피어납니다.`
        : '마음이 머문 자리에 꽃이 피어납니다. 오늘 하루, 꽃 한 송이 · 꽃자리';

      if (navigator.share) {
        const shareDataWithFile: ShareData = {
          title: '꽃자리 · 오늘 하루, 꽃 한 송이',
          text: shareText,
          files: [file],
        };
        if (navigator.canShare && navigator.canShare(shareDataWithFile)) {
          await navigator.share(shareDataWithFile);
          onNotify('꽃밭 이미지를 공유했어요.');
          return;
        }
        await navigator.share({
          title: '꽃자리 · 오늘 하루, 꽃 한 송이',
          text: shareText,
          url: window.location.href,
        });
        onNotify('공유 창을 열었어요.');
        return;
      }

      // Desktop fallback: download high-res PNG + copy share text so user can paste anywhere
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `꽃자리_${targetDate}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);

      if (navigator.clipboard) {
        await navigator.clipboard.writeText(`${shareText}\n${window.location.href}`);
      }
      onNotify('PNG 이미지를 저장하고 SNS 공유 문구를 복사했어요.');
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return;
      }
      onNotify('공유를 완료하지 못했어요. PNG 저장 후 공유해 보세요.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleCopyShareMessage = async () => {
    const shareText = `${note.trim() ? `"${note.trim()}"\n` : ''}마음이 머문 자리에 꽃이 피어납니다. 오늘 하루, 꽃 한 송이\n${window.location.href}`;
    try {
      await navigator.clipboard.writeText(shareText);
      setCopiedText(true);
      onNotify('따뜻한 문구와 링크를 복사했어요.');
      window.setTimeout(() => setCopiedText(false), 2000);
    } catch {
      onNotify('클립보드 복사를 지원하지 않는 환경이에요.');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="꽃밭 저장 및 공유"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#3A332E]/35 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg max-h-[90dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[#FFFDF9] border border-[#EAE2D7] p-6 pb-safe shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden w-10 h-1 rounded-full bg-[#DDD4C8] mx-auto mb-4" />

        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-editorial text-xl font-bold text-[#3A332E]">
              오늘의 꽃밭 간직하기
            </h2>
            <p className="mt-1 text-xs text-[#72675F]">
              기록은 이 기기의 브라우저에만 저장되며 외부로 전송되지 않아요.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="min-h-[44px] min-w-[44px] -mr-2 -mt-2 flex items-center justify-center rounded-xl text-[#72675F] hover:bg-[#F4EFE6]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Save to Monthly Archive Form */}
        <form onSubmit={handleSaveArchive} className="mt-5 space-y-4">
          <div>
            <label htmlFor="garden-date" className="block text-xs font-medium text-[#5E544D] mb-1.5">
              기록할 날짜
            </label>
            <input
              id="garden-date"
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              required
              className="w-full min-h-[44px] rounded-2xl border border-[#DFD5C8] bg-[#FAF7F2] px-4 py-2.5 text-sm text-[#3A332E] focus:border-[#B56576] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="garden-note" className="block text-xs font-medium text-[#5E544D] mb-1.5">
              오늘의 한 줄 메모 (선택)
            </label>
            <input
              id="garden-note"
              type="text"
              maxLength={60}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="예: 잠깐 숨을 고르며 분홍 데이지를 피웠다"
              className="w-full min-h-[44px] rounded-2xl border border-[#DFD5C8] bg-[#FAF7F2] px-4 py-2.5 text-sm text-[#3A332E] placeholder:text-[#A3968C] focus:border-[#B56576] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            className="w-full min-h-[48px] rounded-2xl bg-[#3A332E] text-[#FAF7F2] text-sm font-medium hover:bg-[#2B2521] transition-colors inline-flex items-center justify-center gap-2"
          >
            <BookmarkCheck className="w-4 h-4" />
            <span>마음 정원 보관함에 저장하기</span>
          </button>
        </form>

        {/* Divider */}
        <div className="my-6 border-t border-[#EFE8DE]" />

        {/* High-res PNG export & SNS share */}
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-[#3A332E]">이미지로 간직하고 나누기</h3>
              <p className="text-xs text-[#72675F] mt-0.5">
                고화질 수채화 엽서 PNG로 저장하거나 SNS에 공유할 수 있어요.
              </p>
            </div>
          </div>

          <label className="flex items-center gap-3 min-h-[40px] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={includeStamp}
              onChange={(e) => setIncludeStamp(e.target.checked)}
              className="w-4 h-4 accent-[#B56576] rounded"
            />
            <span className="text-xs text-[#5E544D]">
              이미지에 날짜와 “꽃자리” 문구를 함께 담기
            </span>
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={isExporting}
              onClick={triggerPngDownload}
              className="min-h-[48px] px-4 rounded-2xl border border-[#DFD5C8] bg-[#FFFDF9] text-[#3A332E] text-sm font-medium hover:bg-[#F4EFE6] disabled:opacity-50 transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <Download className="w-4 h-4 text-[#B56576]" />
              <span>{isExporting ? '준비 중...' : '고화질 PNG 저장'}</span>
            </button>

            <button
              type="button"
              disabled={isExporting}
              onClick={handleNativeShare}
              className="min-h-[48px] px-4 rounded-2xl border border-[#DFD5C8] bg-[#FBF4F6] text-[#8E4A59] text-sm font-medium hover:bg-[#F6E8EC] disabled:opacity-50 transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <Share2 className="w-4 h-4" />
              <span>SNS 공유하기</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleCopyShareMessage}
            className="w-full min-h-[44px] px-4 rounded-2xl text-xs font-medium text-[#6D625A] hover:bg-[#F4EFE6] transition-colors inline-flex items-center justify-center gap-1.5"
          >
            {copiedText ? (
              <>
                <Check className="w-4 h-4 text-[#6D9E8D]" />
                <span>문구와 링크가 복사되었어요</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                <span>따뜻한 문구와 링크 복사하기</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
