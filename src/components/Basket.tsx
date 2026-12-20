import { View } from 'react-native';
import Svg, { Defs, Path, Pattern, Rect } from 'react-native-svg';

// 분홍 목욕바구니 + 꽂힌 목욕템 일러스트
export function Basket({ width = 220 }: { width?: number }) {
  const s = width / 220;
  return (
    <View style={{ width, height: 150 * s }}>
      <Svg width={width} height={150 * s} viewBox="0 0 220 150">
        <Defs>
          <Pattern id="mesh" width="16" height="16" patternUnits="userSpaceOnUse">
            <Path d="M0 0H16M0 0V16" stroke="#FFFFFF" strokeOpacity={0.35} strokeWidth={3} />
          </Pattern>
          <Pattern id="towel" width="8" height="8" patternUnits="userSpaceOnUse">
            <Rect width="8" height="4" fill="#7EE2C4" /><Rect y="4" width="8" height="4" fill="#5CCBA9" />
          </Pattern>
        </Defs>
        <Rect x="30" y="14" width="30" height="76" rx="10" fill="#6FB4EC" transform="rotate(-8 45 52)" />
        <Rect x="68" y="2" width="26" height="90" rx="12" fill="#F2EEE6" />
        <Rect x="102" y="26" width="52" height="64" rx="14" fill="url(#towel)" transform="rotate(10 128 58)" />
        <Rect x="162" y="30" width="28" height="60" rx="12" fill="#F4C430" />
        <Path d="M10 60H210V112Q210 146 176 146H44Q10 146 10 112Z" fill="#F48BC0" />
        <Path d="M10 60H210V112Q210 146 176 146H44Q10 146 10 112Z" fill="url(#mesh)" />
        <Rect x="10" y="60" width="200" height="14" rx="6" fill="#EE6FAF" />
      </Svg>
    </View>
  );
}
