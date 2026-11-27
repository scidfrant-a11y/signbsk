import type { Member } from '@/hooks/useRoster';

export interface ExportRosterOptions {
  dateKey: string;
  dateLabel: string;
  rows: Member[];
  checkedIds: string[];
  filterLabel?: string;
}

const P = {
  page: '#FCFAF5',
  band: '#F2ECE1',
  grid: '#DED4C2',
  gridSoft: '#ECE5D7',
  ink: '#2B2621',
  inkMid: '#5E564C',
  inkSoft: '#8C8277',
  brand: '#BE5B2C',
  green: '#3F8F63',
  greenTint: '#EDF6F0',
  white: '#FFFFFF',
  pill: '#EDE7DA',
};

const PAGE_W = 1240;
const MARGIN = 64;
const CONTENT_W = PAGE_W - MARGIN * 2;
const TOP_H = 176;
const HEAD_H = 48;
const ROW_H = 46;
const FOOT_H = 60;
const PAGE_H = 1754;

const COLUMNS = [
  { w: 74, label: '簽到', center: true },
  { w: 56, label: '#', center: true },
  { w: 190, label: '公司', center: false },
  { w: 214, label: '英文名', center: false },
  { w: 234, label: '中文名', center: false },
  { w: 344, label: 'Line 名稱', center: false },
];

interface Meta {
  dateLabel: string;
  filterLabel?: string;
  exportedAt: string;
  presentCount: number;
  totalCount: number;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function truncateText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let value = text;
  while (value.length > 1 && ctx.measureText(`${value}…`).width > maxWidth) {
    value = value.slice(0, -1);
  }
  return `${value}…`;
}

function drawTick(ctx: CanvasRenderingContext2D, bx: number, by: number, size: number) {
  ctx.strokeStyle = P.white;
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(bx + size * 0.26, by + size * 0.52);
  ctx.lineTo(bx + size * 0.44, by + size * 0.7);
  ctx.lineTo(bx + size * 0.76, by + size * 0.3);
  ctx.stroke();
}

