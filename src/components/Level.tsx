import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { theme } from '../theme';

const WIDTH = 96;
const BUBBLE = 14;
const CENTER = (WIDTH - BUBBLE) / 2;

/** 수평계 모양 진행 표시. 답할수록 기포가 가운데 눈금으로 가고, 다 답하면 눈금 안에 멈춤 */
export function Level({ step, total }: { step: number; total: number }) {
  const at = (n: number) => (CENTER * n) / total;
  const x = useSharedValue(at(Math.max(0, step - 1)));
  useEffect(() => {
    x.value = withTiming((CENTER * step) / total, { duration: 520 });
  }, [step, total, x]);
  const bubble = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  return (
    <View style={styles.tube} role="progressbar" aria-label={`질문 ${total}개 중 ${step}개 답함`} aria-valuemin={0} aria-valuemax={total} aria-valuenow={step}>
      <View style={[styles.mark, { left: CENTER - 4 }]} />
      <View style={[styles.mark, { left: CENTER + BUBBLE + 1 }]} />
      <Animated.View style={[styles.bubble, bubble]} />
    </View>
  );
}

const styles = StyleSheet.create({
  tube: { width: WIDTH, height: 20, justifyContent: 'center', borderTopWidth: 1, borderBottomWidth: 1, borderColor: theme.colors.line },
  mark: { position: 'absolute', top: 0, bottom: 0, width: 1, backgroundColor: theme.colors.sub },
  bubble: { width: BUBBLE, height: 10, borderRadius: 5, backgroundColor: theme.colors.accent },
});
