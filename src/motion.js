import React, { useEffect, useRef } from 'react';
import { Animated, AccessibilityInfo, Easing } from 'react-native';

let reduce = false;
AccessibilityInfo.isReduceMotionEnabled().then(v => { reduce = v; });
const useValue = v => useRef(new Animated.Value(v)).current;
const spring = (a, toValue, extra) => Animated.spring(a, { toValue, friction:6, tension:80, useNativeDriver:true, ...extra });

export function useEnter(delay = 0) {
  const a = useValue(reduce ? 1 : 0);
  useEffect(() => { spring(a, 1, { delay, friction:8 }).start(); }, []);
  return { opacity: a, transform: [{ translateY: a.interpolate({ inputRange:[0, 1], outputRange:[28, 0] }) }] };
}
export const Enter = ({ delay, style, children }) => <Animated.View style={[style, useEnter(delay)]}>{children}</Animated.View>;
export function Pop({ children }) {
  const a = useValue(reduce ? 1 : 0);
  useEffect(() => { spring(a, 1, { friction:4 }).start(); }, []);
  return <Animated.View style={{ transform:[{ scale:a }, { rotate: a.interpolate({ inputRange:[0, 1], outputRange:['-90deg', '0deg'] }) }] }}>{children}</Animated.View>;
}
export function Float({ children }) {
  const a = useValue(0);
  useEffect(() => {
    if (reduce) return;
    const step = toValue => Animated.timing(a, { toValue, duration:1600, easing:Easing.inOut(Easing.sin), useNativeDriver:true });
    const loop = Animated.loop(Animated.sequence([step(-8), step(0)]));
    loop.start();
    return () => loop.stop();
  }, []);
  return <Animated.View style={{ transform:[{ translateY:a }] }}>{children}</Animated.View>;
}
export function Dot({ active, color, idle }) {
  const a = useValue(active ? 24 : 8);
  useEffect(() => { spring(a, active ? 24 : 8, { useNativeDriver:false }).start(); }, [active]);
  return <Animated.View style={{ width:a, height:8, borderRadius:4, backgroundColor: active ? color : idle }} />;
}
