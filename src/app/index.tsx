import { StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Icon } from '../components/Icon';
import { Screen } from '../components/Screen';
import { Tap, TextButton, useGuard } from '../components/Tap';
import { Title } from '../components/Title';
import { useRequests } from '../context/RequestsContext';
import { ITEMS } from '../logic/catalog';
import { titleOf, type Status } from '../logic/request';
import { theme } from '../theme';

const STATUS: Record<Status, string> = { made: '아직 안 보냄', sent: '보냄', done: '수리 끝' };

const day = (t: number) => new Date(t).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' });

/** 첫 화면이 곧 첫 질문. 고르면 바로 다음 질문으로 감 */
export default function Home() {
  const { requests, broken, problem, remove } = useRequests();
  const guard = useGuard();
  const start = (params: { item: string; symptom?: string }) => guard(() => router.push({ pathname: '/new', params }));
  return (
    <Screen name="고치다" root problem={problem} right={<TextButton title="안전 수칙" onPress={() => router.push('/safety')} />}>
      <Title>무엇이 고장 났나요?</Title>
      <Text style={styles.lead}>몇 가지만 고르면 수리 기사에게 보낼 글을 만들어 드립니다.</Text>
      {/* 급한 두 가지는 목록에서 찾지 않고 바로 누르게 함. 작은 화면에서도 내리지 않고 보여야 함 */}
      <View style={styles.urgent}>
        <TextButton title="가스 냄새가 나요" danger onPress={() => start({ item: 'other', symptom: 'gas' })} />
        <TextButton title="탄 냄새나 연기가 나요" danger onPress={() => start({ item: 'electric', symptom: 'burnt' })} />
      </View>
      <View style={styles.grid}>
        {ITEMS.map((item) => (
          <Tap key={item.key} style={styles.item} onPress={() => start({ item: item.key })}>
            <Icon name={item.icon} color={theme.colors.accent} />
            <Text style={styles.label}>{item.label}</Text>
          </Tap>
        ))}
      </View>
      {!!requests?.length && (
        <View style={styles.saved}>
          <Text role="heading" aria-level={2} style={styles.head}>내 요청서</Text>
          {requests.map((r) => (
            <Tap key={r.id} style={styles.row} onPress={() => router.push({ pathname: '/request', params: { id: r.id } })}>
              <Text style={styles.label}>{titleOf(r)}</Text>
              <Text style={styles.meta}>
                {day(r.createdAt)}, {STATUS[r.status]}{r.quotes.length ? `, 견적 ${r.quotes.length}곳` : ''}
              </Text>
            </Tap>
          ))}
        </View>
      )}
      {!!broken.length && (
        <View style={styles.saved}>
          <Text style={styles.label}>열지 못한 요청서가 {broken.length}건 있습니다</Text>
          <Text style={styles.meta}>저장된 내용이 깨져 열 수 없습니다.</Text>
          <TextButton title="깨진 요청서 지우기" danger onPress={() => broken.forEach(remove)} />
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  lead: { ...theme.type.body, color: theme.colors.sub, marginTop: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 20, marginTop: 16, borderTopWidth: 1, borderTopColor: theme.colors.line },
  item: { width: '46%', flexGrow: 1, minHeight: 104, paddingVertical: 18, gap: 10, justifyContent: 'center', borderBottomWidth: 1, borderBottomColor: theme.colors.line },
  label: { ...theme.type.strong, color: theme.colors.ink },
  urgent: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 28, marginTop: 16 },
  saved: { marginTop: 56 },
  head: { ...theme.type.head, color: theme.colors.ink, marginBottom: 6 },
  row: { paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: theme.colors.line },
  meta: { ...theme.type.small, color: theme.colors.sub },
});
