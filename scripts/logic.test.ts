import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findSymptom, ITEMS, RISKY_FIRST } from '../src/logic/catalog.ts';
import { buildMessage, parseSaved, photosInMessage, titleOf, verdictOf, type RepairRequest } from '../src/logic/request.ts';
import { askMessage, compareQuotes, parsePrice, unknowns } from '../src/logic/quotes.ts';
import { parseReading } from '../src/logic/reading.ts';
import { BLOCKED, createSaver, NO_PHOTOS, NO_ROOM, PHOTOS, REQUEST } from '../src/logic/saver.ts';
import { REPAIR_PRICE_GUIDES } from '../src/data/repairPriceGuides.ts';

const q = (name: string, price: number, parts: boolean | null = true, trip: boolean | null = true, warranty: number | null = 6) =>
  ({ id: name, name, price, parts, trip, warranty });

test('위험한 고장은 먼저 할 일이 있고, 직접 해 보라고 하지 않음', () => {
  for (const item of ITEMS) {
    assert.equal(new Set(item.symptoms.map((s) => s.key)).size, item.symptoms.length);
    for (const s of item.symptoms) {
      const at = `${item.key}/${s.key}`;
      assert.ok(s.avoid.length > 0, at);
      assert.ok(!s.guide || REPAIR_PRICE_GUIDES[s.guide], `${at} 참고값`);
      // 물이 새면 젖은 차단기함을 만지지 말라는 말, 차단기, 밸브 순서
      if (s.key === 'leak' || s.key === 'wet') {
        const order = [/차단기함까지 젖었으면/, /차단기(부터|를) 내리세요/].map((line) => s.first!.findIndex((x) => line.test(x)));
        assert.ok(order[0] === 0 && order[1] > 0, at);
      }
      // 위험하거나 물이 새면 남은 질문보다 할 일이 먼저 나옴
      if (s.key === 'leak' || s.verdict === 'call') assert.ok(s.gate && s.first?.length && !s.checks, at);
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
  assert.deepEqual([photosInMessage(m), photosInMessage(plain)], [2, 0]);
});

test('무엇이 고장 났는지 글에 적힘', () => {
  const say = (item: string, symptom: string, what?: string, place = '욕실') => buildMessage({ item, symptom, what, place, since: '오늘', photoCount: 0 }).split('\n')[0];
  assert.equal(say('drain', 'clog'), '안녕하세요. 욕실 변기 수리 문의드립니다.');
  assert.equal(say('drain', 'drain'), '안녕하세요. 욕실 배수구 수리 문의드립니다.');
  assert.equal(say('wall', 'wet', undefined, '거실'), '안녕하세요. 거실 누수 수리 문의드립니다.');
  assert.equal(say('other', 'broken', '신발장 문', '현관'), '안녕하세요. 현관 신발장 문 수리 문의드립니다.');
  assert.equal(say('other', 'broken'), '안녕하세요. 욕실 수리 문의드립니다.');
  assert.equal(say('other', 'broken', '', '다른 곳'), '안녕하세요. 집수리 문의드립니다.');
  assert.equal(titleOf({ item: 'other', symptom: 'broken', place: '다른 곳' }), '집수리 · 부서졌어요');
});

test('사진에서 위험이 보이면 할 일부터 알리고 직접 확인을 권하지 않음', () => {
  const r = { item: 'door', symptom: 'noise', reading: { suspect: '', seen: [], unsure: [], risky: true } };
  const v = verdictOf(r);
  assert.deepEqual([v?.verdict, v?.checks, v?.first], ['call', undefined, RISKY_FIRST]);
  // 사진의 위험과 상관없는 할 일(깨진 조각 덮기 등)로 대신하지 않음
  assert.equal(verdictOf({ ...r, item: 'silicone', symptom: 'tile' })?.first, RISKY_FIRST);
  assert.equal(verdictOf({ ...r, item: 'faucet', symptom: 'leak' })?.first, findSymptom('faucet', 'leak')?.first);
  assert.equal(verdictOf({ item: 'door', symptom: 'noise' })?.verdict, 'try');
});

/** 자리가 정해진 저장소. 넘치면 브라우저처럼 오류를 냄 */
function box(room: number) {
  const saved = new Map<string, string>();
  const state = { room, error: 'QuotaExceededError', problem: '' };
  const storage = {
    setItem: async (k: string, v: string) => {
      const used = [...saved].reduce((n, [key, x]) => n + (key === k ? 0 : x.length), v.length);
      if (used > state.room) throw new Error(state.error);
      saved.set(k, v);
    },
    removeItem: async (k: string) => void saved.delete(k),
  };
  const list = new Map<string, RepairRequest>();
  const saver = createSaver(storage, (id) => list.get(id), (p) => { state.problem = p; });
  const make = (id: string, photo = 0) => {
    const r: RepairRequest = { id, createdAt: 1, item: 'faucet', symptom: 'leak', place: '', since: '', message: 'm', status: 'made', quotes: [], photos: photo ? ['x'.repeat(photo)] : [] };
    list.set(id, r);
    return r;
  };
  return { saved, state, saver, make, drop: (id: string) => { list.delete(id); return saver.remove(id); } };
}

test('저장하지 못한 것은 기억했다가 자리가 나면 다시 저장함', async () => {
  const b = box(1200);
  await b.saver.add(b.make('a', 700));
  await b.saver.add(b.make('b', 700));
  assert.equal(b.state.problem, NO_PHOTOS);
  // 다른 요청서가 잘 저장돼도 알림은 남음
  await b.saver.update('a', {});
  assert.equal(b.state.problem, NO_PHOTOS);
  await b.drop('a');
  assert.deepEqual([b.state.problem, b.saved.has(PHOTOS + 'b'), b.saved.has(REQUEST + 'a')], ['', true, false]);
});

test('다른 탭이 지운 사진은 이 탭이 기억했다가 자리가 나면 다시 저장함', async () => {
  const b = box(1200);
  await b.saver.add(b.make('a', 700));
  b.saved.delete(PHOTOS + 'a');
  b.state.room = 300;
  b.saver.keepPhotos('a');
  await b.saver.retry();
  assert.equal(b.state.problem, NO_PHOTOS);
  b.state.room = 1200;
  await b.saver.update('a', { message: 'n' });
  assert.deepEqual([b.state.problem, b.saved.has(PHOTOS + 'a')], ['', true]);
});

test('글도 저장하지 못하면 알리고, 막힌 저장소에서는 지우라고 하지 않음', async () => {
  const b = box(10);
  await b.saver.add(b.make('a'));
  assert.equal(b.state.problem, NO_ROOM);
  b.state.error = 'SecurityError: denied';
  await b.saver.update('a', { status: 'sent' });
  assert.equal(b.state.problem, BLOCKED);
  // 다른 탭의 변경과 합칠 때 쓸 항목
  assert.equal(b.saver.unsaved('a')?.status, 'sent');
  b.state.room = 1000;
  await b.saver.retry();
  assert.deepEqual([b.state.problem, b.saved.has(REQUEST + 'a'), b.saver.unsaved('a')], ['', true, undefined]);
});

test('되살릴 수 없는 사진은 자리가 모자라도 지우지 않음', async () => {
  // 사진을 모르는 탭
  const b = box(1000);
  b.saved.set(PHOTOS + 'a', 'x'.repeat(995));
  await b.saver.add(b.make('a'));
  assert.deepEqual([b.state.problem, b.saved.has(PHOTOS + 'a')], [NO_ROOM, true]);
  // 자리 문제가 아닌 오류
  const c = box(0);
  c.state.error = 'SecurityError: denied';
  c.saved.set(PHOTOS + 'a', '[]');
  await c.saver.add(c.make('a', 10));
  assert.deepEqual([c.state.problem, c.saved.has(PHOTOS + 'a')], [BLOCKED, true]);
});

test('견적 비교는 낮은 금액과 빠진 것을 함께 말함', () => {
  assert.equal(compareQuotes([]), '');
  assert.match(compareQuotes([q('A', 8)]), /한 곳만 더/);
  assert.equal(compareQuotes([q('B', 12), q('A', 8, false)]), '가장 낮은 금액은 A, 8만 원입니다. 다만 부품값은 따로 냅니다.');
  assert.equal(compareQuotes([q('A', 8, true, null, null), q('B', 12)]), '가장 낮은 금액은 A, 8만 원입니다. 다만 출장비, 보증 기간은 아직 모릅니다.');
  assert.equal(compareQuotes([q('A', 8, false, null, 0), q('B', 12)]), '가장 낮은 금액은 A, 8만 원입니다. 다만 부품값은 따로 냅니다. 출장비는 아직 모릅니다. 보증은 없습니다.');
  assert.match(compareQuotes([q('A', 8), q('B', 8)]), /같습니다. 보증 기간과/);
  assert.match(compareQuotes([q('A', 8, false, false), q('B', 8)]), /같습니다. A 견적에서 부품값과 출장비는 따로 냅니다/);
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
  const read = (r: unknown, photos?: string) => parseSaved(JSON.stringify(r), photos);
  assert.equal(parseSaved('{깨짐'), null);
  for (const bad of [null, {}, { id: 2 }, { ...ok, symptom: '없음' }]) assert.equal(read(bad), null);
  assert.deepEqual(read(ok, '["data:a"]')?.photos, ['data:a']);
  assert.equal(read({ ...ok, reading: { suspect: '', seen: [{}], unsure: [] } })?.reading, undefined);
  const half = read({ ...ok, quotes: [{}, q('A', 8)], reading: {} }, '깨짐');
  assert.deepEqual([half?.quotes.length, half?.lostQuotes, half?.reading, half?.photos], [1, 1, undefined, []]);
  // 고쳐서 다시 저장한 뒤에도 안내가 남음
  assert.equal(read(half)?.lostQuotes, 1);
});

test('금액은 만 원으로 읽고, 원으로 적은 것은 바꿈', () => {
  assert.deepEqual(['15', '15.5', '150,000', '150000', '15만 원', '15만', '9,000원', '154,900', '154500'].map(parsePrice), [15, 15.5, 15, 15, 15, 15, 0.9, 15.49, 15.45]);
  // 하나로 읽을 수 없으면 짐작하지 않음
  assert.deepEqual(['10만5천', '8~10', '1.2.3', '-5', '15만 원쯤', '', '0'].map(parsePrice), [0, 0, 0, 0, 0, 0, 0]);
  assert.match(compareQuotes([q('A', 15.49), q('B', 15.45)]), /B, 15.45만 원/);
});

test('사진 분석 답: 앞뒤 글은 버리고, 못 찾았거나 형식이 깨지면 오류', () => {
  const ok = parseReading('```json\n{"found":true,"suspect":" 연결  호스 ","seen":["물 맺힘",3,"","녹","얼룩","네 번째"],"unsure":null,"risky":"yes"}\n```');
  assert.deepEqual(ok, { suspect: '연결 호스', seen: ['물 맺힘', '녹', '얼룩'], unsure: [], risky: false });
  assert.throws(() => parseReading('{"found":false}'), /NOT_FOUND/);
  assert.throws(() => parseReading('{"found":true,"seen":[]}'), /NOT_FOUND/);
  assert.throws(() => parseReading('죄송합니다'), SyntaxError);
});
