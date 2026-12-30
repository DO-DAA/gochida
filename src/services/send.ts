import { Platform, Share } from 'react-native';
import * as Clipboard from 'expo-clipboard';

export type Sent = 'shared' | 'copied' | 'cancelled';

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
    return result.action === Share.dismissedAction ? 'cancelled' : 'shared';
  }
  if (!navigator.share) {
    await copyText(text);
    return 'copied';
  }
  const files = await Promise.all(photos.map(toFile));
  const withPhotos = { text, files };
  try {
    await navigator.share(files.length && navigator.canShare?.(withPhotos) ? withPhotos : { text });
    return 'shared';
  } catch (e) {
    if (e instanceof Error && e.name === 'AbortError') return 'cancelled';
    throw e;
  }
}
