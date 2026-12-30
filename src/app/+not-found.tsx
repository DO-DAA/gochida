import { StyleSheet, Text } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '../components/Screen';
import { Button } from '../components/Tap';
import { theme } from '../theme';

export default function NotFound() {
  return (
    <Screen name="없는 화면" root>
      <Text role="heading" aria-level={1} style={styles.title}>없는 화면입니다</Text>
      <Button title="처음으로" onPress={() => router.replace('/')} />
    </Screen>
  );
}

const styles = StyleSheet.create({ title: { ...theme.type.title, color: theme.colors.ink, marginBottom: 28 } });
