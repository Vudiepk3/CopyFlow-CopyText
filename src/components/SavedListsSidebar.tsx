import React, { useState } from 'react';
import {
  Bookmark,
  Check,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { SavedList } from '../types/clipboard';
import { formatRelativeTime, parseLines } from '../utils/clipboard';

interface SavedListsSidebarProps {
  lists: SavedList[];
  activeListId: string | null;
  onSelectList: (id: string) => void;
  onCreateNewDraft: () => void;
  onRenameList: (id: string, newName: string) => void;
  onResetListProgress: (id: string) => void;
  onDeleteList: (id: string) => void;
  isOpenMobile?: boolean;
  onCloseMobile?: () => void;
}

export const SavedListsSidebar: React.FC<SavedListsSidebarProps> = ({
  lists,
  activeListId,
  onSelectList,
  onCreateNewDraft,
  onRenameList,
  onResetListProgress,
  onDeleteList,
  isOpenMobile = false,
  onCloseMobile,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editNameValue, setEditNameValue] = useState('');

  const filteredLists = lists.filter((item) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      item.name.toLowerCase().includes(q) ||
      item.rawText.toLowerCase().includes(q)
    );
  });

  const startRename = (e: React.MouseEvent, list: SavedList) => {
    e.stopPropagation();
    setEditingId(list.id);
    setEditNameValue(list.name);
  };

  const commitRename = (id: string) => {
    const trimmed = editNameValue.trim();
    if (trimmed) {
      onRenameList(id, trimmed);
    }
    setEditingId(null);
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white border-r border-slate-200">
      <div className="flex items-center justify-between gap-3 px-4 py-3.5 border-b border-slate-200">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Danh sách đã lưu
          </h2>
          <p className="text-xs text-slate-500 tabular-nums">
            {lists.length} đợt lưu trữ
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              onCreateNewDraft();
              onCloseMobile?.();
            }}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title="Soạn một danh sách nháp mới"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Nháp mới</span>
          </button>
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              className="lg:hidden p-1.5 text-slate-500 hover:text-slate-800 rounded-md hover:bg-slate-100 cursor-pointer"
              aria-label="Đóng thanh danh sách"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {lists.length > 0 && (
        <div className="px-3 py-2.5 border-b border-slate-100">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm danh sách..."
              className="w-full pl-8 pr-7 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:bg-white transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                aria-label="Xóa từ khóa tìm kiếm"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5">
        {lists.length === 0 ? (
          <div className="px-3 py-8 text-center">
            <div className="w-9 h-9 mx-auto mb-2.5 rounded-lg bg-slate-100 flex items-center justify-center text-slate-400">
              <Bookmark className="w-4 h-4" />
            </div>
            <p className="text-xs font-medium text-slate-700 mb-1">
              Chưa có danh sách nào được lưu
            </p>
            <p className="text-xs text-slate-500 leading-relaxed">
              Nhập danh sách từ ở khung bên phải rồi bấm “Lưu danh sách” để dùng
              lại và tiếp tục đúng vị trí ở lần sau.
            </p>
          </div>
        ) : filteredLists.length === 0 ? (
          <div className="px-3 py-8 text-center text-xs text-slate-500">
            Không tìm thấy danh sách phù hợp.
          </div>
        ) : (
          filteredLists.map((item) => {
            const lines = parseLines(item.rawText, {
              skipEmptyLines: item.skipEmptyLines,
              trimLines: item.trimLines,
              splitByBlankLine: Boolean(item.splitByBlankLine),
            });
            const total = lines.length;
            const safeNext = total > 0 ? item.nextIndex % total : 0;
            const currentPos =
              item.lastCopiedIndex !== null && total > 0
                ? (item.lastCopiedIndex % total) + 1
                : 0;
            const progressPct =
              total > 0 ? Math.round((currentPos / total) * 100) : 0;
            const isActive = item.id === activeListId;
            const nextPreview = total > 0 ? lines[safeNext] : '';

            return (
              <div
                key={item.id}
                onClick={() => {
                  if (editingId !== item.id) {
                    onSelectList(item.id);
                    onCloseMobile?.();
                  }
                }}
                className={`group rounded-lg p-3 border transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-blue-50/70 border-blue-300'
                    : 'bg-white border-slate-200/80 hover:border-slate-300 hover:bg-slate-50/70'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  {editingId === item.id ? (
                    <div
                      className="flex items-center gap-1 flex-1"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <input
                        type="text"
                        value={editNameValue}
                        onChange={(e) => setEditNameValue(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') commitRename(item.id);
                          if (e.key === 'Escape') setEditingId(null);
                        }}
                        autoFocus
                        className="w-full px-2 py-1 text-xs font-medium bg-white border border-blue-400 rounded focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => commitRename(item.id)}
                        className="p-1 text-emerald-600 hover:bg-emerald-50 rounded cursor-pointer"
                        aria-label="Lưu tên mới"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectList(item.id);
                        onCloseMobile?.();
                      }}
                      className={`text-left text-xs font-semibold leading-snug line-clamp-1 flex-1 cursor-pointer ${
                        isActive ? 'text-blue-950' : 'text-slate-900'
                      }`}
                    >
                      {item.name}
                    </button>
                  )}

                  {editingId !== item.id && (
                    <div className="flex items-center gap-0.5 opacity-80 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity shrink-0">
                      <button
                        type="button"
                        onClick={(e) => startRename(e, item)}
                        className="p-1 text-slate-400 hover:text-slate-700 rounded hover:bg-white cursor-pointer"
                        title="Đổi tên danh sách"
                        aria-label="Đổi tên danh sách"
                      >
                        <Pencil className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onResetListProgress(item.id);
                        }}
                        className="p-1 text-slate-400 hover:text-blue-600 rounded hover:bg-white cursor-pointer"
                        title="Đặt lại vị trí về dòng 1"
                        aria-label="Đặt lại vị trí về dòng 1"
                      >
                        <RotateCcw className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteList(item.id);
                        }}
                        className="p-1 text-slate-400 hover:text-red-600 rounded hover:bg-white cursor-pointer"
                        title="Xóa danh sách"
                        aria-label="Xóa danh sách"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </div>

                <div className="mt-1.5 flex items-center flex-wrap gap-x-1.5 gap-y-0.5 text-[11px] text-slate-500 tabular-nums">
                  <span>{total} dòng</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {currentPos > 0
                      ? `Đã copy ${currentPos}/${total}`
                      : 'Chưa copy'}
                  </span>
                  {item.cycleCount > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{item.cycleCount} lượt</span>
                    </>
                  )}
                </div>

                {total > 0 && (
                  <p className="mt-1.5 text-[11px] text-slate-600 truncate font-mono">
                    Tiếp theo: {nextPreview}
                  </p>
                )}

                <div className="mt-2 h-1 w-full rounded-full bg-slate-200/80 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-200 ${
                      isActive ? 'bg-blue-600' : 'bg-slate-400'
                    }`}
                    style={{ width: `${progressPct}%` }}
                  />
                </div>

                <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-400">
                  <span>{formatRelativeTime(item.updatedAt)}</span>
                  {isActive && (
                    <span className="font-medium text-blue-700">
                      Đang mở
                    </span>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-[296px] shrink-0 h-full">
        {sidebarContent}
      </aside>

      {isOpenMobile && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/35 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <aside className="relative w-[300px] max-w-[85vw] h-full z-10 shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
};
