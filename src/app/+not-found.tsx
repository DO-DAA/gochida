import { router } from 'expo-router';
import { Screen } from '../components/Screen';
import { Button } from '../components/Tap';
import { Title } from '../components/Title';

export default function NotFound() {
  return (
    <Screen name="없는 화면" root>
      <Title style={{ marginBottom: 28 }}>없는 화면입니다</Title>
      <Button title="처음으로" onPress={() => router.replace('/')} />
    </Screen>
  );
}