function nowLabel() {
  const d = new Date();
  const p = (n: number) => `${n}`.padStart(2, '0');
  return `${d.getFullYear()}/${p(d.getMonth() + 1)}/${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

function drawSheet(
  rows: Member[],
  startIndex: number,
  checked: Set<string>,
  meta: Meta,
  pageIndex: number,
  pageCount: number,
  pageH: number,
): HTMLCanvasElement {
  const scale = 2;
  const canvas = document.createElement('canvas');
  canvas.width = PAGE_W * scale;
  canvas.height = Math.round(pageH * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('無法建立畫布');
  ctx.scale(scale, scale);
  ctx.textBaseline = 'middle';

  ctx.fillStyle = P.page;
  ctx.fillRect(0, 0, PAGE_W, pageH);

  /* ---------- 標題區 ---------- */
  ctx.fillStyle = P.brand;
  roundRect(ctx, MARGIN, MARGIN + 4, 7, 58, 3.5);
  ctx.fill();

  ctx.textAlign = 'left';
  ctx.fillStyle = P.ink;
  ctx.font = '600 40px Oswald, "Noto Sans TC", sans-serif';
  ctx.fillText('籃球社簽到表', MARGIN + 24, MARGIN + 26);

  ctx.font = '400 16px "Noto Sans TC", sans-serif';
  ctx.fillStyle = P.inkMid;
  const subtitle = meta.filterLabel
    ? `活動日期：${meta.dateLabel}　·　${meta.filterLabel}`
    : `活動日期：${meta.dateLabel}`;
  ctx.fillText(truncateText(ctx, subtitle, CONTENT_W - 360), MARGIN + 24, MARGIN + 64);

  const rate = meta.totalCount ? Math.round((meta.presentCount / meta.totalCount) * 100) : 0;
  ctx.textAlign = 'right';
  ctx.fillStyle = P.inkSoft;
  ctx.font = '400 13px "Noto Sans TC", sans-serif';
  ctx.fillText('本場簽到', PAGE_W - MARGIN, MARGIN + 12);
  ctx.fillStyle = P.ink;
  ctx.font = '600 30px Oswald, "Noto Sans TC", sans-serif';
  ctx.fillText(`${meta.presentCount} / ${meta.totalCount}`, PAGE_W - MARGIN, MARGIN + 42);
  ctx.fillStyle = P.inkSoft;
  ctx.font = '400 13px "Noto Sans TC", sans-serif';
  ctx.fillText(`出席率 ${rate}%`, PAGE_W - MARGIN, MARGIN + 68);

  ctx.strokeStyle = P.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(MARGIN, TOP_H - 30);
  ctx.lineTo(PAGE_W - MARGIN, TOP_H - 30);
  ctx.stroke();

  /* ---------- 表頭 ---------- */
  ctx.fillStyle = P.band;
  roundRect(ctx, MARGIN, TOP_H, CONTENT_W, HEAD_H, 10);
  ctx.fill();

  let headX = MARGIN;
  ctx.font = '600 14px "Noto Sans TC", sans-serif';
  COLUMNS.forEach((col) => {
    ctx.textAlign = col.center ? 'center' : 'left';
    ctx.fillStyle = P.inkMid;
    ctx.fillText(col.label, col.center ? headX + col.w / 2 : headX + 18, TOP_H + HEAD_H / 2);
    headX += col.w;
  });

  /* ---------- 內容列 ---------- */
  let y = TOP_H + HEAD_H;
  rows.forEach((member, i) => {
    const isOn = checked.has(member.id);
    ctx.fillStyle = isOn ? P.greenTint : P.white;
    ctx.fillRect(MARGIN, y, CONTENT_W, ROW_H);

    ctx.strokeStyle = P.gridSoft;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(MARGIN, y + ROW_H);
    ctx.lineTo(MARGIN + CONTENT_W, y + ROW_H);
    ctx.stroke();

    let x = MARGIN;

    // 簽到勾選框
    const box = 21;
    const bx = x + COLUMNS[0].w / 2 - box / 2;
    const by = y + ROW_H / 2 - box / 2;
    roundRect(ctx, bx, by, box, box, 6);
    if (isOn) {
      ctx.fillStyle = P.green;
      ctx.fill();
      drawTick(ctx, bx, by, box);
    } else {
      ctx.fillStyle = P.white;
      ctx.fill();
      ctx.strokeStyle = P.grid;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    x += COLUMNS[0].w;

    // 序號
    ctx.textAlign = 'center';
    ctx.fillStyle = P.inkSoft;
    ctx.font = '400 14px "Noto Sans TC", sans-serif';
    ctx.fillText(`${startIndex + i + 1}`, x + COLUMNS[1].w / 2, y + ROW_H / 2);
    x += COLUMNS[1].w;

    // 公司標籤
    ctx.font = '500 13px "Noto Sans TC", sans-serif';
    ctx.textAlign = 'left';
    const companyLabel = truncateText(ctx, member.company || '—', COLUMNS[2].w - 56);
    const pillW = Math.min(ctx.measureText(companyLabel).width + 26, COLUMNS[2].w - 36);
    roundRect(ctx, x + 18, y + ROW_H / 2 - 12, pillW, 24, 12);
    ctx.fillStyle = P.pill;
    ctx.fill();
    ctx.fillStyle = P.inkMid;
    ctx.fillText(companyLabel, x + 31, y + ROW_H / 2);
    x += COLUMNS[2].w;

    // 英文名
    ctx.fillStyle = P.ink;
    ctx.font = '500 15px "Noto Sans TC", sans-serif';
    ctx.fillText(truncateText(ctx, member.englishName || '—', COLUMNS[3].w - 36), x + 18, y + ROW_H / 2);
    x += COLUMNS[3].w;

    // 中文名
    ctx.fillStyle = P.ink;
    ctx.font = '400 15px "Noto Sans TC", sans-serif';
    ctx.fillText(truncateText(ctx, member.chineseName || '—', COLUMNS[4].w - 36), x + 18, y + ROW_H / 2);
    x += COLUMNS[4].w;

    // Line 名稱
    ctx.fillStyle = member.lineName ? P.inkMid : P.inkSoft;
    ctx.font = '400 14px "Noto Sans TC", sans-serif';
    ctx.fillText(truncateText(ctx, member.lineName || '—', COLUMNS[5].w - 36), x + 18, y + ROW_H / 2);

    y += ROW_H;
  });

  ctx.strokeStyle = P.gridSoft;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(MARGIN, y);
  ctx.lineTo(MARGIN + CONTENT_W, y);
  ctx.stroke();

  /* ---------- 頁尾 ---------- */
  const footerY = pageH - MARGIN - 18;
  ctx.strokeStyle = P.gridSoft;
  ctx.beginPath();
  ctx.moveTo(MARGIN, footerY - 26);
  ctx.lineTo(PAGE_W - MARGIN, footerY - 26);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = P.inkSoft;
  ctx.font = '400 12px "Noto Sans TC", sans-serif';
  ctx.fillText(`匯出時間：${meta.exportedAt}　·　方格打勾代表已完成簽到`, MARGIN, footerY);

  ctx.textAlign = 'right';
  ctx.fillText(`第 ${pageIndex + 1} / ${pageCount} 頁`, PAGE_W - MARGIN, footerY);

  return canvas;
}

async function ensureFonts() {
  try {
    if (!document.fonts) return;
    await Promise.all([
      document.fonts.load('400 16px "Noto Sans TC"'),
      document.fonts.load('500 16px "Noto Sans TC"'),
      document.fonts.load('600 16px "Noto Sans TC"'),
      document.fonts.load('600 40px Oswald'),
    ]);
    await document.fonts.ready;
  } catch {
    /* 字型載入失敗時退回系統字型 */
  }
}

function downloadUrl(url: string, filename: string) {
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  link.remove();
}

export async function exportRosterPng(options: ExportRosterOptions) {
  await ensureFonts();
  const checked = new Set(options.checkedIds);
  const visibleCount = options.rows.length;
  const meta: Meta = {
    dateLabel: options.dateLabel,
    filterLabel: options.filterLabel,
    exportedAt: nowLabel(),
    presentCount: options.rows.filter((m) => checked.has(m.id)).length,
    totalCount: visibleCount,
  };
  const pageH = TOP_H + HEAD_H + Math.max(visibleCount, 1) * ROW_H + FOOT_H + MARGIN;
  const canvas = drawSheet(options.rows, 0, checked, meta, 0, 1, pageH);
  downloadUrl(canvas.toDataURL('image/png'), `籃球社簽到表_${options.dateKey}.png`);
}

export async function exportRosterPdf(options: ExportRosterOptions) {
  await ensureFonts();
  const checked = new Set(options.checkedIds);
  const meta: Meta = {
    dateLabel: options.dateLabel,
    filterLabel: options.filterLabel,
    exportedAt: nowLabel(),
    presentCount: options.rows.filter((m) => checked.has(m.id)).length,
    totalCount: options.rows.length,
  };

  const rowsPerPage = Math.max(1, Math.floor((PAGE_H - MARGIN - FOOT_H - TOP_H - HEAD_H) / ROW_H));
  const pages: Member[][] = [];
  for (let i = 0; i < options.rows.length; i += rowsPerPage) {
    pages.push(options.rows.slice(i, i + rowsPerPage));
  }
  if (pages.length === 0) pages.push([]);

  const { jsPDF } = await import('jspdf');
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4', compress: true });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();

  pages.forEach((slice, index) => {
    if (index > 0) pdf.addPage();
    const canvas = drawSheet(slice, index * rowsPerPage, checked, meta, index, pages.length, PAGE_H);
    pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, 0, pageWidth, pageHeight, undefined, 'FAST');
  });

  pdf.save(`籃球社簽到表_${options.dateKey}.pdf`);
}