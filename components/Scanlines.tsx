import React from 'react';
import { View, Image, StyleSheet } from 'react-native';

/** CRT scanline overlay for the 80s arcade feel. Render last inside a screen. */
export default function Scanlines() {
  return (
    <View style={StyleSheet.absoluteFillObject} pointerEvents="none">
      <Image
        source={require('../assets/images/scanlines.png')}
        style={{ width: '100%', height: '100%', opacity: 0.5 }}
        resizeMode="repeat"
        fadeDuration={0}
      />
    </View>
  );
}
