import { useId } from 'react';
import Svg, {
    Circle,
    Defs,
    Ellipse,
    G,
    Path,
    RadialGradient,
    Rect,
    Stop,
} from 'react-native-svg';

type CharacterColor =
  | 'mint'
  | 'pink'
  | 'yellow'
  | 'blue'
  | 'peach'
  | 'lavender'
  | 'gray';

interface BathCharacterProps {
  color?: CharacterColor;
  size?: number;
  towel?: boolean;
  happy?: boolean;
}

const palette: Record<
  CharacterColor,
  [string, string]
> = {
  mint: ['#A6EEDA', '#4FC2A5'],
  pink: ['#FFB3DA', '#EE5FAE'],
  yellow: ['#FFE58A', '#F4C430'],
  blue: ['#A9D8FF', '#4E9BE6'],
  peach: ['#FFC9A8', '#E0804F'],
  lavender: ['#D9C8F5', '#8B6FC9'],
  gray: ['#E3E0DA', '#B9B4AA'],
};

export default function BathCharacter({
  color = 'mint',
  size = 112,
  towel = false,
  happy = false,
}: BathCharacterProps) {
  const [light, dark] = palette[color];

  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const bodyId = `body${id}`;
  const towelId = `towel${id}`;

  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 140 140"
    >
      <Defs>
        <RadialGradient
          id={bodyId}
          cx="30%"
          cy="26%"
          rx="80%"
          ry="80%"
        >
          <Stop
            offset="0%"
            stopColor="#FFFFFF"
            stopOpacity={0.95}
          />
          <Stop
            offset="30%"
            stopColor={light}
          />
          <Stop
            offset="100%"
            stopColor={dark}
          />
        </RadialGradient>

        <RadialGradient
          id={towelId}
          cx="30%"
          cy="30%"
          rx="80%"
          ry="80%"
        >
          <Stop
            offset="0%"
            stopColor="#FFFFFF"
          />
          <Stop
            offset="100%"
            stopColor="#EDE8DD"
          />
        </RadialGradient>
      </Defs>

      {/* 캐릭터 그림자 */}
      <Ellipse
        cx={70}
        cy={125}
        rx={45}
        ry={8}
        fill={dark}
        opacity={0.2}
      />

      {/* 캐릭터 몸체 */}
      <Path
        d="
          M 18 76
          C 18 10, 122 10, 122 76
          C 124 145, 16 145, 18 76
          Z
        "
        fill={`url(#${bodyId})`}
      />

      {/* 수건 */}
      {towel && (
        <G>
          <Circle
            cx={25}
            cy={33}
            r={20}
            fill={`url(#${towelId})`}
          />
          <Circle
            cx={115}
            cy={33}
            r={20}
            fill={`url(#${towelId})`}
          />
          <Rect
            x={39}
            y={10}
            width={62}
            height={28}
            rx={12}
            fill={`url(#${towelId})`}
          />
        </G>
      )}

      {/* 캐릭터 눈 */}
      <Rect
        x={48}
        y={happy ? 79 : 70}
        width={11}
        height={happy ? 4 : 17}
        rx={5.5}
        fill="#1A1A1A"
      />

      <Rect
        x={78}
        y={happy ? 79 : 70}
        width={11}
        height={happy ? 4 : 17}
        rx={5.5}
        fill="#1A1A1A"
      />
    </Svg>
  );
}