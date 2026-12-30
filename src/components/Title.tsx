import React, { useCallback, useRef } from 'react';
import { Platform, StyleSheet, Text } from 'react-native';
import type { StyleProp, TextStyle } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { theme } from '../theme';

/** 주소로 처음 연 화면은 브라우저가 정한 초점을 그대로 둠 */
let opened = false;

// Text 타입에는 tabIndex가 없지만 웹에서는 그대로 전달됨. -1=코드로만 초점을 받음
const FOCUSABLE = { tabIndex: -1 } as object;

/** 화면 제목. 웹에서 화면이 바뀌면 초점을 여기로 옮김. 키보드와 화면 낭독기가 새 질문부터 이어 감 */
export function Title({ children, style }: { children: React.ReactNode; style?: StyleProp<TextStyle> }) {
  const ref = useRef<Text>(null);
  useFocusEffect(useCallback(() => {
    if (Platform.OS !== 'web') return;
    if (opened) (ref.current as unknown as HTMLElement | null)?.focus({ preventScroll: true });
    opened = true;
  }, []));
  return <Text ref={ref} role="heading" aria-level={1} {...FOCUSABLE} style={[styles.title, style]}>{children}</Text>;
}

const styles = StyleSheet.create({ title: { ...theme.type.title, color: theme.colors.ink } });
