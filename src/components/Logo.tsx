import Svg, { Ellipse } from 'react-native-svg';
import { colors } from '@/theme';
import { Row, T } from './ui';

export function Logo() {
  return (
    <Row gap={8}>
      <Svg width={26} height={16} viewBox="0 0 26 16"><Ellipse cx={13} cy={8} rx={11} ry={5.5} fill="none" stroke={colors.ink} strokeWidth={2.6} /></Svg>
      <T w="x" size={20}>뽀득</T>
    </Row>
  );
}

