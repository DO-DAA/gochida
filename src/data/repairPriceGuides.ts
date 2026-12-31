export interface PriceGuide {
  /** 이 금액이 뜻하는 작업 */
  title: string;
  range: string;
  /** 금액이 달라지는 이유 */
  factors: string[];
}

/** 팀이 정한 대략값. 조사 출처가 없으므로 화면에서 「평균」이나 「시세」로 부르지 않음 */
export const REPAIR_PRICE_GUIDES: Record<string, PriceGuide> = {
  faucet: { title: '수전 교체 (세면대/싱크대)', range: '7만 ~ 15만 원', factors: ['부품 포함 여부', '수전 종류', '철거 난이도'] },
  silicone: { title: '욕실 실리콘 재시공', range: '15만 ~ 25만 원', factors: ['곰팡이 핀 실리콘 제거', '시공 면적'] },
  screen: { title: '방충망 교체', range: '5만 ~ 15만 원', factors: ['망 종류', '창문 크기와 개수', '틀 수리 여부'] },
  electric: { title: 'LED 조명 교체', range: '5만 ~ 15만 원', factors: ['조명 기구 가격', '스위치 배선 여부', '천장 구멍 뚫기'] },
  plumbing: { title: '하수구/싱크대 뚫기', range: '8만 ~ 15만 원', factors: ['뚫는 장비', '배관 내시경'] },
  door: { title: '경첩과 문 손잡이 수리', range: '5만 ~ 10만 원', factors: ['손잡이나 도어락 값', '문틀 뒤틀림 조정'] },
  wallpaper: { title: '부분 도배', range: '20만 ~ 40만 원', factors: ['벽지 종류', '벽지 철거', '곰팡이 제거'] },
};
