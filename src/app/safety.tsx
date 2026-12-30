import { StyleSheet, Text, View } from 'react-native';
import { Screen } from '../components/Screen';
import { Title } from '../components/Title';
import { GAS_FIRST, POWER_FIRST, WATER_FIRST, WET_ELECTRIC_FIRST } from '../logic/catalog';
import { canReadPhotos } from '../services/photoReading';
import { theme } from '../theme';

const RULES = [
  { title: '탄 냄새, 연기, 그을음', lines: POWER_FIRST },
  { title: '가스 냄새', lines: GAS_FIRST },
  { title: '콘센트나 전기제품이 젖었을 때', lines: WET_ELECTRIC_FIRST },
  { title: '물이 샐 때', lines: WATER_FIRST },
  { title: '차단기가 자꾸 내려갈 때', lines: ['억지로 올려 두지 마세요. 전기가 새는 상태일 수 있습니다.', '마지막에 꽂은 가전제품의 플러그를 빼고 전기 기사를 부르세요.'] },
  { title: '높은 창문', lines: ['몸을 밖으로 내밀지 마세요.', '방충망이 빠졌으면 창문을 닫아 두고 맡기세요.'] },
  { title: '세제', lines: ['서로 다른 세제를 섞지 마세요. 해로운 가스가 나올 수 있습니다.'] },
];

export default function Safety() {
  return (
    <Screen name="안전 수칙">
      <Title style={{ marginBottom: 20 }}>고치기 전에 먼저 할 일</Title>
      {RULES.map((rule) => (
        <View key={rule.title} style={styles.rule}>
          <Text role="heading" aria-level={2} style={styles.head}>{rule.title}</Text>
          {rule.lines.map((line) => <Text key={line} style={styles.line}>{line}</Text>)}
        </View>
      ))}
      <Text style={styles.note}>고치다의 안내는 흔한 원인을 정리한 것입니다. 현장을 본 기사의 말이 먼저입니다. 요청서와 사진은 이 기기에만 저장됩니다.{canReadPhotos ? ' 사진을 붙이면 분석을 위해 Google로 보냅니다.' : ''}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  rule: { paddingVertical: 20, borderTopWidth: 1, borderTopColor: theme.colors.line },
  head: { ...theme.type.head, color: theme.colors.ink, marginBottom: 4 },
  line: { ...theme.type.body, color: theme.colors.ink },
  note: { ...theme.type.small, color: theme.colors.sub, marginTop: 16 },
});
