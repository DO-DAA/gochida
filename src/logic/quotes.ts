import type { Quote } from './request.ts';

const LABEL = { parts: '부품값', trip: '출장비', warranty: '보증 기간' } as const;

/** 아직 답을 못 들은 항목 이름 */
export function unknowns(q: Quote): string[] {
  return (Object.keys(LABEL) as (keyof typeof LABEL)[]).filter((k) => q[k] === null).map((k) => LABEL[k]);
}

/** 금액에 빠진 것. 나중에 더 낼 수 있는 돈 */
export function extras(q: Quote): string[] {
  return [q.parts === false && '부품값', q.trip === false && '출장비'].filter((x): x is string => !!x);
}

export const won = (price: number) => `${price.toLocaleString('ko-KR', { maximumFractionDigits: 4 })}만 원`;

/** 받침이 있으면 앞 조사, 없으면 뒤 조사. 한글로 끝나지 않으면 「은(는)」처럼 둘 다 씀 */
function particle(word: string, withFinal: string, without: string): string {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  if (code < 0 || code > 11171) return `${withFinal}(${without})`;
  return code % 28 ? withFinal : without;
}

/** 금액만 보고 고르면 놓치는 것. 더 낼 돈, 아직 모르는 것, 보증 없음 순서 */
function caveats(q: Quote): string[] {
  const more = extras(q).join('과 ');
  const ask = unknowns(q).join(', ');
  return [
    more && `${more}${particle(more, '은', '는')} 따로 냅니다.`,
    ask && `${ask}${particle(ask, '은', '는')} 아직 모릅니다.`,
    q.warranty === 0 && '보증은 없습니다.',
  ].filter((x): x is string => !!x);
}

/** 견적 비교의 결론. 금액이 낮아도 빠진 것이 있으면 함께 말함 */
export function compareQuotes(quotes: Quote[]): string {
  if (quotes.length === 0) return '';
  if (quotes.length === 1) return '한 곳만 더 물어보면 비교할 수 있습니다.';
  const lowest = Math.min(...quotes.map((q) => q.price));
  const low = quotes.filter((q) => q.price === lowest);
  if (low.length === 1) {
    const rest = caveats(low[0]).join(' ');
    return `가장 낮은 금액은 ${low[0].name}, ${won(lowest)}입니다. ${rest ? `다만 ${rest}` : '부품값과 출장비도 포함되어 있습니다.'}`;
  }
  // 같은 금액이라도 한쪽에 빠진 것이 있으면 실제로 내는 돈이 다름
  const each = low.filter((q) => caveats(q).length).map((q) => `${q.name} 견적에서 ${caveats(q).join(' ')}`);
  return `가장 낮은 금액이 ${won(lowest)}으로 같습니다. ${each.join(' ') || '보증 기간과 오는 날을 비교하세요.'}`;
}

/**
 * 적은 금액을 만 원 단위로 읽음. 「150,000」처럼 원으로 적었으면 만 원으로 바꿈.
 * 「10만5천」이나 「8~10」처럼 하나로 읽을 수 없으면 0. 짐작해서 다른 금액을 저장하지 않음
 */
export function parsePrice(text: string): number {
  const found = /^([\d,.]+)(만원?|원)?$/.exec(text.replace(/\s/g, ''));
  const n = Number(found?.[1].replace(/,/g, ''));
  if (!Number.isFinite(n) || n <= 0) return 0;
  // 집수리 한 건이 1억 원(1만 만 원)을 넘지 않으므로 단위 없이 그 이상이면 원 단위로 봄
  const inWon = found?.[2] === '원' || (!found?.[2] && n >= 10000);
  return Math.round(inWon ? n : n * 10000) / 10000;
}

/** 빠진 답을 묻는 글 */
export function askMessage(q: Quote): string {
  const lines = [
    q.parts === null && '말씀하신 금액에 부품값은 포함인가요?',
    q.trip === null && '출장비도 포함인가요?',
    q.warranty === null && '작업 후 문제가 생기면 언제까지 봐주시나요?',
  ].filter(Boolean);
  return lines.length ? ['안녕하세요. 견적 잘 받았습니다.', ...lines].join('\n') : '';
}
