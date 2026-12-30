import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { parseSaved, type RepairRequest } from '../logic/request.ts';

const KEY = 'gochida.requests.v1';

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

export function RequestsProvider({ children }: { children: React.ReactNode }) {
  const [requests, setRequests] = useState<RepairRequest[] | null>(null);
  const [problem, setProblem] = useState('');
  const latest = useRef<RepairRequest[]>([]);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => parseSaved(raw))
      .catch(() => {
        setProblem('저장된 요청서를 불러오지 못했습니다.');
        return [];
      })
      .then((list) => {
        // 읽는 사이에 만든 요청서가 있으면 앞에 남김
        latest.current = [...latest.current, ...list];
        setRequests(latest.current);
      });
  }, []);

  const save = useCallback((next: RepairRequest[]) => {
    latest.current = next;
    setRequests(next);
    AsyncStorage.setItem(KEY, JSON.stringify(next))
      .then(() => setProblem(''))
      .catch(() => setProblem('저장 공간이 부족해 저장하지 못했습니다. 글을 복사해 두거나 지난 요청서를 지워 주세요.'));
  }, []);

  const value = useMemo<Value>(() => ({
    requests,
    problem,
    add: (r) => save([r, ...latest.current]),
    update: (id, patch) => save(latest.current.map((r) => (r.id === id ? { ...r, ...patch } : r))),
    remove: (id) => save(latest.current.filter((r) => r.id !== id)),
  }), [requests, problem, save]);

  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useRequests() {
  const value = useContext(Context);
  if (!value) throw new Error('RequestsProvider 안에서만 쓸 수 있음');
  return value;
}
