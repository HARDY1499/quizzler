import React, { useEffect, useMemo, useState } from 'react';
import { Image } from 'react-native';

/** Frame-cycled pixel animations of SupaSingh (derived from guide assets/).
 *  Full-body frames are 40x101; yogi (with aura) is 52x61. */
const ANIMS = {
  idle: {
    frames: [require('../assets/images/anim_idle_0.png'), require('../assets/images/anim_idle_1.png')],
    aspect: 101 / 40,
  },
  wave: {
    frames: [require('../assets/images/anim_wave_0.png'), require('../assets/images/anim_wave_1.png')],
    aspect: 101 / 40,
  },
  run: {
    frames: [
      require('../assets/images/anim_run_0.png'),
      require('../assets/images/anim_run_1.png'),
      require('../assets/images/anim_run_2.png'),
    ],
    aspect: 101 / 40,
  },
  flex: {
    frames: [require('../assets/images/anim_flex_0.png'), require('../assets/images/anim_flex_1.png')],
    aspect: 101 / 40,
  },
  twirl: {
    frames: [require('../assets/images/anim_twirl_0.png'), require('../assets/images/anim_twirl_1.png'), require('../assets/images/anim_twirl_2.png')],
    aspect: 101 / 40,
  },
  bhangra: {
    frames: [require('../assets/images/anim_bhangra_0.png'), require('../assets/images/anim_bhangra_1.png')],
    aspect: 101 / 40,
  },
  jump: {
    frames: [require('../assets/images/anim_jump_0.png'), require('../assets/images/anim_jump_1.png')],
    aspect: 101 / 40,
  },
  yogi: {
    frames: [require('../assets/images/yogi_0.png'), require('../assets/images/yogi_1.png'), require('../assets/images/yogi_2.png')],
    aspect: 61 / 52,
  },
} as const;

export type AnimName = keyof typeof ANIMS;

const AMBIENT: AnimName[] = ['idle', 'flex', 'twirl', 'bhangra', 'jump'];

/** Random pick among the ambient (between-questions) animations. */
export function randomAnim(): AnimName {
  return AMBIENT[Math.floor(Math.random() * AMBIENT.length)];
}

interface Props {
  name: AnimName;
  size?: number; // width in px
  fps?: number;
}

export default function SpriteAnim({ name, size = 128, fps = 2.5 }: Props) {
  const [frame, setFrame] = useState(0);
  const { frames, aspect } = ANIMS[name];

  useEffect(() => {
    setFrame(0);
    const t = setInterval(() => setFrame((f) => (f + 1) % frames.length), 1000 / fps);
    return () => clearInterval(t);
  }, [name, fps, frames.length]);

  const height = useMemo(() => size * aspect, [size, aspect]);

  return <Image source={frames[frame]} style={{ width: size, height }} resizeMode="contain" fadeDuration={0} />;
}
