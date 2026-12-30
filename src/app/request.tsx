import React, { useState } from 'react';
import { Image, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Quotes } from '../components/Quotes';
import { Screen, useReady } from '../components/Screen';
import { Button, Tap, TextButton } from '../components/Tap';
import { useRequests } from '../context/RequestsContext';
import { REPAIR_PRICE_GUIDES } from '../data/repairPriceGuides';
import { titleOf, verdictOf, type RepairRequest, type Status } from '../logic/request';
import { copyText, shareRequest } from '../services/send';
import { theme } from '../theme';

const STATUS: { value: Status; label: string }[] = [
  { value: 'made', label: '아직 안 보냄' }, { value: 'sent', label: '보냄' }, { value: 'done', label: '수리 끝' },
];

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text role="heading" aria-level={2} style={styles.head}>{title}</Text>
      {children}
    </View>
  );
}

function Steps({ lines, danger }: { lines: string[]; danger?: boolean }) {
  return lines.map((line, i) => (
    <View key={line} style={styles.stepRow}>
      <Text style={[styles.stepNumber, danger && { color: theme.colors.danger }]}>{i + 1}</Text>
      <Text style={styles.step}>{line}</Text>
    </View>
  ));
}

const Lines = ({ lines }: { lines: string[] }) => lines.map((line) => <Text key={line} style={styles.body}>{line}</Text>);

export default function RequestScreen() {
  const { id, failed } = useLocalSearchParams<{ id?: string; failed?: string }>();
  const { requests, problem } = useRequests();
  const ready = useReady();
  const request = requests?.find((r) => r.id === id);
  if (request) return <Detail request={request} failed={failed} problem={problem} />;
  return (
    <Screen name="요청서" root problem={problem}>
      {ready && requests && (
        <>
          <Text role="heading" aria-level={1} style={[styles.title, { marginBottom: 12 }]}>요청서를 찾지 못했습니다</Text>
          <Text style={[styles.body, { marginBottom: 28 }]}>요청서는 만든 기기에만 저장됩니다. 지웠거나 다른 기기에서 만든 요청서는 열 수 없습니다.</Text>
          <Button title="처음으로" onPress={() => router.replace('/')} />
        </>
      )}
    </Screen>
  );
}

