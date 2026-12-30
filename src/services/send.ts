import { Platform, Share } from 'react-native';
import * as Clipboard from 'expo-clipboard';

/** textOnly=글만 감. 사진이 있었으면 따로 보내야 함. unknown=보냈는지 취소했는지 알 수 없음 */
export type Sent = 'shared' | 'textOnly' | 'unknown' | 'copied' | 'cancelled';

const toFile = async (uri: string, i: number) => {
  const blob = await (await fetch(uri)).blob();
  return new File([blob], `gochida-${i + 1}.jpg`, { type: 'image/jpeg' });
};

export async function copyText(text: string): Promise<void> {
  if (!(await Clipboard.setStringAsync(text))) throw new Error('복사 실패');
}

/** 공유 창을 엶. 웹에서 되면 사진도 함께 보내고, 공유 창이 없는 브라우저에서는 글을 복사함 */
export async function shareRequest(text: string, photos: string[]): Promise<Sent> {
  if (Platform.OS !== 'web') {
    const result = await Share.share({ message: text });
    // Android는 공유 창을 취소해도 sharedAction을 돌려줌
    if (Platform.OS === 'android') return 'unknown';
    return result.action === Share.dismissedAction ? 'cancelled' : 'textOnly';
  }
  if (!navigator.share) {
    await copyText(text);
    return 'copied';
  }
  const files = await Promise.all(photos.map(toFile));
  const withPhotos = { text, files };
  const canSendPhotos = files.length > 0 && !!navigator.canShare?.(withPhotos);
  try {
    await navigator.share(canSendPhotos ? withPhotos : { text });
    return canSendPhotos ? 'shared' : 'textOnly';
  } catch (e) {
    if (e instanceof Error && e.name === 'AbortError') return 'cancelled';
    throw e;
  }
}
