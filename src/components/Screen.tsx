import React, { useSyncExternalStore } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Head from 'expo-router/head';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { theme } from '../theme';
import { Icon } from './Icon';
import { Tap } from './Tap';

interface Props {
  /** 브라우저 탭 제목 */
  name: string;
  children: React.ReactNode;
  /** 머리줄 오른쪽 */
  right?: React.ReactNode;
  /** 첫 화면은 뒤로 가기 대신 앱 이름을 보임 */
  root?: boolean;
  /** 화면 아래에 고정해 보이는 문제 알림. 어디까지 내려가 있어도 보여야 하는 것만 */
  problem?: string;
  /** 앞 화면으로 가는 방법이 다를 때 */
  onBack?: () => void;
}

/** 앞 화면이 없으면(주소로 바로 들어온 경우) 첫 화면으로 감 */
export const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

const never = () => () => {};
/** 미리 만든 웹 화면에는 주소 뒤의 답(?item=…)이 없음. 브라우저에서 주소를 읽을 수 있게 된 뒤에 true */
export const useReady = () => useSyncExternalStore(never, () => true, () => false);

export function Screen({ name, children, right, root, problem, onBack = goBack }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <LinearGradient colors={[theme.colors.wallLight, theme.colors.wall]} style={styles.fill}>
      <Head><title>{name === '고치다' ? name : `${name} - 고치다`}</title></Head>
      <ScrollView
        style={styles.fill}
        contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: insets.bottom + 72 }}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.column}>
          <View style={styles.bar}>
            {root ? <Text style={styles.brand}>고치다</Text> : (
              <Tap onPress={onBack} aria-label="뒤로" style={styles.back}><Icon name="back" /></Tap>
            )}
            {right}
          </View>
          {children}
        </View>
      </ScrollView>
      {!!problem && (
        <View role="alert" style={[styles.problem, { paddingBottom: insets.bottom + 14 }]}>
          <Text style={styles.problemText}>{problem}</Text>
        </View>
      )}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  column: { width: '100%', maxWidth: theme.maxWidth, alignSelf: 'center', paddingHorizontal: theme.pad },
  bar: { height: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 },
  brand: { ...theme.type.head, color: theme.colors.ink },
  problem: { backgroundColor: theme.colors.dangerPaper, paddingTop: 14, paddingHorizontal: theme.pad },
  problemText: { ...theme.type.body, color: theme.colors.danger, width: '100%', maxWidth: theme.maxWidth - theme.pad * 2, alignSelf: 'center' },
  back: { width: 48, height: 48, marginLeft: -14, alignItems: 'center', justifyContent: 'center' },
});
