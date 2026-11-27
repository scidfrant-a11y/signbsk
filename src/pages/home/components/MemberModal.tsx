import { useState, type FormEvent } from 'react';
import type { Member } from '@/hooks/useRoster';

interface Props {
  member: Member | null;
  companies: string[];
  onClose: () => void;
  onSave: (m: Member) => void;
}

const fields: { key: keyof Omit<Member, 'id'>; label: string; required?: boolean }[] = [
  { key: 'company', label: '公司', required: true },
  { key: 'englishName', label: '英文名' },
  { key: 'chineseName', label: '中文名', required: true },
  { key: 'lineName', label: 'Line 名稱' },
];

export default function MemberModal({ member, companies, onClose, onSave }: Props) {
  const [form, setForm] = useState<Member>(
    member ?? { id: '', company: companies[0] ?? '', englishName: '', chineseName: '', lineName: '' },
  );
  const [error, setError] = useState('');

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!form.company.trim() || !form.chineseName.trim()) {
      setError('請填寫公司與中文名');
      return;
    }
    onSave({ ...form, id: form.id || `m${Date.now()}` });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground-950/40 px-4" onClick={onClose}>
      <form
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        className="animate-fade-up w-full max-w-md rounded-lg bg-background-50 p-5 md:p-6 border border-background-200"
      >
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-heading text-lg text-foreground-950">{member ? '編輯成員' : '新增成員'}</h2>
          <button type="button" onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-md text-foreground-600 hover:bg-background-100 cursor-pointer">
            <i className="ri-close-line text-lg" />
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {fields.map((f) => (
            <label key={f.key} className="min-w-0 block">
              <span className="text-xs font-label text-foreground-700">
                {f.label}
                {f.required && <span className="text-primary-600"> *</span>}
              </span>
              <input
                list={f.key === 'company' ? 'company-list' : undefined}
                value={form[f.key]}
                onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                className="mt-1 w-full box-border rounded-md border border-background-300 bg-background-50 px-3 py-2 text-sm text-foreground-950 outline-none focus:border-primary-400 focus:ring-2 focus:ring-primary-100"
              />
            </label>
          ))}
          <datalist id="company-list">
            {companies.map((c) => <option key={c} value={c} />)}
          </datalist>
        </div>
        {error && <p className="mt-3 text-xs text-primary-700">{error}</p>}
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="whitespace-nowrap cursor-pointer rounded-md px-4 py-2 text-sm text-foreground-700 hover:bg-background-100">取消</button>
          <button type="submit" className="whitespace-nowrap cursor-pointer rounded-md bg-primary-500 px-4 py-2 text-sm text-background-50 hover:bg-primary-600">儲存</button>
        </div>
      </form>
    </div>
  );
}