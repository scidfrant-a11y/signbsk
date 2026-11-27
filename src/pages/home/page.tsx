import { useEffect, useMemo, useState } from 'react';
import useRoster, { type Member, todayKey } from '@/hooks/useRoster';
import { exportRosterPdf, exportRosterPng } from '@/utils/exportRoster';
import RosterTable from './components/RosterTable';
import MemberModal from './components/MemberModal';
import ExportMenu, { type ExportKind } from './components/ExportMenu';

const WEEK = ['週日', '週一', '週二', '週三', '週四', '週五', '週六'];

function formatDate(key: string) {
  if (!key) return '';
  const [y, m, d] = key.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return `${y} 年 ${m} 月 ${d} 日（${WEEK[dt.getDay()]}）`;
}

function shiftDate(key: string, days: number) {
  const [y, m, d] = key.split('-').map(Number);
  const dt = new Date(y, m - 1, d + days);
  const mm = `${dt.getMonth() + 1}`.padStart(2, '0');
  const dd = `${dt.getDate()}`.padStart(2, '0');
  return `${dt.getFullYear()}-${mm}-${dd}`;
}

export default function Home() {
  const { members, sessions, date, setDate, checked, toggle, setMany, clearDate, removeSession, upsert, remove } = useRoster();
  const [query, setQuery] = useState('');
  const [company, setCompany] = useState('全部');
  const [editing, setEditing] = useState<Member | null | undefined>(undefined);
  const [deleting, setDeleting] = useState<Member | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [pendingSession, setPendingSession] = useState<string | null>(null);
  const [exporting, setExporting] = useState<ExportKind | null>(null);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(null), 3400);
    return () => clearTimeout(timer);
  }, [notice]);

  const companies = useMemo(() => Array.from(new Set(members.map((m) => m.company))), [members]);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return members.filter((m) => (company === '全部' || m.company === company)
      && (!q || [m.englishName, m.chineseName, m.lineName].some((v) => v.toLowerCase().includes(q))));
  }, [members, query, company]);

  const history = useMemo(
    () => Object.entries(sessions)
      .filter(([, ids]) => ids.length > 0)
      .sort((a, b) => (a[0] < b[0] ? 1 : -1)),
    [sessions],
  );

  const present = checked.length;
  const rate = members.length ? Math.round((present / members.length) * 100) : 0;
  const isToday = date === todayKey();

  const handleExport = async (kind: ExportKind) => {
    if (exporting) return;
    if (filtered.length === 0) {
      setNotice({ ok: false, text: '目前沒有成員可以匯出' });
      return;
    }
    const parts: string[] = [];
    if (company !== '全部') parts.push(`公司：${company}`);
    if (query.trim()) parts.push(`關鍵字：${query.trim()}`);

    setExporting(kind);
    try {
      const payload = {
        dateKey: date,
        dateLabel: formatDate(date),
        rows: filtered,
        checkedIds: checked,
        filterLabel: parts.join('　·　'),
      };
      if (kind === 'png') await exportRosterPng(payload);
      else await exportRosterPdf(payload);
      setNotice({ ok: true, text: `已匯出 ${filtered.length} 位成員的簽到表（${kind.toUpperCase()}）` });
    } catch {
      setNotice({ ok: false, text: '匯出時發生問題，請再試一次' });
    } finally {
      setExporting(null);
    }
  };

  return (
    <div className="min-h-screen bg-background-50 text-foreground-950">
      <header className="border-b border-background-200 bg-background-50">
        <div className="px-4 md:px-8 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 shrink-0 flex items-center justify-center rounded-full bg-primary-500 text-background-50">
              <i className="ri-basketball-line text-xl" />
            </span>
            <div className="min-w-0">
              <h1 className="font-heading text-xl tracking-wide">籃球社簽到表</h1>
              <p className="text-xs text-foreground-600">{formatDate(date)}</p>
            </div>
          </div>
          <ExportMenu count={filtered.length} busy={exporting} onExport={handleExport} />
        </div>
      </header>

      <main className="px-4 md:px-8 py-6 md:py-8 max-w-6xl mx-auto">
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-3 md:gap-4 mb-5">
          <div className="animate-fade-up rounded-lg bg-background-100 p-4 md:p-5">
            <p className="text-xs text-foreground-600">社員總數</p>
            <p className="font-heading text-3xl mt-1">{members.length}</p>
          </div>
          <div className="animate-fade-up rounded-lg bg-accent-500 text-background-50 p-4 md:p-5">
            <p className="text-xs opacity-90">本次已簽到</p>
            <p className="font-heading text-3xl mt-1">{present}</p>
          </div>
          <div className="animate-fade-up rounded-lg bg-background-100 p-4 md:p-5">
            <div className="flex justify-between text-xs text-foreground-600">
              <span>出席率</span><span>{rate}%</span>
            </div>
            <div className="mt-4 h-2 rounded-full bg-background-200 overflow-hidden">
              <div className="h-full bg-primary-500 transition-all" style={{ width: `${rate}%` }} />
            </div>
            <p className="text-xs text-foreground-600 mt-2">
              累計 {history.length} 場活動
            </p>
          </div>
        </section>

        <section className="mb-5 rounded-lg border border-background-200 bg-background-100 p-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-label text-foreground-600 whitespace-nowrap">活動日期</span>
              <div className="flex items-center gap-1 rounded-md border border-background-300 bg-background-50 px-1 py-1">
                <button type="button" onClick={() => setDate(shiftDate(date, -1))} aria-label="前一天" className="w-8 h-8 flex items-center justify-center rounded-md text-foreground-600 hover:bg-background-100 cursor-pointer">
                  <i className="ri-arrow-left-s-line" />
                </button>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => e.target.value && setDate(e.target.value)}
                  className="bg-transparent px-1 py-1 text-sm text-foreground-950 outline-none cursor-pointer"
                />
                <button type="button" onClick={() => setDate(shiftDate(date, 1))} aria-label="後一天" className="w-8 h-8 flex items-center justify-center rounded-md text-foreground-600 hover:bg-background-100 cursor-pointer">
                  <i className="ri-arrow-right-s-line" />
                </button>
              </div>
              {!isToday && (
                <button type="button" onClick={() => setDate(todayKey())} className="whitespace-nowrap cursor-pointer rounded-md bg-secondary-100 px-3 py-1.5 text-xs text-secondary-900 hover:bg-secondary-200">
                  回到今天
                </button>
              )}
            </div>
            <p className="text-xs text-foreground-600">
              {formatDate(date)}<span className="ml-2 text-foreground-900 font-medium">{present} / {members.length} 人簽到</span>
            </p>
          </div>

          {history.length > 0 && (
            <div className="mt-4 pt-3 border-t border-background-200">
              <p className="text-xs font-label text-foreground-600 mb-2">歷史紀錄</p>
              <div className="flex flex-wrap gap-2">
                {history.map(([key, ids]) => (
                  <div
                    key={key}
                    className={`group flex items-center gap-1 rounded-full pl-3 pr-1 py-1 text-xs border ${key === date ? 'bg-primary-500 text-background-50 border-primary-500' : 'bg-background-50 text-foreground-800 border-background-300'}`}
                  >
                    <button type="button" onClick={() => setDate(key)} className="whitespace-nowrap cursor-pointer">
                      {key} · {ids.length} 人
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingSession(key)}
                      aria-label="刪除紀錄"
                      className="w-5 h-5 flex items-center justify-center rounded-full opacity-60 hover:opacity-100 hover:bg-background-950/10 cursor-pointer"
                    >
                      <i className="ri-close-line" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        <section className="rounded-lg border border-background-200 bg-background-50 overflow-hidden">
          <div className="flex flex-col lg:flex-row lg:items-center gap-3 p-4 border-b border-background-200">
            <div className="relative flex-1 min-w-0">
              <i className="ri-search-line absolute left-3 top-1/2 -translate-y-1/2 text-foreground-400 text-sm" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="搜尋英文名、中文名或 Line 名稱"
                className="w-full box-border rounded-md border border-background-300 bg-background-50 pl-9 pr-3 py-2 text-sm outline-none focus:border-primary-400"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex rounded-full bg-background-100 px-1 py-1">
                {['全部', ...companies].map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCompany(c)}
                    className={`whitespace-nowrap cursor-pointer rounded-full px-3 py-1 text-xs ${company === c ? 'bg-secondary-500 text-background-50' : 'text-foreground-700'}`}
                  >
                    {c}
                  </button>
                ))}
              </div>
              <button type="button" onClick={() => setConfirmClear(true)} className="whitespace-nowrap cursor-pointer rounded-md border border-background-300 px-3 py-2 text-sm text-foreground-700 hover:bg-background-100">
                <i className="ri-refresh-line mr-1" />清除本日簽到
              </button>
              <button type="button" onClick={() => setEditing(null)} className="whitespace-nowrap cursor-pointer rounded-md bg-primary-500 px-4 py-2 text-sm text-background-50 hover:bg-primary-600">
                <i className="ri-user-add-line mr-1" />新增成員
              </button>
            </div>
          </div>
          <RosterTable
            members={filtered}
            checked={checked}
            onToggle={toggle}
            onToggleAll={(v) => setMany(filtered.map((m) => m.id), v)}
            onEdit={(m) => setEditing(m)}
            onDelete={(m) => setDeleting(m)}
          />
        </section>
        <p className="mt-3 text-xs text-foreground-500">
          點擊任一列即可勾選簽到；每切換一個日期就是一份獨立的簽到紀錄，資料會自動保存在此裝置上。
        </p>
      </main>

      {editing !== undefined && (
        <MemberModal
          member={editing}
          companies={companies}
          onClose={() => setEditing(undefined)}
          onSave={(m) => { upsert(m); setEditing(undefined); }}
        />
      )}

      {notice && (
        <div
          className={`animate-fade-up fixed bottom-6 left-1/2 -translate-x-1/2 z-[60] flex items-center gap-2 whitespace-nowrap rounded-full px-4 py-2 text-sm ${notice.ok ? 'bg-foreground-950 text-background-50' : 'bg-primary-600 text-background-50'}`}
        >
          <i className={notice.ok ? 'ri-checkbox-circle-line' : 'ri-error-warning-line'} />
          {notice.text}
        </div>
      )}

      {(deleting || confirmClear || pendingSession) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground-950/40 px-4">
          <div className="animate-fade-up w-full max-w-sm rounded-lg bg-background-50 p-6 border border-background-200">
            <h2 className="font-heading text-lg">
              {deleting ? '刪除成員' : pendingSession ? '刪除簽到紀錄' : '清除本日簽到'}
            </h2>
            <p className="mt-2 text-sm text-foreground-700">
              {deleting && `確定要將「${deleting.chineseName}」從名單中移除嗎？所有日期的紀錄也會一併移除。`}
              {pendingSession && `確定要刪除 ${pendingSession} 這天的簽到紀錄嗎？`}
              {!deleting && !pendingSession && `確定要清除 ${formatDate(date)} 的所有簽到狀態嗎？`}
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" onClick={() => { setDeleting(null); setConfirmClear(false); setPendingSession(null); }} className="whitespace-nowrap cursor-pointer rounded-md px-4 py-2 text-sm text-foreground-700 hover:bg-background-100">取消</button>
              <button
                type="button"
                onClick={() => {
                  if (deleting) remove(deleting.id);
                  else if (pendingSession) {
                    removeSession(pendingSession);
                    if (pendingSession === date) setDate(todayKey());
                  } else clearDate();
                  setDeleting(null);
                  setConfirmClear(false);
                  setPendingSession(null);
                }}
                className="whitespace-nowrap cursor-pointer rounded-md bg-primary-500 px-4 py-2 text-sm text-background-50 hover:bg-primary-600"
              >
                確定
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}