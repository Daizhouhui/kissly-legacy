import { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { tr } from '@/src/core/i18n';
import { formatTime } from '@/src/ui/playerHelpers';
import { useAppTheme } from '@/src/ui/theme';

type AbRangeSliderProps = {
  duration: number;
  a: number;
  b: number;
  onChange: (a: number, b: number) => void;
};

/**
 * F-10：可拖动双端点的 A-B 区间选择条。直接拖动圆点或点击轨道即可调整范围。
 */
export function AbRangeSlider({ duration, a, b, onChange }: AbRangeSliderProps) {
  const theme = useAppTheme();
  const [width, setWidth] = useState(0);
  const widthRef = useRef(0);
  const aRef = useRef(a);
  const bRef = useRef(b);
  const activeRef = useRef<'a' | 'b' | null>(null);
  aRef.current = a;
  bRef.current = b;

  if (!Number.isFinite(duration) || duration < 0.2) return null;

  const minGap = Math.min(0.2, duration);
  const safeA = Math.max(0, Math.min(a, duration));
  const safeB = Math.max(safeA, Math.min(b, duration));
  const ratioA = duration > 0 ? safeA / duration : 0;
  const ratioB = duration > 0 ? safeB / duration : 0;

  const updateFromX = (x: number) => {
    const currentWidth = widthRef.current;
    const active = activeRef.current;
    if (!active || currentWidth <= 0) return;
    const time = Math.max(0, Math.min(1, x / currentWidth)) * duration;
    const currentA = aRef.current;
    const currentB = bRef.current;
    let nextA = currentA;
    let nextB = currentB;
    if (active === 'a') {
      nextA = Math.max(0, Math.min(time, currentB - minGap));
    } else {
      nextB = Math.min(duration, Math.max(time, currentA + minGap));
    }
    if (Math.abs(nextA - currentA) < 0.001 && Math.abs(nextB - currentB) < 0.001) {
      return;
    }
    onChange(nextA, nextB);
  };

  const handleGrant = (event: any) => {
    const x = Number(event?.nativeEvent?.locationX ?? 0);
    const currentWidth = widthRef.current || width;
    const currentA = aRef.current;
    const currentB = bRef.current;
    if (currentWidth > 0) {
      const ta = (currentA / duration) * currentWidth;
      const tb = (currentB / duration) * currentWidth;
      activeRef.current = Math.abs(x - ta) <= Math.abs(x - tb) ? 'a' : 'b';
    } else {
      activeRef.current = 'a';
    }
    updateFromX(x);
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.labelRow}>
        <Text style={[styles.label, { color: theme.colors.textSecondary }]}>
          {tr("A 点")} {formatTime(safeA)}
        </Text>
        <Text style={[styles.label, { color: theme.colors.textSecondary }]}>
          {tr("B 点")} {formatTime(safeB)}
        </Text>
      </View>
      <View
        style={styles.track}
        onLayout={(event) => {
          const next = event.nativeEvent.layout.width;
          widthRef.current = next;
          setWidth(next);
        }}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderGrant={handleGrant}
        onResponderMove={(event) => {
          updateFromX(Number(event?.nativeEvent?.locationX ?? 0));
        }}
        onResponderRelease={() => {
          activeRef.current = null;
        }}
        onResponderTerminate={() => {
          activeRef.current = null;
        }}
        onResponderTerminationRequest={() => false}
      >
        <View
          pointerEvents="none"
          style={[
            styles.rail,
            { backgroundColor: theme.colors.borderStrong },
          ]}
        />
        <View
          pointerEvents="none"
          style={[
            styles.range,
            {
              left: ratioA * width,
              width: Math.max(2, (ratioB - ratioA) * width),
              backgroundColor: theme.colors.primary,
            },
          ]}
        />
        <View
          pointerEvents="none"
          style={[
            styles.handle,
            {
              left: ratioA * width - 9,
              borderColor: theme.colors.primary,
              backgroundColor: theme.colors.card,
            },
          ]}
        >
          <Text style={[styles.handleText, { color: theme.colors.primary }]}>A</Text>
        </View>
        <View
          pointerEvents="none"
          style={[
            styles.handle,
            {
              left: ratioB * width - 9,
              borderColor: theme.colors.primary,
              backgroundColor: theme.colors.card,
            },
          ]}
        >
          <Text style={[styles.handleText, { color: theme.colors.primary }]}>B</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginTop: 12,
    marginBottom: 4,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
    paddingHorizontal: 2,
  },
  label: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  track: {
    height: 36,
    justifyContent: 'center',
    marginHorizontal: 4,
  },
  rail: {
    height: 4,
    borderRadius: 2,
  },
  range: {
    position: 'absolute',
    top: 16,
    height: 4,
    borderRadius: 2,
  },
  handle: {
    position: 'absolute',
    top: 8,
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  handleText: {
    fontSize: 9,
    fontWeight: '800',
    lineHeight: 11,
  },
});