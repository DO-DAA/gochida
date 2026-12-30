import { findItem, findSymptom } from './catalog.ts';

/** 사진을 본 AI가 덧붙인 내용. 사진을 보지 않았으면 요청에 이 값이 없음 */
export interface PhotoReading {
  suspect: string;
  seen: string[];
  unsure: string[];
  risky: boolean;
}

export interface Quote {
  id: string;
  name: string;
  /** 만 원 단위 */
  price: number;
  /** 금액에 부품값이 들었는지. null=아직 모름 */
  parts: boolean | null;
  /** 금액에 출장비가 들었는지. null=아직 모름 */
  trip: boolean | null;
  /** 작업 뒤 봐주는 기간(개월). 0=없음, null=아직 모름 */
  warranty: number | null;
}

export type Status = 'made' | 'sent' | 'done';

export interface RepairRequest {
  id: string;
  createdAt: number;
  item: string;
  symptom: string;
  place: string;
  since: string;
  photos: string[];
  message: string;
  status: Status;
  quotes: Quote[];
  reading?: PhotoReading;
}

export interface Answers {
  item: string;
  symptom: string;
  place: string;
  since: string;
  photoCount: number;
}

const SINCE_TEXT: Record<string, string> = {
  '오늘': '오늘부터',
  '며칠 됐어요': '며칠 전부터',
  '한 달 넘었어요': '한 달 넘게',
};

/** 요청서 제목. 예: 주방 수전 · 물이 새요 */
export function titleOf(r: Pick<RepairRequest, 'item' | 'symptom' | 'place'>): string {
  const item = findItem(r.item);
  const symptom = findSymptom(r.item, r.symptom);
  const place = r.place && r.place !== '다른 곳' ? r.place + ' ' : '';
  return `${place}${item?.noun ?? '집수리'} · ${symptom?.label ?? '확인 필요'}`;
}

/** 기사에게 보낼 글. 답하지 않은 것은 쓰지 않음 */
export function buildMessage(a: Answers, reading?: PhotoReading): string {
  const item = findItem(a.item);
  const symptom = findSymptom(a.item, a.symptom);
  const since = SINCE_TEXT[a.since];
  const place = a.place && a.place !== '다른 곳' ? a.place + ' ' : '';
  const facts = [
    `· 증상: ${symptom?.label ?? '확인 필요'}${since ? ` (${since})` : ''}`,
    reading?.suspect ? `· 의심되는 곳: ${reading.suspect}` : '',
    a.photoCount > 0 ? `· 사진: ${a.photoCount}장 보냅니다` : '',
  ].filter(Boolean);
  return [
    `안녕하세요. ${place}${item?.noun ?? '집수리'} 수리 문의드립니다.`,
    '',
    ...facts,
    '',
    '아래 네 가지를 알려 주세요.',
    a.photoCount > 0 ? '1. 사진으로 보시기에 대략 얼마인지' : '1. 대략 얼마인지',
    '2. 부품값과 출장비가 포함된 금액인지',
    '3. 작업 후 문제가 생기면 언제까지 봐주시는지',
    '4. 가장 빨리 오실 수 있는 날',
  ].join('\n');
}

/** 결론. 사진에서 위험이 보이면 답보다 사진을 따름 */
export function verdictOf(r: Pick<RepairRequest, 'item' | 'symptom' | 'reading'>) {
  const s = findSymptom(r.item, r.symptom);
  if (!s) return null;
  if (r.reading?.risky && s.verdict !== 'call') {
    return { ...s, verdict: 'hire' as const, headline: '직접 하지 말고 맡기세요', checks: undefined };
  }
  return s;
}

const yesNoOrUnknown = (v: unknown) => v === null || typeof v === 'boolean';
const isQuote = (q: any): q is Quote =>
  !!q && typeof q.id === 'string' && typeof q.name === 'string' && typeof q.price === 'number' &&
  yesNoOrUnknown(q.parts) && yesNoOrUnknown(q.trip) && (q.warranty === null || typeof q.warranty === 'number');
const isReading = (r: any): r is PhotoReading =>
  !!r && typeof r.suspect === 'string' && Array.isArray(r.seen) && Array.isArray(r.unsure);

const parse = (raw: string | null): any => {
  try {
    return JSON.parse(raw ?? 'null');
  } catch {
    return null;
  }
};

/** 저장된 요청서 한 건을 읽음. 화면에 그릴 수 없을 만큼 깨졌으면 null. 견적이나 사진만 깨졌으면 그것만 뺌 */
export function parseSaved(raw: string | null, rawPhotos: string | null = null): RepairRequest | null {
  const r = parse(raw);
  if (!r || typeof r.id !== 'string' || typeof r.createdAt !== 'number' || typeof r.message !== 'string' ||
    !['made', 'sent', 'done'].includes(r.status) || !findSymptom(r.item, r.symptom)) return null;
  const photos = parse(rawPhotos);
  return {
    ...r,
    place: String(r.place ?? ''),
    photos: Array.isArray(photos) ? photos.filter((p) => typeof p === 'string') : [],
    quotes: Array.isArray(r.quotes) ? r.quotes.filter(isQuote) : [],
    reading: isReading(r.reading) ? r.reading : undefined,
  };
}