/** 결론 → 먼저 할 일 → 보낼 글 → 받은 견적 → 참고 순서 */
function Detail({ request: r, failed, problem }: { request: RepairRequest; failed?: string; problem: string }) {
  const { update, remove } = useRequests();
  const [said, setSaid] = useState('');
  const [asking, setAsking] = useState(false);
  const v = verdictOf(r)!;
  const guide = REPAIR_PRICE_GUIDES[v.guide ?? ''];

  const copy = async (text: string) => {
    try {
      await copyText(text);
      setSaid('복사했습니다. 문자나 채팅창에 붙여 넣으세요.');
    } catch {
      setSaid('복사하지 못했습니다. 글을 길게 눌러 직접 복사해 주세요.');
    }
  };
  const share = async () => {
    try {
      const result = await shareRequest(r.message, r.photos);
      if (result === 'copied') setSaid('이 브라우저에서는 공유할 수 없어 글을 복사했습니다. 사진은 따로 보내 주세요.');
      if (result === 'shared' || result === 'textOnly') {
        setSaid(result === 'textOnly' && r.photos.length ? '글만 보냈습니다. 사진은 따로 보내 주세요.' : '');
        if (r.status === 'made') update(r.id, { status: 'sent' });
      }
    } catch {
      setSaid('공유하지 못했습니다. 복사해서 보내 주세요.');
    }
  };

  return (
    <Screen name={titleOf(r)} problem={problem}>
      <Text style={styles.name}>{titleOf(r)}</Text>
      <Text role="heading" aria-level={1} style={styles.title}>{v.headline}</Text>
      <Text style={styles.cause}>{v.cause}</Text>
      {!!failed && <Text role="alert" style={styles.warn}>{failed} 답하신 내용으로 요청서를 만들었습니다.</Text>}

      {v.first && (
        <View style={v.verdict === 'call' ? styles.danger : styles.section}>
          <Text role="heading" aria-level={2} style={styles.head}>먼저 할 일</Text>
          <Steps lines={v.first} danger={v.verdict === 'call'} />
        </View>
      )}
      {v.checks && <Section title={v.verdict === 'try' ? '직접 확인하기' : '맡기기 전에 볼 것'}><Steps lines={v.checks} /></Section>}

      <Section title={v.verdict === 'try' ? '그래도 안 되면 보낼 글' : '기사에게 보낼 글'}>
        <View style={styles.message}>
          {/* 같은 글을 보이지 않게 깔아 글 길이만큼 칸이 늘고 줄게 함 */}
          <Text aria-hidden style={[styles.messageText, { opacity: 0 }]}>{r.message + '\n'}</Text>
          <TextInput
            value={r.message}
            onChangeText={(message) => update(r.id, { message })}
            multiline
            scrollEnabled={false}
            aria-label="기사에게 보낼 글"
            style={[styles.messageText, styles.messageInput]}
          />
        </View>
        {!!r.photos.length && (
          <View style={styles.photos}>
            {r.photos.map((uri, i) => <Image key={i} source={{ uri }} style={styles.photo} accessibilityLabel={`보낼 사진 ${i + 1}`} />)}
          </View>
        )}
        <View style={styles.actions}>
          <View style={{ flex: 1 }}><Button title="보내기" onPress={() => void share()} /></View>
          <TextButton title="글만 복사" onPress={() => void copy(r.message)} />
        </View>
        <Text role="status" style={styles.said}>{said}</Text>
      </Section>

      <Section title="받은 견적">
        <Quotes quotes={r.quotes} onChange={(quotes) => update(r.id, { quotes })} onCopy={(text) => void copy(text)} />
      </Section>

      {r.reading && (
        <Section title="AI가 사진에서 본 것">
          <Lines lines={r.reading.seen} />
          {!!r.reading.unsure.length && <Text style={styles.small}>사진만으로 알 수 없는 것: {r.reading.unsure.join(' ')}</Text>}
        </Section>
      )}

      <Section title="직접 하지 마세요"><Lines lines={v.avoid} /></Section>

      {guide && (
        <Section title="대략 얼마인가요">
          <Text style={styles.body}>{guide.title} {guide.range}</Text>
          <Text style={styles.small}>고치다에서 대략 잡은 금액입니다. {guide.factors.join(', ')}에 따라 달라집니다.</Text>
        </Section>
      )}

      <Section title="진행 상태">
        <View style={styles.status} role="radiogroup" aria-label="진행 상태">
          {STATUS.map((s) => (
            <Tap key={s.value} role="radio" aria-checked={s.value === r.status} style={styles.state} onPress={() => update(r.id, { status: s.value })}>
              <Text style={[styles.stateText, s.value === r.status && styles.stateOn]}>{s.label}</Text>
            </Tap>
          ))}
        </View>
      </Section>

      <View style={styles.end}>
        {asking ? (
          <>
            <Text style={styles.body}>글과 사진, 적어 둔 견적이 모두 지워집니다.</Text>
            <View style={styles.actions}>
              <TextButton title="지우기" danger onPress={() => { router.dismissAll(); router.replace('/'); remove(r.id); }} />
              <TextButton title="그대로 두기" onPress={() => setAsking(false)} />
            </View>
          </>
        ) : <TextButton title="요청서 지우기" onPress={() => setAsking(true)} />}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  name: { ...theme.type.small, color: theme.colors.sub, marginBottom: 6 },
  title: { ...theme.type.title, color: theme.colors.ink },
  cause: { ...theme.type.body, color: theme.colors.sub, marginTop: 8 },
  warn: { ...theme.type.small, color: theme.colors.danger, marginTop: 14 },
  section: { marginTop: 40 },
  danger: { marginTop: 28, padding: 22, borderRadius: theme.radius, backgroundColor: theme.colors.dangerPaper },
  head: { ...theme.type.head, color: theme.colors.ink, marginBottom: 8 },
  body: { ...theme.type.body, color: theme.colors.ink },
  small: { ...theme.type.small, color: theme.colors.sub, marginTop: 4 },
  stepRow: { flexDirection: 'row', gap: 12, paddingVertical: 6 },
  stepNumber: { ...theme.type.strong, color: theme.colors.accent, width: 12 },
  step: { ...theme.type.body, color: theme.colors.ink, flex: 1 },
  message: { backgroundColor: theme.colors.paper, borderRadius: theme.radius },
  messageText: { ...theme.type.body, color: theme.colors.ink, padding: 20, textAlignVertical: 'top' },
  messageInput: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  photos: { flexDirection: 'row', gap: 10, marginTop: 10 },
  photo: { width: 96, height: 96, borderRadius: theme.radius },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 24, marginTop: 14 },
  said: { ...theme.type.small, color: theme.colors.sub, minHeight: 22, marginTop: 8 },
  status: { flexDirection: 'row', columnGap: 24, flexWrap: 'wrap' },
  state: { minHeight: 44, minWidth: 32, justifyContent: 'center' },
  stateText: { ...theme.type.body, color: theme.colors.sub, borderBottomWidth: 2, borderBottomColor: 'transparent' },
  stateOn: { color: theme.colors.accent, fontWeight: '700', borderBottomColor: theme.colors.accent },
  end: { marginTop: 48, paddingTop: 12, borderTopWidth: 1, borderTopColor: theme.colors.line },
});
