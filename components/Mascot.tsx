import React, { useEffect, useRef } from 'react';
import { Animated, Image } from 'react-native';

export type Expression = 'neutral' | 'happy' | 'thinking' | 'sad' | 'celebrate';

const SPRITES: Record<Expression, any> = {
  neutral: require('../assets/images/mascot_neutral.png'),
  happy: require('../assets/images/mascot_happy.png'),
  thinking: require('../assets/images/mascot_thinking.png'),
  sad: require('../assets/images/mascot_sad.png'),
  celebrate: require('../assets/images/mascot_celebrate.png'),
};

interface Props {
  expression?: Expression;
  size?: number;
  bounce?: boolean;
}

/** Quizzler Singh — the resident sardar quizmaster. */
export default function Mascot({ expression = 'neutral', size = 120, bounce = true }: Props) {
  const y = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!bounce) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(y, { toValue: -6, duration: 400, useNativeDriver: true }),
        Animated.timing(y, { toValue: 0, duration: 400, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [bounce, y]);

  return (
    <Animated.View style={{ transform: [{ translateY: y }] }}>
      <Image
        source={SPRITES[expression]}
        style={{ width: size, height: size * (45 / 40) }}
        resizeMode="contain"
        fadeDuration={0}
      />
    </Animated.View>
  );
}
