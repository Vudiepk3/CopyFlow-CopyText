import React from 'react';
import {
  ArrowRight,
  Check,
  ChevronLeft,
  Copy,
  RotateCcw,
  SkipForward,
} from 'lucide-react';

interface CopyStageProps {
  lines: string[];
  lastCopiedIndex: number | null;
  nextIndex: number;
  cycleCount: number;
  justCopiedPulse: boolean;
  wrappedNotice: boolean;
  copyError: string | null;
  onCopyNext: () => void;
  onCopyCurrentAgain: () => void;
  onStepBack: () => void;
  onSkipNext: () => void;
  onResetToStart: () => void;
}

export const CopyStage: React.FC<CopyStageProps> = ({
  lines,
  lastCopiedIndex,
  nextIndex,
  cycleCount,
  justCopiedPulse,
  wrappedNotice,
  copyError,
  onCopyNext,
  onCopyCurrentAgain,
  onStepBack,
  onSkipNext,
  onResetToStart,
}) => {
  const total = lines.length;
  const hasLines = total > 0;
  const safeNext = hasLines ? nextIndex % total : 0;
  const hasCurrentCopied =
    hasLines && lastCopiedIndex !== null && lastCopiedIndex < total;

  const currentWord = hasCurrentCopied ? lines[lastCopiedIndex] : null;
  const nextWord = hasLines ? lines[safeNext] : null;

  const isWrappingOnNext =
    hasLines && safeNext === 0 && lastCopiedIndex === total - 1;

  const primaryButtonLabel = !hasLines
    ? 'Chưa có dữ liệu để copy'
    : lastCopiedIndex === null
      ? 'Copy dòng đầu tiên'
      : isWrappingOnNext
        ? 'Quay lại đầu & Copy dòng 1'
        : 'Copy từ tiếp theo';

  return (
    <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2 text-xs text-slate-500 tabular-nums">
          <span className="font-semibold text-slate-800 text-sm font-display">
            Bảng điều khiển sao chép
          </span>
          <span aria-hidden="true">·</span>
          <span>{total} dòng hợp lệ</span>
          {cycleCount > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span>Đã hoàn thành {cycleCount} lượt</span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2">
          {wrappedNotice && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700">
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Đã hết lượt, quay lại dòng đầu tiên</span>
            </span>
          )}
          {copyError && (
            <span className="text-xs font-medium text-red-600">
              {copyError}
            </span>
          )}
        </div>
      </div>

      {/* 2 Display Boxes: 1. Current Copied Word, 2. Next Word */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
        {/* Box 1: Từ hiện tại đã copy */}
        <div
          className={`rounded-lg border p-4 transition-colors duration-150 flex flex-col justify-between min-h-[136px] ${
            justCopiedPulse
              ? 'bg-emerald-50/70 border-emerald-400'
              : hasCurrentCopied
                ? 'bg-slate-50/70 border-slate-200'
                : 'bg-slate-50/40 border-dashed border-slate-200'
          }`}
        >
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <div className="flex items-center gap-2 text-xs">
              <span className="font-semibold text-slate-800">
                1. Từ hiện tại (Đã copy)
              </span>
              {hasCurrentCopied && lastCopiedIndex !== null && (
                <>
                  <span aria-hidden="true" className="text-slate-300">
                    ·
                  </span>
                  <span className="font-mono text-slate-500 tabular-nums">
                    Dòng {lastCopiedIndex + 1}/{total}
                  </span>
                </>
              )}
            </div>

            {hasCurrentCopied && (
              <button
                type="button"
                onClick={onCopyCurrentAgain}
                className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 bg-white border border-slate-200 hover:border-slate-300 rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                title="Chép lại từ này vào bộ nhớ tạm"
              >
                <Copy className="w-3 h-3" />
                <span>Copy lại</span>
              </button>
            )}
          </div>

          <div className="my-auto py-1">
            {currentWord !== null ? (
              <p className="font-mono text-base sm:text-lg font-medium text-slate-900 break-words whitespace-pre-wrap select-all">
                {currentWord}
              </p>
            ) : (
              <p className="text-sm text-slate-400">
                Chưa có từ nào trong bộ nhớ tạm. Bấm nút bên dưới để bắt đầu
                copy dòng 1.
              </p>
            )}
          </div>

          <div className="mt-2.5 flex items-center gap-1.5 text-xs min-h-[18px]">
            {hasCurrentCopied && (
              <span
                className={`inline-flex items-center gap-1 font-medium ${
                  justCopiedPulse ? 'text-emerald-700' : 'text-emerald-600'
                }`}
              >
                <Check className="w-3.5 h-3.5" />
                <span>
                  {justCopiedPulse
                    ? 'Vừa sao chép vào bộ nhớ tạm — sẵn sàng dán!'
                    : 'Đang nằm trong bộ nhớ tạm'}
                </span>
              </span>
            )}
          </div>
        </div>

        {/* Box 2: Từ tiếp theo */}
        <div
          className={`rounded-lg border p-4 flex flex-col justify-between min-h-[136px] ${
            hasLines
              ? 'bg-white border-slate-200'
              : 'bg-slate-50/40 border-dashed border-slate-200'
          }`}
        >
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <div className="flex items-center gap-2 text-xs">
              <span className="font-semibold text-slate-800">
                2. Từ tiếp theo
              </span>
              {hasLines && (
                <>
                  <span aria-hidden="true" className="text-slate-300">
                    ·
                  </span>
                  <span className="font-mono text-slate-500 tabular-nums">
                    Dòng {safeNext + 1}/{total}
                  </span>
                </>
              )}
            </div>

            {isWrappingOnNext && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 whitespace-nowrap shrink-0">
                <RotateCcw className="w-3 h-3" />
                <span>Quay lại đầu</span>
              </span>
            )}
          </div>

          <div className="my-auto py-1">
            {nextWord !== null ? (
              <p className="font-mono text-base sm:text-lg font-medium text-slate-700 break-words whitespace-pre-wrap">
                {nextWord}
              </p>
            ) : (
              <p className="text-sm text-slate-400">
                Nhập danh sách nhiều dòng ở khung bên dưới để xếp hàng đợi.
              </p>
            )}
          </div>

          <div className="mt-2.5 flex items-center gap-1.5 text-xs text-slate-500 min-h-[18px]">
            {hasLines && (
              <span>
                {isWrappingOnNext
                  ? 'Đã đến cuối danh sách, lượt bấm kế sẽ quay về dòng 1.'
                  : 'Sẽ tự động sao chép ở lượt bấm tiếp theo'}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Primary Action + Step Controls */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <button
          type="button"
          onClick={onCopyNext}
          disabled={!hasLines}
          className="flex-1 inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-lg bg-blue-600 hover:bg-blue-700 active:scale-[0.99] disabled:bg-slate-200 disabled:text-slate-400 text-white font-semibold text-sm sm:text-base transition-all duration-150 shadow-sm cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
        >
          <Copy className="w-4 h-4 shrink-0" />
          <span>{primaryButtonLabel}</span>
          {hasLines && (
            <>
              <ArrowRight className="w-4 h-4 shrink-0 opacity-80" />
              <kbd className="hidden sm:inline-block ml-1 px-1.5 py-0.5 text-[11px] font-mono font-medium bg-blue-500/80 text-white rounded border border-blue-400/50">
                Space
              </kbd>
            </>
          )}
        </button>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onStepBack}
            disabled={!hasLines}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 py-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-45 text-slate-700 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
            title="Lùi lại 1 dòng"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Trước</span>
          </button>

          <button
            type="button"
            onClick={onSkipNext}
            disabled={!hasLines}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 py-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-45 text-slate-700 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
            title="Bỏ qua dòng tiếp theo mà không copy"
          >
            <span>Bỏ qua</span>
            <SkipForward className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onResetToStart}
            disabled={!hasLines || (nextIndex === 0 && lastCopiedIndex === null)}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 py-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-45 text-slate-700 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
            title="Đưa con trỏ về lại dòng đầu tiên"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Về đầu</span>
          </button>
        </div>
      </div>
    </section>
  );
};
