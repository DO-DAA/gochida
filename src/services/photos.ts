import { Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';

export const MAX_PHOTOS = 3;
/** 저장 · 공유용 사진의 긴 변(px). 기사가 고장 부위를 알아볼 수 있고 한 장이 수백 KB를 넘지 않음 */
const LONG_SIDE = 1000;

export interface Picked { uri: string; base64?: string }
/** notice=고른 사진 가운데 빠진 것이 있을 때 보여 줄 말 */
export interface Pick { photos: Picked[]; notice: string }

/**
 * 웹에서 사진을 줄여 data URI로 바꿈. 원본은 브라우저 저장 한도(약 5MB)를 한 장으로 넘길 수 있음.
 * ponytail: 앱(iOS · Android)은 고른 사진의 경로만 저장함. 임시 폴더가 비워지면 사진이 사라짐, 필요해지면 expo-file-system으로 복사
 */
async function shrink(uri: string): Promise<Picked> {
  const image = new window.Image();
  image.src = uri;
  await image.decode();
  const scale = Math.min(1, LONG_SIDE / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(image.naturalWidth * scale);
  canvas.height = Math.round(image.naturalHeight * scale);
  canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height);
  const data = canvas.toDataURL('image/jpeg', 0.7);
  return { uri: data, base64: data.slice(data.indexOf(',') + 1) };
}

/** 사진 고르기. 취소하면 빈 목록, 하나도 읽지 못하면 이유를 담아 던짐 */
export async function pickPhotos(from: 'camera' | 'library', room: number): Promise<Pick> {
  if (Platform.OS !== 'web') {
    const ask = from === 'camera' ? ImagePicker.requestCameraPermissionsAsync : ImagePicker.requestMediaLibraryPermissionsAsync;
    if (!(await ask()).granted) throw new Error('설정에서 사진 접근을 허용해 주세요.');
  }
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.6, base64: Platform.OS !== 'web' };
  const result = from === 'camera'
    ? await ImagePicker.launchCameraAsync(options)
    : await ImagePicker.launchImageLibraryAsync({ ...options, allowsMultipleSelection: room > 1, selectionLimit: room });
  if (result.canceled) return { photos: [], notice: '' };
  const assets = result.assets.slice(0, room);
  const over = result.assets.length - assets.length;
  const overText = over > 0 ? `사진은 ${MAX_PHOTOS}장까지 붙일 수 있어 ${over}장은 뺐습니다.` : '';
  if (Platform.OS !== 'web') return { photos: assets.map((a) => ({ uri: a.uri, base64: a.base64 ?? undefined })), notice: overText };
  const done = await Promise.allSettled(assets.map((a) => shrink(a.uri)));
  const ok = done.flatMap((d) => (d.status === 'fulfilled' ? [d.value] : []));
  if (!ok.length) throw new Error('이 사진은 열 수 없습니다. JPG나 PNG로 다시 골라 주세요.');
  const broken = assets.length - ok.length;
  const brokenText = broken > 0 ? `열 수 없는 사진 ${broken}장은 뺐습니다. JPG나 PNG로 다시 골라 주세요.` : '';
  return { photos: ok, notice: [overText, brokenText].filter(Boolean).join(' ') };
}
