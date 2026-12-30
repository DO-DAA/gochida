import React, { useEffect, useRef, useState } from 'react';
import { Image, Linking, Platform, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Icon } from '../components/Icon';
import { Level } from '../components/Level';
import { Screen, useReady } from '../components/Screen';
import { Button, Tap, TextButton, useGuard } from '../components/Tap';
import { Title } from '../components/Title';
import { useRequests } from '../context/RequestsContext';
import { findItem, findSymptom, PLACES, SINCE } from '../logic/catalog';
import { buildMessage, type PhotoReading } from '../logic/request';
import { canReadPhotos, readPhotos } from '../services/photoReading';
import { MAX_PHOTOS, pickPhotos, type Picked } from '../services/photos';
import { theme } from '../theme';

type Params = { item?: string; symptom?: string; safe?: string; what?: string; place?: string; since?: string };

function Question({ title, options, onPick }: { title: string; options: readonly { key: string; label: string }[]; onPick: (key: string) => void }) {
  return (
    <>
      <Title>{title}</Title>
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
const ORDER = ['since', 'place', 'what', 'safe', 'symptom'] as const;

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
  const [what, setWhat] = useState(params.what ?? '');
  const guard = useGuard(JSON.stringify(params));
  const left = useRef(false);

  useEffect(() => {
    left.current = false;
    return () => {
      left.current = true;
    };
  }, []);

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
    const last = ORDER.find((k) => params[k] !== undefined);
    if (!last) return router.replace('/');
    const { [last]: _, ...rest } = params;
    return router.replace({ pathname: '/new', params: rest });
  };
  const next = (answer: Params) => guard(() => router.push({ pathname: '/new', params: { ...params, ...answer } }));
  // 「그 밖의 고장」은 물건 이름을 한 번 더 물음
  const total = item.key === 'other' ? 5 : 4;
  // 잘못 골랐으면 여기서 알아차리게 함
  const picked = <Text style={styles.picked}>{[item.label, symptom?.label, params.what, params.place, params.since].filter(Boolean).join(' · ')}</Text>;

  if (!symptom) {
    return (
      <Screen name={item.label} onBack={back} right={<Level step={0} total={total} />}>
        <Question title="어떤 상태인가요?" options={item.symptoms} onPick={(key) => next({ symptom: key })} />
      </Screen>
    );
  }

  if (symptom.gate && (!params.safe || symptom.gate === 'report')) {
    return (
      <Screen name="먼저 할 일" onBack={back}>
        <View style={styles.danger}>
          <Title>{symptom.headline}</Title>
          {symptom.first?.map((line, i) => (
            <View key={line} style={styles.stepRow}>
              <Text style={styles.stepNumber}>{i + 1}</Text>
              <Text style={styles.step}>{line}</Text>
            </View>
          ))}
        </View>
        {symptom.gate === 'do'
          ? <Button title="확인했습니다. 계속하기" onPress={() => next({ safe: '1' })} />
          : <Button title="밖으로 나온 뒤 119에 전화하기" onPress={() => guard(() => void Linking.openURL('tel:119'))} />}
        {symptom.gate === 'leave' && (
          <View style={{ marginTop: 12 }}>
            <TextButton title="이제 안전합니다. 요청서 만들기" onPress={() => next({ safe: '1' })} />
          </View>
        )}
      </Screen>
    );
  }

  if (item.key === 'other' && params.what === undefined) {
    return (
      <Screen name="무엇인가요" onBack={back} right={<Level step={1} total={total} />}>
        {picked}
        <Title>무엇이 고장 났나요?</Title>
        <TextInput
          value={what}
          onChangeText={setWhat}
          onSubmitEditing={() => what.trim() && next({ what: what.trim() })}
          placeholder="예: 신발장 문"
          aria-label="고장 난 물건"
          placeholderTextColor={theme.colors.sub}
          maxLength={20}
          returnKeyType="next"
          style={styles.input}
        />
        <Button title="다음" disabled={!what.trim()} onPress={() => next({ what: what.trim() })} />
        <View style={{ marginTop: 12 }}>
          <TextButton title="이름을 모르겠어요" onPress={() => next({ what: '' })} />
        </View>
      </Screen>
    );
  }

  if (!params.place) {
    return (
      <Screen name="어디인가요" onBack={back} right={<Level step={total - 3} total={total} />}>
        {picked}
        <Question title="어디인가요?" options={plain(PLACES)} onPick={(place) => next({ place })} />
      </Screen>
    );
  }

  if (!params.since) {
    return (
      <Screen name="언제부터인가요" onBack={back} right={<Level step={total - 2} total={total} />}>
        {picked}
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
    const answers = { item: item.key, symptom: symptom.key, what: params.what || undefined, place: params.place!, since: params.since! };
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
      // 기다리다 뒤로 나갔으면 요청서를 만들지 않음
      if (left.current) return;
      setReading(false);
    }
    const id = Date.now().toString(36);
    add({
      ...answers, id, createdAt: Date.now(), photos: photos.map((p) => p.uri), status: 'made', quotes: [], reading: found,
      message: buildMessage({ ...answers, photoCount: photos.length }, found),
    });
    Object.assign(draft, { of: '', photos: [] });
    // 만든 뒤에는 뒤로 가기가 질문이 아니라 첫 화면으로 가게 함. 질문 도중 새로 고쳤으면 맨 앞 화면도 질문이라 첫 화면으로 바꿈
    if (router.canDismiss()) router.dismissAll();
    router.replace('/');
    // 바로 이어서 열면 방문 기록에 첫 화면이 남지 않아 브라우저 뒤로 가기가 질문으로 감
    setTimeout(() => router.push({ pathname: '/request', params: { id, ...(failed && { failed }) } }), 0);
  };

  return (
    <Screen name="사진" onBack={back} right={<Level step={photos.length ? total : total - 1} total={total} />}>
      {picked}
      <Title>사진이 있나요?</Title>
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
        onPress={() => guard(() => void finish())}
        disabled={reading}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  picked: { ...theme.type.small, color: theme.colors.sub, marginBottom: 6 },
  hint: { ...theme.type.body, color: theme.colors.sub, marginTop: 8 },
  options: { marginTop: 24, borderTopWidth: 1, borderTopColor: theme.colors.line },
  option: { minHeight: 64, justifyContent: 'center', borderBottomWidth: 1, borderBottomColor: theme.colors.line },
  optionText: { ...theme.type.head, fontWeight: '500', color: theme.colors.ink },
  input: { ...theme.type.head, fontWeight: '500', color: theme.colors.ink, minHeight: 60, marginTop: 24, marginBottom: 24, borderBottomWidth: 1, borderBottomColor: theme.colors.sub },
  danger: { backgroundColor: theme.colors.dangerPaper, borderRadius: theme.radius, padding: 22, marginBottom: 20 },
  stepRow: { flexDirection: 'row', gap: 14, marginTop: 14 },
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
