import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ITEMS } from '../src/logic/catalog.ts';
import { buildMessage, parseSaved, titleOf, verdictOf } from '../src/logic/request.ts';
import { askMessage, compareQuotes, unknowns } from '../src/logic/quotes.ts';
import { parseReading } from '../src/logic/reading.ts';
import { REPAIR_PRICE_GUIDES } from '../src/data/repairPriceGuides.ts';

const q = (name: string, price: number, parts: boolean | null = true, trip: boolean | null = true, warranty: number | null = 6) =>
  ({ id: name, name, price, parts, trip, warranty });

test('위험한 고장은 먼저 할 일이 있고, 직접 해 보라고 하지 않음', () => {
  for (const item of ITEMS) {
    assert.ok(!item.guide || REPAIR_PRICE_GUIDES[item.guide], `${item.key} 참고값`);
    assert.equal(new Set(item.symptoms.map((s) => s.key)).size, item.symptoms.length);
    for (const s of item.symptoms) {
      const at = `${item.key}/${s.key}`;
      assert.ok(s.avoid.length > 0, at);
      if (s.verdict === 'call') assert.ok(s.first?.length && !s.checks, at);
      if (s.verdict === 'try') assert.ok(s.checks?.length, at);
    }
  }
});

test('보낼 글에는 답한 것만 들어감', () => {
  const a = { item: 'faucet', symptom: 'leak', place: '주방', since: '오늘', photoCount: 2 };
  const m = buildMessage(a);
  assert.match(m, /주방 수전 수리 문의드립니다/);
  assert.match(m, /물이 새요 \(오늘부터\)/);
  assert.match(m, /사진: 2장/);
  assert.doesNotMatch(m, /의심되는 곳/);
  const plain = buildMessage({ ...a, place: '다른 곳', since: '잘 모르겠어요', photoCount: 0 });
  assert.doesNotMatch(plain, /다른 곳|모르겠|사진/);
  assert.equal(titleOf(a), '주방 수전 · 물이 새요');
});

test('사진에서 위험이 보이면 직접 확인을 권하지 않음', () => {
  const r = { item: 'door', symptom: 'noise', reading: { suspect: '', seen: [], unsure: [], risky: true } };
  assert.equal(verdictOf(r)?.verdict, 'hire');
  assert.equal(verdictOf(r)?.checks, undefined);
  assert.equal(verdictOf({ item: 'door', symptom: 'noise' })?.verdict, 'try');
});

test('견적 비교는 낮은 금액과 빠진 것을 함께 말함', () => {
  assert.equal(compareQuotes([]), '');
  assert.match(compareQuotes([q('A', 8)]), /한 곳만 더/);
  assert.equal(compareQuotes([q('B', 12), q('A', 8, false)]), '가장 낮은 금액은 A, 8만 원입니다. 다만 부품값은 따로 냅니다.');
  assert.equal(compareQuotes([q('A', 8, true, null, null), q('B', 12)]), '가장 낮은 금액은 A, 8만 원입니다. 다만 출장비, 보증 기간을 아직 모릅니다.');
  assert.match(compareQuotes([q('A', 8), q('B', 8)]), /같습니다/);
  assert.match(compareQuotes([q('A', 8), q('B', 9)]), /부품값과 출장비도 포함되어/);
});

test('모르는 항목만 물어봄', () => {
  const half = q('A', 8, null, true, null);
  assert.deepEqual(unknowns(half), ['부품값', '보증 기간']);
  assert.doesNotMatch(askMessage(half), /출장비/);
  assert.equal(askMessage(q('A', 8)), '');
});

test('손상된 저장 기록은 버리고 나머지는 살림', () => {
  const ok = { id: '1', createdAt: 1, item: 'faucet', symptom: 'leak', place: '주방', since: '오늘', photos: [], message: 'm', status: 'made', quotes: [] };
  assert.deepEqual(parseSaved('{깨짐'), []);
  assert.deepEqual(parseSaved('{}'), []);
  assert.equal(parseSaved(JSON.stringify([ok, null, { id: 2 }, { ...ok, symptom: '없음' }])).length, 1);
});

test('사진 분석 답: 앞뒤 글은 버리고, 못 찾았거나 형식이 깨지면 오류', () => {
  const ok = parseReading('```json\n{"found":true,"suspect":" 연결  호스 ","seen":["물 맺힘",3,"","녹","얼룩","네 번째"],"unsure":null,"risky":"yes"}\n```');
  assert.deepEqual(ok, { suspect: '연결 호스', seen: ['물 맺힘', '녹', '얼룩'], unsure: [], risky: false });
  assert.throws(() => parseReading('{"found":false}'), /NOT_FOUND/);
  assert.throws(() => parseReading('{"found":true,"seen":[]}'), /NOT_FOUND/);
  assert.throws(() => parseReading('죄송합니다'), SyntaxError);
});
