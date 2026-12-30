import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { parseSaved, type RepairRequest } from '../logic/request.ts';

/**
 * 요청서마다 따로, 사진도 따로 저장함.
 * 한 건이 저장되지 않아도 나머지가 남고, 탭 두 개에서 서로 다른 요청서를 고쳐도 덮어쓰지 않음
 */
const REQUEST = 'gochida.request.';
const PHOTOS = 'gochida.photos.';

const NO_PHOTOS = '저장 공간이 부족해 사진은 저장하지 못했습니다. 화면을 닫기 전에 보내 주세요.';
const NO_ROOM = '저장 공간이 부족해 저장하지 못했습니다. 글을 복사해 두거나 지난 요청서를 지워 주세요.';
const NO_READ = '저장된 요청서를 불러오지 못했습니다.';

interface Value {
  /** 저장된 기록을 읽기 전에는 null */
  requests: RepairRequest[] | null;
  /** 저장이 안 됐을 때 화면에 보여 줄 이유 */
  problem: string;
  add: (r: RepairRequest) => void;
  update: (id: string, patch: Partial<RepairRequest>) => void;
  remove: (id: string) => void;
}

const Context = createContext<Value | null>(null);

async function readAll(): Promise<RepairRequest[]> {
  const ids = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(REQUEST)).map((k) => k.slice(REQUEST.length));
  const saved = await Promise.all(ids.map(async (id) =>
    parseSaved(await AsyncStorage.getItem(REQUEST + id), await AsyncStorage.getItem(PHOTOS + id))));
  return saved.filter((r): r is RepairRequest => !!r).sort((a, b) => b.createdAt - a.createdAt);
}

/** 글과 견적. 자리가 모자라면 이 요청서의 사진을 지우고 다시 저장함 */
async function writeRequest({ photos: _, ...rest }: RepairRequest): Promise<string> {
  const text = JSON.stringify(rest);
  try {
    await AsyncStorage.setItem(REQUEST + rest.id, text);
    return '';
  } catch {
    try {
      await AsyncStorage.removeItem(PHOTOS + rest.id);
      await AsyncStorage.setItem(REQUEST + rest.id, text);
      return NO_PHOTOS;
    } catch {
      return NO_ROOM;
    }
  }
}

export function RequestsProvider({ children }: { children: React.ReactNode }) {
  const [requests, setRequests] = useState<RepairRequest[] | null>(null);
  const [problem, setProblem] = useState('');
  const latest = useRef<RepairRequest[]>([]);

  const show = useCallback((list: RepairRequest[]) => {
    latest.current = list;
    setRequests(list);
  }, []);

  useEffect(() => {
    readAll()
      .catch(() => {
        setProblem(NO_READ);
        return [];
      })
      // 읽는 사이에 만든 요청서가 있으면 앞에 남김
      .then((list) => show([...latest.current, ...list.filter((r) => !latest.current.some((x) => x.id === r.id))]));
    if (Platform.OS !== 'web') return;
    // 다른 탭에서 바꾼 요청서 한 건만 다시 읽음. 이 탭에서 저장하지 못한 요청서는 그대로 둠
    const follow = async (e: StorageEvent) => {
      if (!e.key?.startsWith(REQUEST)) return;
      const id = e.key.slice(REQUEST.length);
      const changed = parseSaved(e.newValue, await AsyncStorage.getItem(PHOTOS + id));
      const others = latest.current.filter((r) => r.id !== id);
      show(changed ? [...others, changed].sort((a, b) => b.createdAt - a.createdAt) : others);
    };
    window.addEventListener('storage', follow);
    return () => window.removeEventListener('storage', follow);
  }, [show]);

  const value = useMemo<Value>(() => ({
    requests,
    problem,
    add: (r) => {
      show([r, ...latest.current]);
      void (async () => {
        // 글을 먼저 저장함. 사진이 커서 실패해도 글과 견적은 남음
        let failed = await writeRequest(r);
        if (!failed && r.photos.length) {
          failed = await AsyncStorage.setItem(PHOTOS + r.id, JSON.stringify(r.photos)).then(() => '', () => NO_PHOTOS);
        }
        setProblem(failed);
      })();
    },
    update: (id, patch) => {
      const next = latest.current.map((r) => (r.id === id ? { ...r, ...patch } : r));
      show(next);
      const changed = next.find((r) => r.id === id);
      // 잘 저장됐어도 앞서 사진을 저장하지 못했다는 알림은 남겨 둠
      if (changed) void writeRequest(changed).then((failed) => setProblem((was) => failed || (was === NO_PHOTOS ? was : '')));
    },
    remove: (id) => {
      show(latest.current.filter((r) => r.id !== id));
      void AsyncStorage.multiRemove([REQUEST + id, PHOTOS + id]).then(() => setProblem(''), () => setProblem('지우지 못했습니다. 다시 해 주세요.'));
    },
  }), [requests, problem, show]);

  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useRequests() {
  const value = useContext(Context);
  if (!value) throw new Error('RequestsProvider 안에서만 쓸 수 있음');
  return value;
}
