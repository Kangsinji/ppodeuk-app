import { useId, type ReactNode } from 'react';
import {
    StyleSheet,
    View,
    type StyleProp,
    type ViewStyle,
} from 'react-native';

import Svg, {
    Defs,
    Path,
    Pattern,
    Rect,
} from 'react-native-svg';

interface TilePatternProps {
  color?: string;
  tileSize?: number;
  lineWidth?: number;
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
}

export default function TilePattern({
  color = '#BFE9DD',
  tileSize = 22,
  lineWidth = 2,
  children,
  style,
}: TilePatternProps) {
  const patternId =
    'tile' + useId().replace(/[^a-zA-Z0-9]/g, '');

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: color },
        style,
      ]}
    >
      <View
        pointerEvents="none"
        style={StyleSheet.absoluteFill}
      >
        <Svg width="100%" height="100%">
          <Defs>
            <Pattern
              id={patternId}
              width={tileSize}
              height={tileSize}
              patternUnits="userSpaceOnUse"
            >
              <Path
                d={`M0 0 H${tileSize} M0 0 V${tileSize}`}
                stroke="#FFFFFF"
                strokeOpacity={0.55}
                strokeWidth={lineWidth}
              />
            </Pattern>
          </Defs>

          <Rect
            width="100%"
            height="100%"
            fill={`url(#${patternId})`}
          />
        </Svg>
      </View>

      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    overflow: 'hidden',
  },
});