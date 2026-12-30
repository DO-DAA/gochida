import type { PhotoReading } from '../logic/request.ts';

/** 웹에서는 사진 분석을 쓰지 않음. 이 파일이 키를 읽지 않으므로 .env에 키가 있어도 배포용 웹 묶음(expo export)에는 들어가지 않음. 개발 서버가 내보내는 묶음에는 들어감 */
export const canReadPhotos = false;

export async function readPhotos(): Promise<PhotoReading> {
  throw new Error('사진 분석이 꺼져 있습니다.');
}
