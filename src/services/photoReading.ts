import { Platform } from 'react-native';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { titleOf, type PhotoReading } from '../logic/request.ts';
import { parseReading } from '../logic/reading.ts';

const TIMEOUT_MS = 45000;
const KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY?.trim();

/**
 * 사진 분석을 쓸 수 있는지.
 * EXPO_PUBLIC_ 값은 앱 파일에 그대로 들어가 누구나 꺼내 볼 수 있음. 공개 웹판에서는 쓰지 않음
 */
export const canReadPhotos = !!KEY && (Platform.OS !== 'web' || __DEV__);

const prompt = (title: string) => `너는 집수리 접수 담당자다. 사용자가 고른 고장은 「${title}」이다. 사진을 보고 수리 기사에게 도움이 될 내용만 적어라.
규칙:
1. seen에는 사진에 실제로 보이는 것만 적는다. 짐작은 unsure에 적는다.
2. suspect는 의심되는 부품이나 부위와 이유를 한 문장으로 적는다. 진단이나 견적을 확정하지 않는다.
3. 누전, 가스, 누수로 젖은 전기, 구조 균열, 높은 곳 작업처럼 위험해 보이면 risky를 true로 한다.
4. 집수리와 상관없는 사진이거나 고장 난 곳이 안 보이면 found를 false로 한다.
5. 한국어 존댓말로 짧게 쓴다. seen과 unsure는 각각 3개 이하.
JSON만 출력한다: {"found":true,"suspect":"","seen":[],"unsure":[],"risky":false}`;

/** 사진을 읽음. 실패하면 화면에 그대로 보여 줄 수 있는 이유를 담아 던짐 */
export async function readPhotos(
  answers: { item: string; symptom: string; place: string },
  base64s: string[]
): Promise<PhotoReading> {
  if (!KEY) throw new Error('사진 분석이 꺼져 있습니다.');
  const model = new GoogleGenerativeAI(KEY).getGenerativeModel({
    model: 'gemini-2.5-flash',
    generationConfig: { responseMimeType: 'application/json', maxOutputTokens: 2048, temperature: 0.3 },
  });
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const result = await Promise.race([
      model.generateContent([prompt(titleOf(answers)), ...base64s.map((data) => ({ inlineData: { data, mimeType: 'image/jpeg' } }))]),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('TIMEOUT')), TIMEOUT_MS);
      }),
    ]);
    return parseReading(result.response.text());
  } catch (e) {
    const text = e instanceof Error ? e.message : String(e);
    if (text === 'NOT_FOUND') throw new Error('사진에서 고장 난 곳을 찾지 못했습니다.');
    if (text === 'TIMEOUT') throw new Error('사진 분석이 45초 안에 끝나지 않았습니다.');
    if (/429|quota/i.test(text)) throw new Error('오늘 사진 분석 횟수를 다 썼습니다.');
    throw new Error('사진을 분석하지 못했습니다.');
  } finally {
    clearTimeout(timer);
  }
}
