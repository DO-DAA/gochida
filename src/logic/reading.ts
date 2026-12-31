import type { PhotoReading } from './request.ts';

const text = (v: unknown) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '');
const list = (v: unknown) => (Array.isArray(v) ? v.map(text).filter(Boolean).slice(0, 3) : []);

/** AI 응답 해석. 고장 난 곳이 안 보이는 사진이면 NOT_FOUND, 형식이 깨졌으면 JSON 오류를 던짐 */
export function parseReading(raw: string): PhotoReading {
  const body = JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1));
  const reading = { suspect: text(body.suspect), seen: list(body.seen), unsure: list(body.unsure), risky: body.risky === true };
  if (body.found === false || (!reading.suspect && reading.seen.length === 0)) throw new Error('NOT_FOUND');
  return reading;
}
