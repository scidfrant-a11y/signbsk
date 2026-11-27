import { useEffect, useRef, useState } from 'react';

export type ExportKind = 'png' | 'pdf';

interface Props {
  count: number;
  busy: ExportKind | null;
  onExport: (kind: ExportKind) => void;
}

const ITEMS: { kind: ExportKind; icon: string; title: string; desc: string }[] = [
  { kind: 'png', icon: 'ri-image-line', title: '匯出 PNG 圖片', desc: '適合傳到群組或貼成圖片' },
  { kind: 'pdf', icon: 'ri-file-pdf-2-line', title: '匯出 PDF 文件', desc: 'A4 版面，可直接列印' },
];

export default function ExportMenu({ count, busy, onExport }: Props) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return undefined;
    const handleDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleDown);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleDown);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const disabled = count === 0 || busy !== null;

  return (
    <div className="relative" ref={wrapRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex items-center gap-2 whitespace-nowrap cursor-pointer rounded-md border border-background-300 bg-background-50 px-3.5 py-2 text-sm text-foreground-800 hover:bg-background-100"
      >
        {busy ? (
          <i className="ri-loader-4-line animate-spin text-base" />
        ) : (
          <i className="ri-download-2-line text-base" />
        )}
        <span>{busy ? '匯出中…' : '匯出'}</span>
        <i className={`ri-arrow-down-s-line text-base text-foreground-500 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div
          role="menu"
          className="animate-fade-up absolute right-0 mt-2 z-40 w-64 box-border rounded-lg border border-background-200 bg-background-50 p-1.5"
        >
          <p className="px-3 pt-2 pb-1 text-xs text-foreground-600">
            {count > 0 ? `匯出目前名單 ${count} 位成員` : '目前沒有成員可以匯出'}
          </p>
          {ITEMS.map((item) => (
            <button
              key={item.kind}
              type="button"
              role="menuitem"
              disabled={disabled}
              onClick={() => {
                setOpen(false);
                onExport(item.kind);
              }}
              className="w-full box-border flex items-start gap-3 rounded-md px-3 py-2.5 text-left cursor-pointer hover:bg-background-100 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <span className="w-9 h-9 shrink-0 flex items-center justify-center rounded-md bg-primary-100 text-primary-700">
                <i className={`${item.icon} text-lg`} />
              </span>
              <span className="min-w-0">
                <span className="block text-sm text-foreground-950 whitespace-nowrap">{item.title}</span>
                <span className="block text-xs text-foreground-600">{item.desc}</span>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}