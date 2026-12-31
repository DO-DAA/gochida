import { findItem, findSymptom, RISKY_FIRST } from './catalog.ts';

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
  /** 「그 밖의 고장」에서 직접 적은 물건 이름 */
  what?: string;
  place: string;
  since: string;
  photos: string[];
  message: string;
  status: Status;
  quotes: Quote[];
  /** 저장된 내용이 깨져 읽지 못한 견적 수 */
  lostQuotes?: number;
  reading?: PhotoReading;
}

export interface Answers {
  item: string;
  symptom: string;
  what?: string;
  place: string;
  since: string;
  photoCount: number;
}

const SINCE_TEXT: Record<string, string> = {
  '오늘': '오늘부터',
  '며칠 됐어요': '며칠 전부터',
  '한 달 넘었어요': '한 달 넘게',
};

type Named = Pick<RepairRequest, 'item' | 'symptom' | 'place' | 'what'>;

/** 고장 난 곳. 예: 주방 수전. 물건도 장소도 모르면 빈 글 */
function whereOf(r: Named): string {
  const noun = r.what || (findSymptom(r.item, r.symptom)?.noun ?? findItem(r.item)?.noun ?? '');
  return [r.place === '다른 곳' ? '' : r.place, noun].filter(Boolean).join(' ');
}

/** 요청서 제목. 예: 주방 수전 · 물이 새요 */
export function titleOf(r: Named): string {
  return `${whereOf(r) || '집수리'} · ${findSymptom(r.item, r.symptom)?.label ?? '확인 필요'}`;
}

/** 기사에게 보낼 글. 답하지 않은 것은 쓰지 않음 */
export function buildMessage(a: Answers, reading?: PhotoReading): string {
  const symptom = findSymptom(a.item, a.symptom);
  const where = whereOf(a);
  const since = SINCE_TEXT[a.since];
  const facts = [
    `· 증상: ${symptom?.label ?? '확인 필요'}${since ? ` (${since})` : ''}`,
    reading?.suspect ? `· 의심되는 곳: ${reading.suspect}` : '',
    a.photoCount > 0 ? `· 사진: ${a.photoCount}장 보냅니다` : '',
  ].filter(Boolean);
  return [
    `안녕하세요. ${where ? `${where} 수리` : '집수리'} 문의드립니다.`,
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

/** 보낼 글에 적힌 사진 수. 저장하지 못해 사라진 사진이 있는지 볼 때 씀 */
export const photosInMessage = (message: string) => Number(/사진: (\d+)장/.exec(message)?.[1] ?? 0);

/** 결론. 사진에서 위험이 보이면 답보다 사진을 따름 */
export function verdictOf(r: Pick<RepairRequest, 'item' | 'symptom' | 'reading'>) {
  const s = findSymptom(r.item, r.symptom);
  if (!s) return null;
  if (r.reading?.risky && s.verdict !== 'call') {
    return {
      ...s, verdict: 'call' as const, headline: '손대지 말고 기사를 부르세요', checks: undefined,
      cause: 'AI가 사진에서 위험해 보이는 곳을 찾았습니다. 틀릴 수 있으니 기사에게 꼭 확인받으세요.',
      // 전기 · 가스 · 누수처럼 멈춰 세우는 증상만 제 할 일을 씀. 나머지는 사진의 위험과 상관없는 안내임
      first: s.gate ? s.first : RISKY_FIRST,
    };
  }
  return s;
}

const yesNoOrUnknown = (v: unknown) => v === null || typeof v === 'boolean';
const isQuote = (q: any): q is Quote =>
  !!q && typeof q.id === 'string' && typeof q.name === 'string' && typeof q.price === 'number' &&
  yesNoOrUnknown(q.parts) && yesNoOrUnknown(q.trip) && (q.warranty === null || typeof q.warranty === 'number');
const isReading = (r: any): r is PhotoReading =>
  !!r && typeof r.suspect === 'string' && [r.seen, r.unsure].every((list) => Array.isArray(list) && list.every((x) => typeof x === 'string'));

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
  const quotes: Quote[] = Array.isArray(r.quotes) ? r.quotes.filter(isQuote) : [];
  return {
    ...r,
    place: String(r.place ?? ''),
    what: typeof r.what === 'string' ? r.what : undefined,
    photos: Array.isArray(photos) ? photos.filter((p) => typeof p === 'string') : [],
    quotes,
    // 한 번 고쳐 저장하면 깨진 견적은 사라지므로, 전에 센 수에 더해 안내가 남게 함
    lostQuotes: (Number.isInteger(r.lostQuotes) ? r.lostQuotes : 0) + (Array.isArray(r.quotes) ? r.quotes.length - quotes.length : 0),
    reading: isReading(r.reading) ? r.reading : undefined,
  };
}
