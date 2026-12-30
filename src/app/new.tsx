import React, { useEffect, useState } from 'react';
import { Image, Linking, Platform, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Icon } from '../components/Icon';
import { Level } from '../components/Level';
import { Screen, useReady } from '../components/Screen';
import { Button, Tap, TextButton } from '../components/Tap';
import { useRequests } from '../context/RequestsContext';
import { findItem, findSymptom, PLACES, SINCE } from '../logic/catalog';
import { buildMessage, type PhotoReading } from '../logic/request';
import { canReadPhotos, readPhotos } from '../services/photoReading';
import { MAX_PHOTOS, pickPhotos, type Picked } from '../services/photos';
import { theme } from '../theme';

type Params = { item?: string; symptom?: string; place?: string; since?: string; safe?: string };

const TOTAL = 4;

function Question({ title, hint, options, onPick }: { title: string; hint?: string; options: readonly { key: string; label: string }[]; onPick: (key: string) => void }) {
  return (
    <>
      <Text role="heading" aria-level={1} style={styles.title}>{title}</Text>
      {!!hint && <Text style={styles.hint}>{hint}</Text>}
      <View style={styles.options}>
        {options.map((o) => (
          <Tap key={o.key} style={styles.option} onPress={() => onPick(o.key)}>
            <Text style={styles.optionText}>{o.label}</Text>
          </Tap>
        ))}
      </View>
    </>
  );
}

/** 답을 고치러 앞 질문에 다녀와도 고른 사진이 남게 함. 요청서를 만들면 비움 */
const draft = { of: '', photos: [] as Picked[] };

/** 답이 쌓이는 순서. 새로 고친 뒤처럼 앞 화면이 없을 때 뒤에서부터 하나씩 뺌 */
const ORDER = ['since', 'place', 'safe', 'symptom'] as const;

const plain = (list: readonly string[]) => list.map((label) => ({ key: label, label }));

