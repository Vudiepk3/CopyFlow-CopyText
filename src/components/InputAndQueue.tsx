import React, { useState } from 'react';
import {
  ArrowRight,
  BookmarkPlus,
  Check,
  ClipboardPaste,
  Eraser,
  ListOrdered,
} from 'lucide-react';

interface InputAndQueueProps {
  rawText: string;
  lines: string[];
  lastCopiedIndex: number | null;
  nextIndex: number;
  skipEmptyLines: boolean;
  trimLines: boolean;
  splitByBlankLine: boolean;
  activeListName: string | null;
  onChangeText: (text: string) => void;
  onClearText: () => void;
  onToggleSkipEmpty: (val: boolean) => void;
  onToggleTrimLines: (val: boolean) => void;
  onToggleSplitByBlankLine: (val: boolean) => void;
  onSaveAsNewList: (customName: string) => void;
  onJumpAndCopyLine: (index: number) => void;
}

const SAMPLE_LIST = [
  'Nguyễn Văn An',
  'Trần Thị Bình',
  'Lê Hoàng Cường',
  'Phạm Minh Dũng',
  'Hoàng Thu Hà',
  'Vũ Quốc Khánh',
].join('\n');

export const InputAndQueue: React.FC<InputAndQueueProps> = ({
  rawText,
  lines,
  lastCopiedIndex,
  nextIndex,
  skipEmptyLines,
  trimLines,
  splitByBlankLine,
  activeListName,
  onChangeText,
  onClearText,
  onToggleSkipEmpty,
  onToggleTrimLines,
  onToggleSplitByBlankLine,
  onSaveAsNewList,
  onJumpAndCopyLine,
}) => {
  const [listNameInput, setListNameInput] = useState('');
  const [showSaveInput, setShowSaveInput] = useState(false);
  const [saveSuccessFlash, setSaveSuccessFlash] = useState(false);

  const handlePasteFromClipboard = async () => {
    try {
      const clipText = await navigator.clipboard.readText();
      if (clipText) {
        onChangeText(rawText ? `${rawText.replace(/\n$/, '')}\n${clipText}` : clipText);
      }
    } catch {
      // Clipboard read permission may be blocked in some browsers; user can Ctrl+V directly in textarea.
    }
  };

  const handleConfirmSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveAsNewList(listNameInput.trim());
    setListNameInput('');
    setShowSaveInput(false);
    setSaveSuccessFlash(true);
    window.setTimeout(() => setSaveSuccessFlash(false), 1800);
  };

  const total = lines.length;
  const safeNext = total > 0 ? nextIndex % total : 0;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
      {/* Input Textarea Panel */}
      <section className="xl:col-span-6 bg-white border border-slate-200 rounded-xl p-5 flex flex-col">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 font-display">
              {splitByBlankLine
                ? 'Danh sách đầu vào (tách theo dòng trống)'
                : 'Danh sách đầu vào (mỗi dòng 1 từ)'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {activeListName
                ? `Đang tự động lưu tiến độ vào "${activeListName}"`
                : splitByBlankLine
                  ? 'Các đoạn chữ dài xuống dòng được giữ chung 1 mục, cách nhau bằng 1 dòng trống'
                  : 'Dán hoặc nhập danh sách nhiều dòng để bắt đầu'}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handlePasteFromClipboard}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              title="Dán thêm nội dung từ bộ nhớ tạm"
            >
              <ClipboardPaste className="w-3.5 h-3.5" />
              <span>Dán</span>
            </button>

            <button
              type="button"
              onClick={onClearText}
              disabled={!rawText}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 disabled:opacity-45 disabled:bg-slate-100 disabled:text-slate-400 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
              title="Xóa toàn bộ văn bản trong ô nhập"
            >
              <Eraser className="w-3.5 h-3.5" />
              <span>Clear text</span>
            </button>
          </div>
        </div>

        <div className="relative flex-1 flex flex-col">
          <textarea
            value={rawText}
            onChange={(e) => onChangeText(e.target.value)}
            placeholder={'Nhập hoặc dán danh sách nhiều dòng tại đây...\nVí dụ:\nTừ khóa 1\nTừ khóa 2\nTừ khóa 3'}
            rows={11}
            spellCheck={false}
            className="w-full flex-1 min-h-[250px] p-3.5 font-mono text-sm leading-relaxed text-slate-900 bg-slate-50/70 border border-slate-200 rounded-lg resize-y focus:outline-none focus:bg-white focus:border-blue-500 transition-colors placeholder:text-slate-400"
          />

          {!rawText && (
            <button
              type="button"
              onClick={() => onChangeText(SAMPLE_LIST)}
              className="self-start mt-2 text-xs font-medium text-blue-600 hover:text-blue-700 hover:underline cursor-pointer"
            >
              Điền nhanh danh sách mẫu (6 dòng)
            </button>
          )}
        </div>

        <div className="mt-3.5 pt-3.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-600">
            <label
              className={`inline-flex items-center gap-2 select-none ${
                splitByBlankLine
                  ? 'opacity-45 cursor-not-allowed'
                  : 'cursor-pointer'
              }`}
              title={
                splitByBlankLine
                  ? 'Đang dùng dòng trống để ngăn cách các mục'
                  : 'Bỏ qua các dòng không có nội dung'
              }
            >
              <input
                type="checkbox"
                checked={skipEmptyLines}
                disabled={splitByBlankLine}
                onChange={(e) => onToggleSkipEmpty(e.target.checked)}
                className="w-3.5 h-3.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500 disabled:cursor-not-allowed"
              />
              <span>Bỏ qua dòng trống</span>
            </label>

            <label className="inline-flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={trimLines}
                onChange={(e) => onToggleTrimLines(e.target.checked)}
                className="w-3.5 h-3.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <span>Xóa khoảng trắng thừa</span>
            </label>

            <label
              className="inline-flex items-center gap-2 cursor-pointer select-none"
              title="Gộp các dòng liền nhau thành 1 mục, chỉ tách sang mục mới khi gặp 1 dòng trống"
            >
              <input
                type="checkbox"
                checked={splitByBlankLine}
                onChange={(e) => onToggleSplitByBlankLine(e.target.checked)}
                className="w-3.5 h-3.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <span>Sau dòng trống mới là 1 mục</span>
            </label>
          </div>

          <div className="flex items-center gap-2">
            {saveSuccessFlash && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600">
                <Check className="w-3.5 h-3.5" />
                <span>Đã lưu danh sách</span>
              </span>
            )}

            {!showSaveInput ? (
              <button
                type="button"
                onClick={() => setShowSaveInput(true)}
                disabled={lines.length === 0}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-400 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
              >
                <BookmarkPlus className="w-3.5 h-3.5" />
                <span>
                  {activeListName ? 'Lưu thành bản mới' : 'Lưu danh sách này'}
                </span>
              </button>
            ) : (
              <form
                onSubmit={handleConfirmSave}
                className="flex items-center gap-1.5"
              >
                <input
                  type="text"
                  value={listNameInput}
                  onChange={(e) => setListNameInput(e.target.value)}
                  placeholder="Tên đợt (tùy chọn)..."
                  autoFocus
                  className="w-40 sm:w-44 px-2.5 py-1 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:border-blue-500"
                />
                <button
                  type="submit"
                  className="px-2.5 py-1 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md whitespace-nowrap cursor-pointer"
                >
                  Lưu
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowSaveInput(false);
                    setListNameInput('');
                  }}
                  className="px-2 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 rounded-md cursor-pointer"
                >
                  Hủy
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* Parsed Line Queue Panel */}
      <section className="xl:col-span-6 bg-white border border-slate-200 rounded-xl p-5 flex flex-col">
        <div className="flex items-center justify-between gap-3 mb-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 font-display">
              Thứ tự hàng đợi ({total} dòng)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Bấm trực tiếp vào một dòng bất kỳ để copy ngay và tiếp tục từ đó
            </p>
          </div>
        </div>

        {total === 0 ? (
          <div className="flex-1 min-h-[250px] rounded-lg border border-dashed border-slate-200 bg-slate-50/40 flex flex-col items-center justify-center p-6 text-center">
            <ListOrdered className="w-6 h-6 text-slate-300 mb-2" />
            <p className="text-sm font-medium text-slate-600">
              Hàng đợi đang trống
            </p>
            <p className="text-xs text-slate-400 mt-1 max-w-xs">
              Mỗi dòng trong ô nhập bên trái sẽ xuất hiện thành một mục ở đây
              để bạn theo dõi tiến độ.
            </p>
          </div>
        ) : (
          <div className="flex-1 min-h-[250px] max-h-[340px] overflow-y-auto border border-slate-200 rounded-lg divide-y divide-slate-100">
            {lines.map((line, index) => {
              const isCurrentCopied = lastCopiedIndex === index;
              const isNextUp = safeNext === index;

              return (
                <button
                  key={`${index}-${line.slice(0, 12)}`}
                  type="button"
                  onClick={() => onJumpAndCopyLine(index)}
                  className={`w-full text-left px-3.5 py-2.5 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                    isCurrentCopied
                      ? 'bg-emerald-50/70 hover:bg-emerald-50'
                      : isNextUp
                        ? 'bg-blue-50/70 hover:bg-blue-50'
                        : 'bg-white hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`font-mono text-xs tabular-nums w-7 shrink-0 text-right ${
                        isCurrentCopied
                          ? 'text-emerald-700 font-semibold'
                          : isNextUp
                            ? 'text-blue-700 font-semibold'
                            : 'text-slate-400'
                      }`}
                    >
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <span
                      className={`font-mono text-xs sm:text-sm truncate ${
                        isCurrentCopied
                          ? 'text-slate-900 font-medium'
                          : isNextUp
                            ? 'text-slate-900 font-medium'
                            : 'text-slate-700'
                      }`}
                    >
                      {line.includes('\n') ? line.replace(/\r?\n/g, ' ↵ ') : line}
                    </span>
                  </div>

                  <div className="shrink-0 flex items-center gap-2 text-[11px] font-medium whitespace-nowrap">
                    {isCurrentCopied && (
                      <span className="inline-flex items-center gap-1 text-emerald-700">
                        <Check className="w-3.5 h-3.5" />
                        <span>Đã copy</span>
                      </span>
                    )}
                    {isNextUp && (
                      <span className="inline-flex items-center gap-1 text-blue-700">
                        <ArrowRight className="w-3.5 h-3.5" />
                        <span>Tiếp theo</span>
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
