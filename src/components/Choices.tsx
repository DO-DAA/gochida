import React from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { theme } from '../theme';
import { Tap } from './Tap';

interface Props<T> {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}

const NEXT: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

/** 하나만 고르는 보기. 웹에서는 방향키로 옮기며 고르고, Tab은 고른 것 하나에만 멈춤 */
export function Choices<T extends string | number | boolean | null>({ label, options, value, onChange }: Props<T>) {
  const keys = Platform.OS === 'web' && {
    onKeyDown: (e: React.KeyboardEvent<HTMLElement>) => {
      const radios = Array.from(e.currentTarget.querySelectorAll<HTMLElement>('[role=radio]'));
      const now = radios.indexOf(e.target as HTMLElement);
      if (now < 0 || (!NEXT[e.key] && e.key !== ' ')) return;
      e.preventDefault();
      const to = (now + (NEXT[e.key] ?? 0) + radios.length) % radios.length;
      radios[to].focus();
      onChange(options[to].value);
    },
  };
  return (
    <View role="radiogroup" aria-label={label} style={styles.options} {...keys}>
      {options.map((o) => (
        <Tap key={o.label} role="radio" aria-checked={o.value === value} {...(Platform.OS === 'web' && { tabIndex: o.value === value ? 0 : -1 })} style={styles.choice} onPress={() => onChange(o.value)}>
          <Text style={[styles.text, o.value === value && styles.on]}>{o.label}</Text>
        </Tap>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  options: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 22 },
  choice: { minHeight: 44, minWidth: 32, justifyContent: 'center' },
  text: { ...theme.type.body, color: theme.colors.sub, borderBottomWidth: 2, borderBottomColor: 'transparent' },
  on: { color: theme.colors.accent, fontWeight: '700', borderBottomColor: theme.colors.accent },
});
