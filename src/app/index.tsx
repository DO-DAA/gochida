import { StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Icon } from '../components/Icon';
import { Screen } from '../components/Screen';
import { Tap, TextButton } from '../components/Tap';
import { useRequests } from '../context/RequestsContext';
import { ITEMS } from '../logic/catalog';
import { titleOf, type Status } from '../logic/request';
import { theme } from '../theme';

const STATUS: Record<Status, string> = { made: '아직 안 보냄', sent: '보냄', done: '수리 끝' };

const day = (t: number) => new Date(t).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' });

/** 첫 화면이 곧 첫 질문. 고르면 바로 다음 질문으로 감 */
export default function Home() {
  const { requests, problem } = useRequests();
  return (
    <Screen name="고치다" root problem={problem} right={<TextButton title="안전 수칙" onPress={() => router.push('/safety')} />}>
      <Text role="heading" aria-level={1} style={styles.title}>무엇이 고장 났나요?</Text>
      <Text style={styles.lead}>몇 가지만 고르면 수리 기사에게 보낼 글을 만들어 드립니다.</Text>
      <View style={styles.grid}>
        {ITEMS.map((item) => (
          <Tap key={item.key} style={styles.item} onPress={() => router.push({ pathname: '/new', params: { item: item.key } })}>
            <Icon name={item.icon} color={theme.colors.accent} />
            <Text style={styles.label}>{item.label}</Text>
          </Tap>
        ))}
      </View>
      {/* 급한 두 가지는 목록에서 찾지 않고 바로 누르게 함 */}
      <View style={styles.urgent}>
        <TextButton title="가스 냄새가 나요" danger onPress={() => router.push({ pathname: '/new', params: { item: 'other', symptom: 'gas' } })} />
        <TextButton title="탄 냄새가 나요" danger onPress={() => router.push({ pathname: '/new', params: { item: 'electric', symptom: 'burnt' } })} />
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
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { ...theme.type.title, color: theme.colors.ink },
  lead: { ...theme.type.body, color: theme.colors.sub, marginTop: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 20, marginTop: 28, borderTopWidth: 1, borderTopColor: theme.colors.line },
  item: { width: '46%', flexGrow: 1, minHeight: 104, paddingVertical: 18, gap: 10, justifyContent: 'center', borderBottomWidth: 1, borderBottomColor: theme.colors.line },
  label: { ...theme.type.strong, color: theme.colors.ink },
  urgent: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 28, marginTop: 24 },
  saved: { marginTop: 56 },
  head: { ...theme.type.head, color: theme.colors.ink, marginBottom: 6 },
  row: { paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: theme.colors.line },
  meta: { ...theme.type.small, color: theme.colors.sub },
});
