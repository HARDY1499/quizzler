import React from 'react';
import { Pressable, Text, StyleSheet, ViewStyle } from 'react-native';
import { COLORS, FONT } from '../lib/theme';

interface Props {
  title: string;
  onPress: () => void;
  color?: string;
  disabled?: boolean;
  small?: boolean;
  style?: ViewStyle;
}

export default function PixelButton({ title, onPress, color = COLORS.border, disabled, small, style }: Props) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.btn,
        small && styles.small,
        { backgroundColor: color, opacity: disabled ? 0.4 : 1 },
        pressed && { transform: [{ translateY: 3 }], shadowOpacity: 0 },
        !pressed && { shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 1, shadowRadius: 0, elevation: 4 },
        style,
      ]}
    >
      <Text style={[styles.label, small && { fontSize: 9 }]}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderWidth: 3,
    borderColor: '#000',
    alignItems: 'center',
  },
  small: { paddingVertical: 8, paddingHorizontal: 12 },
  label: { fontFamily: FONT, fontSize: 12, color: '#fff', textAlign: 'center' },
});
