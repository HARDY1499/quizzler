import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { COLORS } from '../lib/theme';

export default function PixelPanel({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return <View style={[styles.panel, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  panel: {
    backgroundColor: COLORS.panel,
    borderWidth: 3,
    borderColor: COLORS.saffron,
    padding: 16,
  },
});
