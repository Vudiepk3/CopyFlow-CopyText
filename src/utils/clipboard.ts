import { ParseOptions } from '../types/clipboard';

export function parseLines(rawText: string, options: ParseOptions): string[] {
  if (!rawText) return [];

  if (options.splitByBlankLine) {
    const blocks = rawText.split(/\r?\n[ \t]*\r?\n+/);
    return blocks
      .map((block) => {
        if (!options.trimLines) return block.replace(/^\r?\n+|\r?\n+$/g, '');
        return block
          .split(/\r?\n/)
          .map((line) => line.trim())
          .join('\n')
          .trim();
      })
      .filter((block) => block.length > 0);
  }

  const split = rawText.split(/\r?\n/);
  const mapped = options.trimLines ? split.map((line) => line.trim()) : split;
  return options.skipEmptyLines
    ? mapped.filter((line) => line.length > 0)
    : mapped;
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to execCommand fallback for restricted iframe contexts
    }
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.left = '-9999px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    textarea.setSelectionRange(0, textarea.value.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function clampIndex(index: number, length: number): number {
  if (length <= 0) return 0;
  return ((index % length) + length) % length;
}

export function formatRelativeTime(timestamp: number): string {
  const diffMs = Date.now() - timestamp;
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'Vừa xong';
  if (diffMin < 60) return `${diffMin} phút trước`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} giờ trước`;

  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(timestamp));
}

export function generateDefaultListName(rawText: string, existingCount: number): string {
  const firstLine = parseLines(rawText, { skipEmptyLines: true, trimLines: true })[0];
  if (firstLine) {
    const clean = firstLine.length > 26 ? `${firstLine.slice(0, 26)}…` : firstLine;
    return `Đợt #${existingCount + 1} · ${clean}`;
  }
  const now = new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date());
  return `Danh sách #${existingCount + 1} (${now})`;
}
