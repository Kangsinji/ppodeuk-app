import { useId } from 'react';
import { StyleProp, ViewStyle } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, Path, RadialGradient, Stop } from 'react-native-svg';
import { blob, BlobColor, moods } from '@/theme';

export type Eyes = 'dot' | 'line' | 'small' | 'none';

// 뽀득 캐릭터: 말랑한 방울 + 선택적으로 양머리 수건
export function Blob({ size = 80, color = 'mint', eyes = 'dot', towel = false, style, rotate = 0, ring = false }: {
  size?: number; color?: BlobColor; eyes?: Eyes; towel?: boolean; style?: StyleProp<ViewStyle>; rotate?: number; ring?: boolean;
}) {
  const uid = useId().replace(/:/g, '');
  const [light, dark] = blob[color];
  const ink = '#1A1A1A';
  return (
    <Svg width={size} height={size * 0.92} viewBox={towel ? '-14 -14 128 120' : '0 0 100 92'} style={[{ transform: [{ rotate: `${rotate}deg` }] }, style]}>
      <Defs>
        <RadialGradient id={`b${uid}`} cx="45%" cy="40%" r="62%">
          <Stop offset="0" stopColor={light} />
          <Stop offset="0.85" stopColor={dark} />
        </RadialGradient>
        <RadialGradient id={`t${uid}`} cx="40%" cy="35%" r="70%">
          <Stop offset="0" stopColor="#FFFFFF" />
          <Stop offset="0.9" stopColor="#EDE8DD" />
        </RadialGradient>
      </Defs>
      {ring ? <Path d="M50 1C80 1 99 21 99 47C99 75 77 91 50 91C23 91 1 75 1 47C1 21 20 1 50 1Z" fill="none" stroke={ink} strokeWidth={4} /> : null}
      <Path d="M50 4C78 4 96 22 96 47C96 73 75 88 50 88C25 88 4 73 4 47C4 22 22 4 50 4Z" fill={`url(#b${uid})`} />
      <Ellipse cx="32" cy="25" rx="9" ry="6" fill="#FFFFFF" opacity={0.75} />
      {towel ? (
        <G>
          <Circle cx="8" cy="10" r="19" fill={`url(#t${uid})`} />
          <Circle cx="92" cy="10" r="19" fill={`url(#t${uid})`} />
          <Path d="M22 2C22 -10 78 -10 78 2L78 10L22 10Z" fill={`url(#t${uid})`} />
        </G>
      ) : null}
      {eyes === 'dot' ? (
        <G>
          <Ellipse cx="38" cy="50" rx="5.5" ry="8.5" fill={ink} />
          <Ellipse cx="62" cy="50" rx="5.5" ry="8.5" fill={ink} />
        </G>
      ) : null}
      {eyes === 'small' ? (
        <G>
          <Ellipse cx="38" cy="50" rx="4.5" ry="7" fill={ink} />
          <Ellipse cx="62" cy="50" rx="4.5" ry="7" fill={ink} />
        </G>
      ) : null}
      {eyes === 'line' ? (
        <Path d="M31 50H45M55 50H69" stroke={ink} strokeWidth={5} strokeLinecap="round" />
      ) : null}
    </Svg>
  );
}

// 기분 표정. 새 표정 디자인이 확정되면 이 컴포넌트만 바꾸면 앱 전체에 반영돼요.
export function MoodFace({ mood, size = 46, selected = false }: { mood: number; size?: number; selected?: boolean }) {
  return <Blob size={size} color={moods[mood].color} eyes={mood >= 3 ? 'line' : 'dot'} ring={selected} />;
}
