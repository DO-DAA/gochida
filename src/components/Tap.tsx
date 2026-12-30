import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import type { PressableProps, StyleProp, ViewStyle } from 'react-native';
import { theme } from '../theme';

type TapProps = Omit<PressableProps, 'style' | 'children'> & { style?: StyleProp<ViewStyle>; children: React.ReactNode };

/** 누를 수 있는 모든 것의 바탕. 누르거나 마우스를 올리면 옅어짐 */
export function Tap({ style, children, ...props }: TapProps) {
  return (
    <Pressable
      role="button"
      {...props}
      style={(state) => [style, (state.pressed || (state as { hovered?: boolean }).hovered) && styles.over, props.disabled && styles.off]}
    >
      {children}
    </Pressable>
  );
}

/** 화면마다 하나만 쓰는 주된 동작 */
export function Button({ title, ...props }: Omit<TapProps, 'children' | 'style'> & { title: string }) {
  return <Tap {...props} style={styles.button}><Text style={styles.buttonText}>{title}</Text></Tap>;
}

/** 나머지 동작. 글자와 밑줄만 */
export function TextButton({ title, danger, ...props }: Omit<TapProps, 'children' | 'style'> & { title: string; danger?: boolean }) {
  return (
    <Tap {...props} style={styles.text}>
      <Text style={[styles.textLabel, danger && { color: theme.colors.danger, borderBottomColor: theme.colors.danger }]}>{title}</Text>
    </Tap>
  );
}

const styles = StyleSheet.create({
  over: { opacity: 0.68 },
  off: { opacity: 0.4 },
  button: { minHeight: 54, paddingHorizontal: 24, borderRadius: theme.radius, backgroundColor: theme.colors.accent, alignItems: 'center', justifyContent: 'center' },
  buttonText: { ...theme.type.strong, color: '#FFFFFF' },
  text: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  textLabel: { ...theme.type.strong, color: theme.colors.ink, borderBottomWidth: 1, borderBottomColor: theme.colors.ink },
});
