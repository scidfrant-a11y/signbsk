import { useCallback, useEffect, useMemo, useState } from 'react';
import { initialMembers } from '@/mocks/members';

export interface Member {
  id: string;
  company: string;
  englishName: string;
  chineseName: string;
  lineName: string;
}

type Sessions = Record<string, string[]>;

interface RosterData {
  members: Member[];
  sessions: Sessions;
}

interface StoredData extends Partial<RosterData> {
  checked?: string[];
}

const DB_NAME = 'basketball-roster';
const STORE = 'kv';
const KEY = 'roster';

export function todayKey() {
  const d = new Date();
  const m = `${d.getMonth() + 1}`.padStart(2, '0');
  const day = `${d.getDate()}`.padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function load(): Promise<StoredData | null> {
  const db = await openDb();
  return new Promise((resolve) => {
    const req = db.transaction(STORE).objectStore(STORE).get(KEY);
    req.onsuccess = () => resolve((req.result as StoredData) ?? null);
    req.onerror = () => resolve(null);
  });
}

async function save(data: RosterData) {
  const db = await openDb();
  db.transaction(STORE, 'readwrite').objectStore(STORE).put(data, KEY);
}

export default function useRoster() {
  const [members, setMembers] = useState<Member[]>(initialMembers);
  const [sessions, setSessions] = useState<Sessions>({});
  const [date, setDate] = useState(todayKey());
  const [ready, setReady] = useState(false);

  useEffect(() => {
    load()
      .then((data) => {
        if (!data) return;
        if (data.members) setMembers(data.members);
        if (data.sessions) setSessions(data.sessions);
        else if (data.checked?.length) setSessions({ [todayKey()]: data.checked });
      })
      .catch(() => undefined)
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (ready) save({ members, sessions }).catch(() => undefined);
  }, [members, sessions, ready]);

  const checked = useMemo(() => sessions[date] ?? [], [sessions, date]);

  const toggle = useCallback((id: string) => {
    setSessions((prev) => {
      const list = prev[date] ?? [];
      return { ...prev, [date]: list.includes(id) ? list.filter((x) => x !== id) : [...list, id] };
    });
  }, [date]);

  const setMany = useCallback((ids: string[], value: boolean) => {
    setSessions((prev) => {
      const list = prev[date] ?? [];
      return { ...prev, [date]: value ? Array.from(new Set([...list, ...ids])) : list.filter((x) => !ids.includes(x)) };
    });
  }, [date]);

  const clearDate = useCallback(() => {
    setSessions((prev) => ({ ...prev, [date]: [] }));
  }, [date]);

  const removeSession = useCallback((key: string) => {
    setSessions((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }, []);

  const upsert = useCallback((m: Member) => {
    setMembers((prev) => (prev.some((x) => x.id === m.id) ? prev.map((x) => (x.id === m.id ? m : x)) : [...prev, m]));
  }, []);

  const remove = useCallback((id: string) => {
    setMembers((prev) => prev.filter((x) => x.id !== id));
    setSessions((prev) => {
      const next: Sessions = {};
      Object.entries(prev).forEach(([k, v]) => { next[k] = v.filter((x) => x !== id); });
      return next;
    });
  }, []);

  return { members, sessions, date, setDate, checked, toggle, setMany, clearDate, removeSession, upsert, remove };
}