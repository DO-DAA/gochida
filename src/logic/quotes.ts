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

export const won = (price: number) => `${price.toLocaleString('ko-KR')}만 원`;

/** 받침이 있으면 앞 조사, 없으면 뒤 조사. 한글로 끝나지 않으면 「은(는)」처럼 둘 다 씀 */
function particle(word: string, withFinal: string, without: string): string {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  if (code < 0 || code > 11171) return `${withFinal}(${without})`;
  return code % 28 ? withFinal : without;
}

/** 견적 비교의 결론. 금액이 낮아도 빠진 것이 있으면 함께 말함 */
export function compareQuotes(quotes: Quote[]): string {
  if (quotes.length === 0) return '';
  if (quotes.length === 1) return '한 곳만 더 물어보면 비교할 수 있습니다.';
  const sorted = [...quotes].sort((a, b) => a.price - b.price);
  const low = sorted[0];
  if (sorted[1].price === low.price) return `가장 낮은 금액이 ${won(low.price)}으로 같습니다. 보증 기간과 오는 날을 비교하세요.`;
  const head = `가장 낮은 금액은 ${low.name}, ${won(low.price)}입니다.`;
  const missing = extras(low);
  if (missing.length) {
    const what = missing.join('과 ');
    return `${head} 다만 ${what}${particle(what, '은', '는')} 따로 냅니다.`;
  }
  const ask = unknowns(low);
  if (ask.length) return `${head} 다만 ${ask.join(', ')}${particle(ask[ask.length - 1], '을', '를')} 아직 모릅니다.`;
  return `${head} 부품값과 출장비도 포함되어 있습니다.`;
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
