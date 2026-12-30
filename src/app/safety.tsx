import { StyleSheet, Text, View } from 'react-native';
import { Screen } from '../components/Screen';
import { theme } from '../theme';

const RULES = [
  { title: '탄 냄새나 연기', lines: ['차단기를 내리고 다시 올리지 마세요.', '불꽃이 보이면 바로 나와서 119에 신고하세요.'] },
  { title: '가스 냄새', lines: ['가스 밸브를 잠그고 창문을 여세요.', '전등이나 환풍기 스위치를 만지지 마세요.', '밖으로 나와 119나 도시가스 회사에 신고하세요.'] },
  { title: '물이 샐 때', lines: ['가까운 밸브를 잠그세요. 못 찾으면 수도 계량기 옆 밸브를 잠그세요.', '젖은 콘센트는 만지지 말고 차단기부터 내리세요.'] },
  { title: '높은 창문', lines: ['몸을 밖으로 내밀지 마세요.', '방충망이 빠졌으면 창문을 닫아 두고 맡기세요.'] },
  { title: '세제', lines: ['서로 다른 세제를 섞지 마세요. 해로운 가스가 나올 수 있습니다.'] },
];

export default function Safety() {
  return (
    <Screen name="안전 수칙">
      <Text role="heading" aria-level={1} style={styles.title}>고치기 전에 먼저 할 일</Text>
      {RULES.map((rule) => (
        <View key={rule.title} style={styles.rule}>
          <Text role="heading" aria-level={2} style={styles.head}>{rule.title}</Text>
          {rule.lines.map((line) => <Text key={line} style={styles.line}>{line}</Text>)}
        </View>
      ))}
      <Text style={styles.note}>고치다의 안내는 흔한 원인을 정리한 것입니다. 현장을 본 기사의 말이 먼저입니다. 요청서와 사진은 이 기기에만 저장됩니다.</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { ...theme.type.title, color: theme.colors.ink, marginBottom: 20 },
  rule: { paddingVertical: 20, borderTopWidth: 1, borderTopColor: theme.colors.line },
  head: { ...theme.type.head, color: theme.colors.ink, marginBottom: 4 },
  line: { ...theme.type.body, color: theme.colors.ink },
  note: { ...theme.type.small, color: theme.colors.sub, marginTop: 16 },
});
