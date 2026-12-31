import type { TextStyle } from 'react-native';

/** 벽 도장색 바탕, 먹색 글자, 강조색 하나. 빨강은 위험 안내에만 씀 */
const colors = {
  wall: '#E9ECEF',
  wallLight: '#F6F7F8',
  paper: '#FFFFFF',
  ink: '#16181D',
  sub: '#535A65',
  line: '#CFD4DA',
  accent: '#3F4FDB',
  danger: '#A82A1C',
  dangerPaper: '#FBECE8',
};

const type = {
  title: { fontSize: 28, lineHeight: 38, fontWeight: '700', letterSpacing: -0.7 },
  head: { fontSize: 18, lineHeight: 27, fontWeight: '700', letterSpacing: -0.3 },
  body: { fontSize: 16, lineHeight: 26, fontWeight: '400', letterSpacing: -0.2 },
  strong: { fontSize: 16, lineHeight: 26, fontWeight: '600', letterSpacing: -0.2 },
  small: { fontSize: 14, lineHeight: 22, fontWeight: '400', letterSpacing: -0.1 },
} satisfies Record<string, TextStyle>;

export const theme = {
  colors,
  type,
  /** 모서리는 종이처럼 거의 각지게 */
  radius: 3,
  /** 읽기 편한 한 줄 길이. 넓은 화면에서도 이 폭을 넘지 않음 */
  maxWidth: 560,
  pad: 24,
} as const;
