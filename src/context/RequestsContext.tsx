import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { parseSaved, type RepairRequest } from '../logic/request.ts';
import { createSaver, PHOTOS, REQUEST } from '../logic/saver.ts';

const NO_READ = '저장된 요청서를 불러오지 못했습니다.';

interface Value {
  /** 저장된 기록을 읽기 전에는 null */
  requests: RepairRequest[] | null;
  /** 내용이 깨져 열 수 없는 요청서의 id */
  broken: string[];
  /** 저장이 안 됐을 때 화면에 보여 줄 이유 */
  problem: string;
  add: (r: RepairRequest) => void;
  update: (id: string, patch: Partial<RepairRequest>) => void;
  remove: (id: string) => void;
}

const Context = createContext<Value | null>(null);

async function readAll() {
  const ids = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(REQUEST)).map((k) => k.slice(REQUEST.length));
  const saved = await Promise.all(ids.map(async (id) =>
    parseSaved(await AsyncStorage.getItem(REQUEST + id), await AsyncStorage.getItem(PHOTOS + id))));
  return {
    list: saved.filter((r): r is RepairRequest => !!r).sort((a, b) => b.createdAt - a.createdAt),
    broken: ids.filter((_, i) => !saved[i]),
  };
}

export function RequestsProvider({ children }: { children: React.ReactNode }) {
  const [requests, setRequests] = useState<RepairRequest[] | null>(null);
  const [problem, setProblem] = useState('');
  // 저장 알림과 따로 둠. 새 요청서가 잘 저장돼도 옛 요청서를 못 읽은 것은 그대로임
  const [unread, setUnread] = useState('');
  const [broken, setBroken] = useState<string[]>([]);
  const latest = useRef<RepairRequest[]>([]);
  const [saver] = useState(() => createSaver(AsyncStorage, (id) => latest.current.find((r) => r.id === id), setProblem));

  const show = useCallback((list: RepairRequest[]) => {
    latest.current = list;
    setRequests(list);
  }, []);

  useEffect(() => {
    readAll()
      .catch(() => {
        setUnread(NO_READ);
        return { list: [], broken: [] };
      })
      // 읽는 사이에 만든 요청서가 있으면 앞에 남김
      .then((read) => {
        show([...latest.current, ...read.list.filter((r) => !latest.current.some((x) => x.id === r.id))]);
        setBroken(read.broken);
      });
    if (Platform.OS !== 'web') return;
    // 다른 탭에서 바꾼 요청서 한 건만 다시 읽음. 글과 사진이 따로 저장되므로 둘 다 따라감
    const follow = async (e: StorageEvent) => {
      const prefix = [REQUEST, PHOTOS].find((p) => e.key?.startsWith(p));
      if (!e.key || !prefix) return;
      const id = e.key.slice(prefix.length);
      const raw = await AsyncStorage.getItem(REQUEST + id);
      const saved = parseSaved(raw, await AsyncStorage.getItem(PHOTOS + id));
      // 열지 못하던 요청서를 다른 탭에서 지웠으면 안내도 뺌
      if (saved || raw === null) setBroken((ids) => ids.filter((x) => x !== id));
      const here = latest.current.find((r) => r.id === id);
      const others = latest.current.filter((r) => r.id !== id);
      if (saved) {
        if (here?.photos.length && !saved.photos.length) saver.keepPhotos(id);
        // 이 탭에서 저장하지 못한 항목은 덮어쓰지 않음. 사진은 만든 뒤 바뀌지 않으므로 어느 쪽이든 있는 것을 씀
        const merged = { ...saved, ...saver.unsaved(id), photos: saved.photos.length ? saved.photos : here?.photos ?? [] };
        show([...others, merged].sort((a, b) => b.createdAt - a.createdAt));
      } else if (prefix === REQUEST) show(others);
      // 다른 탭에서 지워 자리가 났을 수 있음
      void saver.retry();
    };
    window.addEventListener('storage', follow);
    return () => window.removeEventListener('storage', follow);
  }, [show, saver]);

  const value = useMemo<Value>(() => ({
    requests,
    broken,
    problem: problem || unread,
    add: (r) => {
      show([r, ...latest.current]);
      void saver.add(r);
    },
    update: (id, patch) => {
      show(latest.current.map((r) => (r.id === id ? { ...r, ...patch } : r)));
      void saver.update(id, patch);
    },
    remove: (id) => {
      show(latest.current.filter((r) => r.id !== id));
      setBroken((ids) => ids.filter((x) => x !== id));
      void saver.remove(id);
    },
  }), [requests, broken, problem, unread, show, saver]);

  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useRequests() {
  const value = useContext(Context);
  if (!value) throw new Error('RequestsProvider 안에서만 쓸 수 있음');
  return value;
}