/** 답이 주소에 쌓이고, 아직 없는 답이 곧 지금 질문. 뒤로 가기가 앞 질문으로 감 */
export default function NewRequest() {
  const params = useLocalSearchParams<Params>();
  const ready = useReady();
  const { add } = useRequests();
  const item = findItem(params.item ?? '');
  const symptom = findSymptom(params.item ?? '', params.symptom ?? '');
  const of = `${params.item}/${params.symptom}`;
  const [photos, setPhotos] = useState<Picked[]>(() => (draft.of === of ? draft.photos : []));
  const [notice, setNotice] = useState('');
  const [reading, setReading] = useState(false);

  useEffect(() => {
    if (photos.length || draft.of === of) Object.assign(draft, { of, photos });
  }, [of, photos]);

  // 없는 고장이 적힌 주소로 들어오면 첫 질문으로 보냄
  useEffect(() => {
    if (ready && !item) router.replace('/');
  }, [ready, item]);
  if (!ready || !item) return <Screen name="요청서 만들기">{null}</Screen>;

  const back = () => {
    if (router.canGoBack()) return router.back();
    const last = ORDER.find((k) => params[k]);
    if (!last) return router.replace('/');
    const { [last]: _, ...rest } = params;
    return router.replace({ pathname: '/new', params: rest });
  };
  const next = (answer: Params) => router.push({ pathname: '/new', params: { ...params, ...answer } });

  if (!symptom) {
    return (
      <Screen name={item.label} onBack={back} right={<Level step={0} total={TOTAL} />}>
        <Question title="어떤 상태인가요?" options={item.symptoms} onPick={(key) => next({ symptom: key })} />
      </Screen>
    );
  }

  if (symptom.emergency && (!params.safe || symptom.reportOnly)) {
    return (
      <Screen name="먼저 할 일" onBack={back}>
        <View style={styles.danger}>
          <Text role="heading" aria-level={1} style={styles.title}>{symptom.headline}</Text>
          {symptom.first?.map((line, i) => (
            <View key={line} style={styles.stepRow}>
              <Text style={styles.stepNumber}>{i + 1}</Text>
              <Text style={styles.step}>{line}</Text>
            </View>
          ))}
        </View>
        <Button title="밖으로 나온 뒤 119에 전화하기" onPress={() => void Linking.openURL('tel:119')} />
        {!symptom.reportOnly && (
          <View style={{ marginTop: 12 }}>
            <TextButton title="이제 안전합니다. 요청서 만들기" onPress={() => next({ safe: '1' })} />
          </View>
        )}
      </Screen>
    );
  }

  if (!params.place) {
    return (
      <Screen name="어디인가요" onBack={back} right={<Level step={1} total={TOTAL} />}>
        <Question title="어디인가요?" options={plain(PLACES)} onPick={(place) => next({ place })} />
      </Screen>
    );
  }

  if (!params.since) {
    return (
      <Screen name="언제부터인가요" onBack={back} right={<Level step={2} total={TOTAL} />}>
        <Question title="언제부터 그랬나요?" options={plain(SINCE)} onPick={(since) => next({ since })} />
      </Screen>
    );
  }

  const pick = async (from: 'camera' | 'library') => {
    setNotice('');
    try {
      const picked = await pickPhotos(from, MAX_PHOTOS - photos.length);
      setPhotos((prev) => [...prev, ...picked.photos].slice(0, MAX_PHOTOS));
      setNotice(picked.notice);
    } catch (e) {
      setNotice(e instanceof Error ? e.message : '사진을 불러오지 못했습니다.');
    }
  };

  const finish = async () => {
    const answers = { item: item.key, symptom: symptom.key, place: params.place!, since: params.since! };
    let found: PhotoReading | undefined;
    let failed = '';
    const base64s = photos.flatMap((p) => (p.base64 ? [p.base64] : []));
    if (canReadPhotos && base64s.length) {
      setReading(true);
      try {
        found = await readPhotos(answers, base64s);
      } catch (e) {
        // 분석이 안 돼도 답한 내용으로 요청서는 만듦. 이유는 다음 화면에서 알림
        failed = e instanceof Error ? e.message : '사진을 분석하지 못했습니다.';
      }
      setReading(false);
    }
    const id = Date.now().toString(36);
    add({
      ...answers, id, createdAt: Date.now(), photos: photos.map((p) => p.uri), status: 'made', quotes: [], reading: found,
      message: buildMessage({ ...answers, photoCount: photos.length }, found),
    });
    Object.assign(draft, { of: '', photos: [] });
    // 만든 뒤에는 뒤로 가기가 질문이 아니라 첫 화면으로 가게 함
    const made = { pathname: '/request', params: { id, ...(failed && { failed }) } } as const;
    if (router.canDismiss()) {
      router.dismissAll();
      router.push(made);
    } else router.replace(made);
  };

  return (
    <Screen name="사진" onBack={back} right={<Level step={photos.length ? TOTAL : 3} total={TOTAL} />}>
      <Text role="heading" aria-level={1} style={styles.title}>사진이 있나요?</Text>
      <Text style={styles.hint}>찍을 곳: {symptom.photo}</Text>
      {canReadPhotos && <Text style={styles.hint}>붙인 사진은 분석을 위해 Google로 보냅니다.</Text>}
      <View style={styles.photos}>
        {photos.map((p, i) => (
          <View key={p.uri.slice(-40) + i} style={styles.photo}>
            <Image source={{ uri: p.uri }} style={styles.image} accessibilityLabel={`고른 사진 ${i + 1}`} />
            <Tap style={styles.remove} aria-label={`사진 ${i + 1} 빼기`} onPress={() => setPhotos((prev) => prev.filter((_, n) => n !== i))}>
              <Icon name="close" size={18} color="#FFFFFF" />
            </Tap>
          </View>
        ))}
        {photos.length < MAX_PHOTOS && (
          <Tap style={[styles.photo, styles.addPhoto]} onPress={() => void pick('library')} disabled={reading}>
            <Icon name="plus" color={theme.colors.accent} />
            <Text style={styles.addText}>사진 고르기</Text>
          </Tap>
        )}
      </View>
      {Platform.OS !== 'web' && photos.length < MAX_PHOTOS && <TextButton title="지금 찍기" onPress={() => void pick('camera')} disabled={reading} />}
      <Text role="alert" style={styles.notice}>{notice}</Text>
      <Button
        title={reading ? '사진을 분석하고 있습니다' : photos.length ? '요청서 만들기' : '사진 없이 만들기'}
        onPress={() => void finish()}
        disabled={reading}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { ...theme.type.title, color: theme.colors.ink },
  hint: { ...theme.type.body, color: theme.colors.sub, marginTop: 8 },
  options: { marginTop: 24, borderTopWidth: 1, borderTopColor: theme.colors.line },
  option: { minHeight: 64, justifyContent: 'center', borderBottomWidth: 1, borderBottomColor: theme.colors.line },
  optionText: { ...theme.type.head, fontWeight: '500', color: theme.colors.ink },
  danger: { backgroundColor: theme.colors.dangerPaper, borderRadius: theme.radius, padding: 24, marginBottom: 20 },
  stepRow: { flexDirection: 'row', gap: 14, marginTop: 18 },
  stepNumber: { ...theme.type.head, color: theme.colors.danger, width: 14 },
  step: { ...theme.type.head, fontWeight: '500', color: theme.colors.ink, flex: 1 },
  photos: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 24 },
  photo: { width: 106, height: 106, borderRadius: theme.radius, overflow: 'hidden' },
  image: { width: '100%', height: '100%' },
  remove: { position: 'absolute', top: 0, right: 0, width: 36, height: 36, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(22,24,29,0.6)' },
  addPhoto: { borderWidth: 1, borderColor: theme.colors.line, backgroundColor: theme.colors.paper, alignItems: 'center', justifyContent: 'center', gap: 6 },
  addText: { ...theme.type.small, color: theme.colors.ink },
  notice: { ...theme.type.small, color: theme.colors.danger, minHeight: 22, marginTop: 14, marginBottom: 14 },
});
