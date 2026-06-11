import React, { useEffect, useMemo, useState } from 'react';
import { Image } from 'react-native';

/** Two-frame pixel animations of Quizzler Singh (full body, 32x39 grid). */
const ANIMS = {
  idle: [require('../assets/images/anim_idle_0.png'), require('../assets/images/anim_idle_1.png')],
  flex: [require('../assets/images/anim_flex_0.png'), require('../assets/images/anim_flex_1.png')],
  twirl: [require('../assets/images/anim_twirl_0.png'), require('../assets/images/anim_twirl_1.png')],
  bhangra: [require('../assets/images/anim_bhangra_0.png'), require('../assets/images/anim_bhangra_1.png')],
  jump: [require('../assets/images/anim_jump_0.png'), require('../assets/images/anim_jump_1.png')],
} as const;

export type AnimName = keyof typeof ANIMS;

export function randomAnim(): AnimName {
  const names = Object.keys(ANIMS) as AnimName[];
  return names[Math.floor(Math.random() * names.length)];
}

interface Props {
  name: AnimName;
  size?: number; // width
  fps?: number;
}

export default function SpriteAnim({ name, size = 128, fps = 2.5 }: Props) {
  const [frame, setFrame] = useState(0);
  const frames = ANIMS[name];

  useEffect(() => {
    setFrame(0);
    const t = setInterval(() => setFrame((f) => (f + 1) % frames.length), 1000 / fps);
    return () => clearInterval(t);
  }, [name, fps]);

  const height = useMemo(() => size * (39 / 32), [size]);

  return <Image source={frames[frame]} style={{ width: size, height }} resizeMode="contain" />;
}
