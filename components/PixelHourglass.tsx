import React from 'react';
import { Image } from 'react-native';

const FRAMES = [
  require('../assets/images/hourglass_0.png'),
  require('../assets/images/hourglass_1.png'),
  require('../assets/images/hourglass_2.png'),
  require('../assets/images/hourglass_3.png'),
  require('../assets/images/hourglass_4.png'),
  require('../assets/images/hourglass_5.png'),
  require('../assets/images/hourglass_6.png'),
  require('../assets/images/hourglass_7.png'),
];

/** Pixel sand timer. fracDone 0 = full top chamber, 1 = all sand at the bottom. */
export default function PixelHourglass({ fracDone, size = 42 }: { fracDone: number; size?: number }) {
  const idx = Math.min(7, Math.max(0, Math.round(fracDone * 7)));
  return <Image source={FRAMES[idx]} style={{ width: size, height: size * (18 / 14) }} resizeMode="contain" />;
}
