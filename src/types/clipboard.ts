export interface SavedList {
  id: string;
  name: string;
  rawText: string;
  nextIndex: number;
  lastCopiedIndex: number | null;
  cycleCount: number;
  skipEmptyLines: boolean;
  trimLines: boolean;
  splitByBlankLine?: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface ParseOptions {
  skipEmptyLines: boolean;
  trimLines: boolean;
  splitByBlankLine?: boolean;
}

export interface WorkspaceSnapshot {
  activeListId: string | null;
  draftText: string;
  nextIndex: number;
  lastCopiedIndex: number | null;
  cycleCount: number;
  skipEmptyLines: boolean;
  trimLines: boolean;
  splitByBlankLine?: boolean;
}
