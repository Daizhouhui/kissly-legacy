import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';

type PlayerGestureLayerProps = {
  width: number;
  height: number;
  tappable: boolean;
  gestureEnabled: boolean;
  playing: boolean;
  onTap: (event: any, width: number, height: number) => void;
  onSeek: (side: 'left' | 'right') => void;
  onRateHoldStart: () => void;
  onRateHoldEnd: () => void;
  style?: any;
};

/**
 * 播放器手势层：单击切换控制栏，双击左右侧 ±10s，长按 2× 倍速。
 * 竖屏挂在 VideoStage 内，横屏挂在全屏覆盖层内，保证双方向行为一致。
 */
export function PlayerGestureLayer({
  width,
  height,
  tappable,
  gestureEnabled,
  playing,
  onTap,
  onSeek,
  onRateHoldStart,
  onRateHoldEnd,
  style,
}: PlayerGestureLayerProps) {
  const longTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longActiveRef = useRef(false);
  const startRef = useRef({ x: 0, y: 0 });
  const lastTapRef = useRef<{ at: number; side: 'left' | 'right' | 'center' }>({
    at: 0,
    side: 'center',
  });
  const holdEndRef = useRef(onRateHoldEnd);
  holdEndRef.current = onRateHoldEnd;

  const clearLong = () => {
    if (longTimerRef.current) {
      clearTimeout(longTimerRef.current);
      longTimerRef.current = null;
    }
  };
  const clearTap = () => {
    if (tapTimerRef.current) {
      clearTimeout(tapTimerRef.current);
      tapTimerRef.current = null;
    }
  };
  useEffect(() => {
    return () => {
      if (longTimerRef.current) clearTimeout(longTimerRef.current);
      if (tapTimerRef.current) clearTimeout(tapTimerRef.current);
      if (longActiveRef.current) {
        longActiveRef.current = false;
        holdEndRef.current();
      }
    };
  }, []);

  if (!tappable) return null;

  const handleGrant = (event: any) => {
    const { locationX, locationY } = event.nativeEvent;
    startRef.current = {
      x: Number(locationX ?? 0),
      y: Number(locationY ?? 0),
    };
    longActiveRef.current = false;
    if (!gestureEnabled || !playing) return;
    clearLong();
    longTimerRef.current = setTimeout(() => {
      longTimerRef.current = null;
      if (longActiveRef.current) return;
      longActiveRef.current = true;
      onRateHoldStart();
    }, 460);
  };

  const handleMove = (event: any) => {
    const { locationX, locationY } = event.nativeEvent;
    const dx = Math.abs(Number(locationX ?? 0) - startRef.current.x);
    const dy = Math.abs(Number(locationY ?? 0) - startRef.current.y);
    if (dx > 12 || dy > 12) clearLong();
  };

  const handleEnd = (event: any) => {
    clearLong();
    if (longActiveRef.current) {
      longActiveRef.current = false;
      onRateHoldEnd();
      return;
    }
    const start = startRef.current;
    const endX = Number(event?.nativeEvent?.locationX ?? start.x);
    const side: 'left' | 'right' | 'center' =
      endX < width / 3 ? 'left' : endX > (width * 2) / 3 ? 'right' : 'center';
    const now = Date.now();
    const last = lastTapRef.current;
    if (
      gestureEnabled &&
      side !== 'center' &&
      now - last.at < 320 &&
      last.side === side
    ) {
      lastTapRef.current = { at: 0, side: 'center' };
      onSeek(side);
      return;
    }
    lastTapRef.current = { at: now, side };
    const tapEvent = {
      nativeEvent: { locationX: start.x, locationY: start.y },
    };
    if (!gestureEnabled || side === 'center') {
      onTap(tapEvent, width, height);
      return;
    }
    clearTap();
    tapTimerRef.current = setTimeout(() => {
      tapTimerRef.current = null;
      onTap(tapEvent, width, height);
    }, 260);
  };

  const handleCancel = () => {
    clearLong();
    clearTap();
    if (longActiveRef.current) {
      longActiveRef.current = false;
      onRateHoldEnd();
    }
  };

  return (
    <View
      style={[StyleSheet.absoluteFill, style]}
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderGrant={handleGrant}
      onResponderMove={handleMove}
      onResponderRelease={handleEnd}
      onResponderTerminate={handleCancel}
      onResponderTerminationRequest={() => false}
    />
  );
}