import type { Member } from '@/hooks/useRoster';

interface Props {
  members: Member[];
  checked: string[];
  onToggle: (id: string) => void;
  onToggleAll: (value: boolean) => void;
  onEdit: (m: Member) => void;
  onDelete: (m: Member) => void;
}

function CheckBox({ on }: { on: boolean }) {
  return (
    <span className={`w-6 h-6 flex items-center justify-center rounded-md border-2 transition-colors ${on ? 'bg-accent-500 border-accent-500 text-background-50' : 'border-background-300 bg-background-50'}`}>
      {on && <i className="ri-check-line text-base" />}
    </span>
  );
}

export default function RosterTable({ members, checked, onToggle, onToggleAll, onEdit, onDelete }: Props) {
  const allOn = members.length > 0 && members.every((m) => checked.includes(m.id));

  if (members.length === 0) {
    return <div className="py-16 text-center text-sm text-foreground-600">找不到符合的成員</div>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[720px] text-sm">
        <thead>
          <tr className="bg-background-100 text-left text-xs font-label text-foreground-700">
            <th className="w-14 px-4 py-3">
              <button type="button" onClick={() => onToggleAll(!allOn)} className="cursor-pointer" aria-label="全選">
                <CheckBox on={allOn} />
              </button>
            </th>
            <th className="w-12 px-2 py-3">#</th>
            <th className="px-3 py-3">公司</th>
            <th className="px-3 py-3">英文名</th>
            <th className="px-3 py-3">中文名</th>
            <th className="px-3 py-3">Line 名稱</th>
            <th className="w-24 px-3 py-3 text-right">操作</th>
          </tr>
        </thead>
        <tbody>
          {members.map((m, i) => {
            const on = checked.includes(m.id);
            return (
              <tr
                key={m.id}
                onClick={() => onToggle(m.id)}
                className={`cursor-pointer border-t border-background-200 transition-colors ${on ? 'bg-accent-50' : 'hover:bg-background-100/60'}`}
              >
                <td className="px-4 py-3"><CheckBox on={on} /></td>
                <td className="px-2 py-3 text-foreground-500">{i + 1}</td>
                <td className="px-3 py-3">
                  <span className="rounded-full bg-secondary-100 px-2.5 py-0.5 text-xs text-secondary-900 whitespace-nowrap">{m.company}</span>
                </td>
                <td className="px-3 py-3 text-foreground-950 font-medium">{m.englishName || '—'}</td>
                <td className="px-3 py-3 text-foreground-900">{m.chineseName}</td>
                <td className="px-3 py-3 text-foreground-700">{m.lineName || <span className="text-foreground-400">—</span>}</td>
                <td className="px-3 py-3">
                  <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
                    <button type="button" onClick={() => onEdit(m)} aria-label="編輯" className="w-8 h-8 flex items-center justify-center rounded-md text-foreground-600 hover:bg-background-200 cursor-pointer">
                      <i className="ri-edit-line" />
                    </button>
                    <button type="button" onClick={() => onDelete(m)} aria-label="刪除" className="w-8 h-8 flex items-center justify-center rounded-md text-foreground-600 hover:bg-primary-100 hover:text-primary-700 cursor-pointer">
                      <i className="ri-delete-bin-line" />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}