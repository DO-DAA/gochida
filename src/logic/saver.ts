import type { RepairRequest } from './request.ts';

/**
 * 요청서마다 따로, 사진도 따로 저장함.
 * 한 건이 저장되지 않아도 나머지가 남고, 탭 두 개에서 서로 다른 요청서를 고쳐도 덮어쓰지 않음
 */
export const REQUEST = 'gochida.request.';
export const PHOTOS = 'gochida.photos.';

export const NO_PHOTOS = '저장 공간이 부족해 사진은 저장하지 못했습니다. 화면을 닫기 전에 보내 주세요.';
export const NO_ROOM = '저장 공간이 부족해 저장하지 못했습니다. 글을 복사해 두거나 지난 요청서를 지워 주세요.';
export const BLOCKED = '지금은 저장할 수 없습니다. 화면을 닫기 전에 글을 복사해 두세요.';
export const NOT_REMOVED = '저장된 요청서를 지우지 못했습니다. 다음에 열면 목록에 다시 보일 수 있습니다.';

interface Storage {
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

/** 자리가 모자란 것과 저장이 막힌 것을 나눔. 막혔을 때 지난 요청서를 지우라고 하면 헛일이 됨 */
const isFull = (e: unknown) => /quota|full|space|exceed/i.test(e instanceof Error ? `${e.name} ${e.message}` : String(e));

/**
 * 저장하지 못한 것을 기억했다가 다음 저장이나 삭제 뒤에 다시 저장함.
 * 알림은 못 한 것이 하나도 없을 때만 지움
 */
export function createSaver(storage: Storage, find: (id: string) => RepairRequest | undefined, report: (problem: string) => void) {
  /** 저장하지 못한 글과 견적. 요청서 id마다 이 탭에서 바꾼 항목만 */
  const texts = new Map<string, Partial<RepairRequest>>();
  const photos = new Set<string>();
  let queue: Promise<void> = Promise.resolve();

  const put = async (key: string, value: unknown) => {
    try {
      await storage.setItem(key, JSON.stringify(value));
      return 'saved';
    } catch (e) {
      return isFull(e) ? 'full' : 'blocked';
    }
  };

  const flush = async () => {
    const failed = { text: false, photos: false, blocked: false };
    // 글과 견적 먼저
    for (const [id, patch] of [...texts]) {
      const request = find(id);
      let result = 'saved';
      if (request) {
        const { photos: own, ...rest } = request;
        result = await put(REQUEST + id, rest);
        // 자리가 모자라면 이 요청서의 사진을 지우고 다시 저장함. 이 탭이 사진을 갖고 있어 되살릴 수 있을 때만
        if (result === 'full' && own.length) {
          await storage.removeItem(PHOTOS + id).catch(() => {});
          photos.add(id);
          result = await put(REQUEST + id, rest);
        }
      }
      if (result !== 'saved') {
        failed.text = true;
        failed.blocked ||= result === 'blocked';
      } else if (texts.get(id) === patch) texts.delete(id);
    }
    for (const id of [...photos]) {
      const request = find(id);
      const result = request ? await put(PHOTOS + id, request.photos) : 'saved';
      if (result === 'saved') photos.delete(id);
      else {
        failed.photos = true;
        failed.blocked ||= result === 'blocked';
      }
    }
    report(!failed.text && !failed.photos ? '' : failed.blocked ? BLOCKED : failed.text ? NO_ROOM : NO_PHOTOS);
  };

  // 저장과 삭제를 한 줄로 세움. 지운 요청서가 늦게 끝난 저장으로 되살아나지 않게 함
  const run = (job: () => Promise<void> = async () => {}) => {
    queue = queue.then(job).then(flush);
    return queue;
  };

  return {
    add: (r: RepairRequest) => {
      texts.set(r.id, r);
      if (r.photos.length) photos.add(r.id);
      return run();
    },
    update: (id: string, patch: Partial<RepairRequest>) => {
      texts.set(id, { ...texts.get(id), ...patch });
      return run();
    },
    /** 이 탭에서 바꿨지만 아직 저장하지 못한 항목 */
    unsaved: (id: string) => texts.get(id),
    /** 다른 탭이 자리를 만들려고 지운 사진. 이 탭에 남아 있으니 자리가 나면 다시 저장함 */
    keepPhotos: (id: string) => void photos.add(id),
    /** 저장하지 못한 것이 남아 있으면 다시 해 봄 */
    retry: () => (texts.size || photos.size ? run() : queue),
    remove: async (id: string) => {
      let failed = false;
      await run(async () => {
        try {
          await storage.removeItem(REQUEST + id);
          await storage.removeItem(PHOTOS + id);
        } catch {
          failed = true;
        }
      });
      if (failed) report(NOT_REMOVED);
    },
  };
}
