import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Bookmark, Menu } from 'lucide-react';
import { CopyStage } from './components/CopyStage';
import { InputAndQueue } from './components/InputAndQueue';
import { SavedListsSidebar } from './components/SavedListsSidebar';
import { SavedList, WorkspaceSnapshot } from './types/clipboard';
import {
  clampIndex,
  copyTextToClipboard,
  generateDefaultListName,
  parseLines,
} from './utils/clipboard';

const SAVED_LISTS_KEY = 'copyflow_saved_lists_v1';
const WORKSPACE_KEY = 'copyflow_workspace_v1';

function loadSavedLists(): SavedList[] {
  try {
    const raw = localStorage.getItem(SAVED_LISTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadWorkspace(): WorkspaceSnapshot {
  const fallback: WorkspaceSnapshot = {
    activeListId: null,
    draftText: '',
    nextIndex: 0,
    lastCopiedIndex: null,
    cycleCount: 0,
    skipEmptyLines: true,
    trimLines: true,
    splitByBlankLine: false,
  };
  try {
    const raw = localStorage.getItem(WORKSPACE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return { ...fallback, ...parsed };
  } catch {
    return fallback;
  }
}

export default function App() {
  const [savedLists, setSavedLists] = useState<SavedList[]>(() =>
    loadSavedLists()
  );
  const [workspace, setWorkspace] = useState<WorkspaceSnapshot>(() => {
    const ws = loadWorkspace();
    const lists = loadSavedLists();
    if (ws.activeListId) {
      const found = lists.find((item) => item.id === ws.activeListId);
      if (found) {
        return {
          activeListId: found.id,
          draftText: found.rawText,
          nextIndex: found.nextIndex,
          lastCopiedIndex: found.lastCopiedIndex,
          cycleCount: found.cycleCount,
          skipEmptyLines: found.skipEmptyLines,
          trimLines: found.trimLines,
          splitByBlankLine: Boolean(found.splitByBlankLine),
        };
      }
      return { ...ws, activeListId: null };
    }
    return ws;
  });

  const [justCopiedPulse, setJustCopiedPulse] = useState(false);
  const [wrappedNotice, setWrappedNotice] = useState(false);
  const [copyError, setCopyError] = useState<string | null>(null);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const pulseTimerRef = useRef<number | null>(null);
  const wrapTimerRef = useRef<number | null>(null);

  const lines = useMemo(
    () =>
      parseLines(workspace.draftText, {
        skipEmptyLines: workspace.skipEmptyLines,
        trimLines: workspace.trimLines,
        splitByBlankLine: Boolean(workspace.splitByBlankLine),
      }),
    [
      workspace.draftText,
      workspace.skipEmptyLines,
      workspace.trimLines,
      workspace.splitByBlankLine,
    ]
  );

  const activeSavedList = useMemo(
    () => savedLists.find((l) => l.id === workspace.activeListId) ?? null,
    [savedLists, workspace.activeListId]
  );

  // Persist savedLists to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(SAVED_LISTS_KEY, JSON.stringify(savedLists));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [savedLists]);

  // Persist workspace snapshot to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(WORKSPACE_KEY, JSON.stringify(workspace));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [workspace]);

  // Helper to update workspace and sync back into active SavedList if one is selected
  const updateWorkspaceAndSync = useCallback(
    (updater: (prev: WorkspaceSnapshot) => WorkspaceSnapshot) => {
      setWorkspace((prev) => {
        const next = updater(prev);
        if (next.activeListId) {
          setSavedLists((prevLists) =>
            prevLists.map((item) =>
              item.id === next.activeListId
                ? {
                    ...item,
                    rawText: next.draftText,
                    nextIndex: next.nextIndex,
                    lastCopiedIndex: next.lastCopiedIndex,
                    cycleCount: next.cycleCount,
                    skipEmptyLines: next.skipEmptyLines,
                    trimLines: next.trimLines,
                    splitByBlankLine: Boolean(next.splitByBlankLine),
                    updatedAt: Date.now(),
                  }
                : item
            )
          );
        }
        return next;
      });
    },
    []
  );

  const triggerCopiedFeedback = useCallback((didWrap: boolean) => {
    setCopyError(null);
    setJustCopiedPulse(true);
    if (pulseTimerRef.current) window.clearTimeout(pulseTimerRef.current);
    pulseTimerRef.current = window.setTimeout(() => {
      setJustCopiedPulse(false);
    }, 1100);

    if (didWrap) {
      setWrappedNotice(true);
      if (wrapTimerRef.current) window.clearTimeout(wrapTimerRef.current);
      wrapTimerRef.current = window.setTimeout(() => {
        setWrappedNotice(false);
      }, 2800);
    } else {
      setWrappedNotice(false);
    }
  }, []);

  const handleCopyNext = useCallback(async () => {
    if (lines.length === 0) return;
    const total = lines.length;
    const currentTargetIdx = clampIndex(workspace.nextIndex, total);
    const wordToCopy = lines[currentTargetIdx];

    const ok = await copyTextToClipboard(wordToCopy);
    if (!ok) {
      setCopyError('Trình duyệt chặn quyền ghi bộ nhớ tạm. Hãy thử bấm Copy lại.');
      return;
    }

    const willWrap = currentTargetIdx + 1 >= total;
    const upcomingIndex = willWrap ? 0 : currentTargetIdx + 1;

    updateWorkspaceAndSync((prev) => ({
      ...prev,
      lastCopiedIndex: currentTargetIdx,
      nextIndex: upcomingIndex,
      cycleCount: willWrap ? prev.cycleCount + 1 : prev.cycleCount,
    }));

    triggerCopiedFeedback(willWrap);
  }, [lines, workspace.nextIndex, updateWorkspaceAndSync, triggerCopiedFeedback]);

  const handleCopyCurrentAgain = useCallback(async () => {
    if (
      lines.length === 0 ||
      workspace.lastCopiedIndex === null ||
      workspace.lastCopiedIndex >= lines.length
    ) {
      return;
    }
    const word = lines[workspace.lastCopiedIndex];
    const ok = await copyTextToClipboard(word);
    if (!ok) {
      setCopyError('Không thể truy cập bộ nhớ tạm.');
      return;
    }
    triggerCopiedFeedback(false);
  }, [lines, workspace.lastCopiedIndex, triggerCopiedFeedback]);

  const handleJumpAndCopyLine = useCallback(
    async (index: number) => {
      if (lines.length === 0 || index < 0 || index >= lines.length) return;
      const word = lines[index];
      const ok = await copyTextToClipboard(word);
      if (!ok) {
        setCopyError('Không thể truy cập bộ nhớ tạm.');
        return;
      }

      const willWrap = index + 1 >= lines.length;
      const upcoming = willWrap ? 0 : index + 1;

      updateWorkspaceAndSync((prev) => ({
        ...prev,
        lastCopiedIndex: index,
        nextIndex: upcoming,
        cycleCount: willWrap ? prev.cycleCount + 1 : prev.cycleCount,
      }));
      triggerCopiedFeedback(willWrap);
    },
    [lines, updateWorkspaceAndSync, triggerCopiedFeedback]
  );

  const handleStepBack = useCallback(() => {
    if (lines.length === 0) return;
    const total = lines.length;
    updateWorkspaceAndSync((prev) => ({
      ...prev,
      nextIndex: clampIndex(prev.nextIndex - 1, total),
    }));
    setWrappedNotice(false);
  }, [lines.length, updateWorkspaceAndSync]);

  const handleSkipNext = useCallback(() => {
    if (lines.length === 0) return;
    const total = lines.length;
    updateWorkspaceAndSync((prev) => ({
      ...prev,
      nextIndex: clampIndex(prev.nextIndex + 1, total),
    }));
    setWrappedNotice(false);
  }, [lines.length, updateWorkspaceAndSync]);

  const handleResetToStart = useCallback(() => {
    updateWorkspaceAndSync((prev) => ({
      ...prev,
      nextIndex: 0,
      lastCopiedIndex: null,
    }));
    setWrappedNotice(false);
    setCopyError(null);
  }, [updateWorkspaceAndSync]);

  const handleChangeText = useCallback(
    (newText: string) => {
      updateWorkspaceAndSync((prev) => {
        const nextLines = parseLines(newText, {
          skipEmptyLines: prev.skipEmptyLines,
          trimLines: prev.trimLines,
          splitByBlankLine: Boolean(prev.splitByBlankLine),
        });
        const total = nextLines.length;
        if (total === 0) {
          return {
            ...prev,
            draftText: newText,
            nextIndex: 0,
            lastCopiedIndex: null,
          };
        }
        return {
          ...prev,
          draftText: newText,
          nextIndex: prev.nextIndex >= total ? 0 : prev.nextIndex,
          lastCopiedIndex:
            prev.lastCopiedIndex !== null && prev.lastCopiedIndex < total
              ? prev.lastCopiedIndex
              : null,
        };
      });
    },
    [updateWorkspaceAndSync]
  );

  const handleClearText = useCallback(() => {
    updateWorkspaceAndSync((prev) => ({
      ...prev,
      draftText: '',
      nextIndex: 0,
      lastCopiedIndex: null,
      cycleCount: 0,
    }));
    setWrappedNotice(false);
    setCopyError(null);
  }, [updateWorkspaceAndSync]);

  const handleToggleSkipEmpty = useCallback(
    (val: boolean) => {
      updateWorkspaceAndSync((prev) => {
        const nextLines = parseLines(prev.draftText, {
          skipEmptyLines: val,
          trimLines: prev.trimLines,
          splitByBlankLine: Boolean(prev.splitByBlankLine),
        });
        const total = nextLines.length;
        return {
          ...prev,
          skipEmptyLines: val,
          nextIndex: total > 0 ? clampIndex(prev.nextIndex, total) : 0,
          lastCopiedIndex:
            prev.lastCopiedIndex !== null && prev.lastCopiedIndex < total
              ? prev.lastCopiedIndex
              : null,
        };
      });
    },
    [updateWorkspaceAndSync]
  );

  const handleToggleTrimLines = useCallback(
    (val: boolean) => {
      updateWorkspaceAndSync((prev) => {
        const nextLines = parseLines(prev.draftText, {
          skipEmptyLines: prev.skipEmptyLines,
          trimLines: val,
          splitByBlankLine: Boolean(prev.splitByBlankLine),
        });
        const total = nextLines.length;
        return {
          ...prev,
          trimLines: val,
          nextIndex: total > 0 ? clampIndex(prev.nextIndex, total) : 0,
          lastCopiedIndex:
            prev.lastCopiedIndex !== null && prev.lastCopiedIndex < total
              ? prev.lastCopiedIndex
              : null,
        };
      });
    },
    [updateWorkspaceAndSync]
  );

  const handleToggleSplitByBlankLine = useCallback(
    (val: boolean) => {
      updateWorkspaceAndSync((prev) => {
        const nextLines = parseLines(prev.draftText, {
          skipEmptyLines: prev.skipEmptyLines,
          trimLines: prev.trimLines,
          splitByBlankLine: val,
        });
        const total = nextLines.length;
        return {
          ...prev,
          splitByBlankLine: val,
          nextIndex: total > 0 ? clampIndex(prev.nextIndex, total) : 0,
          lastCopiedIndex:
            prev.lastCopiedIndex !== null && prev.lastCopiedIndex < total
              ? prev.lastCopiedIndex
              : null,
        };
      });
    },
    [updateWorkspaceAndSync]
  );

  const handleSaveAsNewList = useCallback(
    (customName: string) => {
      const now = Date.now();
      const id =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `list_${now}_${Math.random().toString(36).slice(2, 7)}`;

      const name =
        customName ||
        generateDefaultListName(workspace.draftText, savedLists.length);

      const newList: SavedList = {
        id,
        name,
        rawText: workspace.draftText,
        nextIndex: workspace.nextIndex,
        lastCopiedIndex: workspace.lastCopiedIndex,
        cycleCount: workspace.cycleCount,
        skipEmptyLines: workspace.skipEmptyLines,
        trimLines: workspace.trimLines,
        splitByBlankLine: Boolean(workspace.splitByBlankLine),
        createdAt: now,
        updatedAt: now,
      };

      setSavedLists((prev) => [newList, ...prev]);
      setWorkspace((prev) => ({
        ...prev,
        activeListId: id,
      }));
    },
    [workspace, savedLists.length]
  );

  const handleSelectSavedList = useCallback(
    (id: string) => {
      const target = savedLists.find((item) => item.id === id);
      if (!target) return;
      const targetLines = parseLines(target.rawText, {
        skipEmptyLines: target.skipEmptyLines,
        trimLines: target.trimLines,
        splitByBlankLine: Boolean(target.splitByBlankLine),
      });
      const total = targetLines.length;
      setWorkspace({
        activeListId: target.id,
        draftText: target.rawText,
        nextIndex: total > 0 ? clampIndex(target.nextIndex, total) : 0,
        lastCopiedIndex:
          target.lastCopiedIndex !== null && target.lastCopiedIndex < total
            ? target.lastCopiedIndex
            : null,
        cycleCount: target.cycleCount,
        skipEmptyLines: target.skipEmptyLines,
        trimLines: target.trimLines,
        splitByBlankLine: Boolean(target.splitByBlankLine),
      });
      setWrappedNotice(false);
      setCopyError(null);
    },
    [savedLists]
  );

  const handleCreateNewDraft = useCallback(() => {
    setWorkspace({
      activeListId: null,
      draftText: '',
      nextIndex: 0,
      lastCopiedIndex: null,
      cycleCount: 0,
      skipEmptyLines: true,
      trimLines: true,
      splitByBlankLine: false,
    });
    setWrappedNotice(false);
    setCopyError(null);
  }, []);

  const handleRenameList = useCallback((id: string, newName: string) => {
    setSavedLists((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, name: newName, updatedAt: Date.now() } : item
      )
    );
  }, []);

  const handleResetListProgress = useCallback(
    (id: string) => {
      setSavedLists((prev) =>
        prev.map((item) =>
          item.id === id
            ? {
                ...item,
                nextIndex: 0,
                lastCopiedIndex: null,
                cycleCount: 0,
                updatedAt: Date.now(),
              }
            : item
        )
      );
      if (workspace.activeListId === id) {
        setWorkspace((prev) => ({
          ...prev,
          nextIndex: 0,
          lastCopiedIndex: null,
          cycleCount: 0,
        }));
      }
    },
    [workspace.activeListId]
  );

  const handleDeleteList = useCallback(
    (id: string) => {
      setSavedLists((prev) => prev.filter((item) => item.id !== id));
      if (workspace.activeListId === id) {
        setWorkspace((prev) => ({
          ...prev,
          activeListId: null,
        }));
      }
    },
    [workspace.activeListId]
  );

  // Global Space shortcut when outside inputs/buttons
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Space') return;
      const target = e.target as HTMLElement | null;
      if (!target) return;
      const tag = target.tagName;
      if (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'BUTTON' ||
        tag === 'A' ||
        tag === 'SELECT' ||
        target.isContentEditable
      ) {
        return;
      }
      e.preventDefault();
      handleCopyNext();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleCopyNext]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Top Bar: clean 3-zone SaaS layout */}
      <header className="h-14 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-8 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setMobileSidebarOpen(true)}
            className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md cursor-pointer"
            aria-label="Mở danh sách đã lưu"
          >
            <Menu className="w-4 h-4" />
          </button>

          <span className="text-base font-bold tracking-tight text-slate-900 font-display whitespace-nowrap shrink-0">
            CopyFlow
          </span>
        </div>

        <div className="hidden md:flex items-center gap-2 text-xs text-slate-500 truncate max-w-md">
          <span>
            {activeSavedList ? activeSavedList.name : 'Bản nháp hiện tại'}
          </span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">
            {lines.length > 0
              ? `Vị trí tiếp theo: Dòng ${(workspace.nextIndex % lines.length) + 1}/${lines.length}`
              : 'Chưa có danh sách'}
          </span>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setMobileSidebarOpen(true)}
            className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Bookmark className="w-3.5 h-3.5" />
            <span>Đã lưu ({savedLists.length})</span>
          </button>

          <button
            type="button"
            onClick={handleCreateNewDraft}
            className="hidden sm:inline-flex items-center px-3.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Tạo bản nháp mới
          </button>
        </div>
      </header>

      {/* Main Workspace Canvas */}
      <div className="flex-1 flex min-h-0">
        <SavedListsSidebar
          lists={savedLists}
          activeListId={workspace.activeListId}
          onSelectList={handleSelectSavedList}
          onCreateNewDraft={handleCreateNewDraft}
          onRenameList={handleRenameList}
          onResetListProgress={handleResetListProgress}
          onDeleteList={handleDeleteList}
          isOpenMobile={mobileSidebarOpen}
          onCloseMobile={() => setMobileSidebarOpen(false)}
        />

        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 overflow-y-auto">
          <div className="max-w-5xl mx-auto space-y-5">
            <CopyStage
              lines={lines}
              lastCopiedIndex={workspace.lastCopiedIndex}
              nextIndex={workspace.nextIndex}
              cycleCount={workspace.cycleCount}
              justCopiedPulse={justCopiedPulse}
              wrappedNotice={wrappedNotice}
              copyError={copyError}
              onCopyNext={handleCopyNext}
              onCopyCurrentAgain={handleCopyCurrentAgain}
              onStepBack={handleStepBack}
              onSkipNext={handleSkipNext}
              onResetToStart={handleResetToStart}
            />

            <InputAndQueue
              rawText={workspace.draftText}
              lines={lines}
              lastCopiedIndex={workspace.lastCopiedIndex}
              nextIndex={workspace.nextIndex}
              skipEmptyLines={workspace.skipEmptyLines}
              trimLines={workspace.trimLines}
              splitByBlankLine={Boolean(workspace.splitByBlankLine)}
              activeListName={activeSavedList?.name ?? null}
              onChangeText={handleChangeText}
              onClearText={handleClearText}
              onToggleSkipEmpty={handleToggleSkipEmpty}
              onToggleTrimLines={handleToggleTrimLines}
              onToggleSplitByBlankLine={handleToggleSplitByBlankLine}
              onSaveAsNewList={handleSaveAsNewList}
              onJumpAndCopyLine={handleJumpAndCopyLine}
            />
          </div>
        </main>
      </div>
    </div>
  );
}
