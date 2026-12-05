import Svg, { Circle, Path, Rect } from 'react-native-svg';

import type { AchievementGroup } from '../../domain/stats/achievements';

/** Small badge symbol per achievement group. */
export function Glyph({ group, color, size = 22 }: { group: AchievementGroup; color: string; size?: number }) {
  const c = { stroke: color, strokeWidth: 1.8, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {group === 'trips' && (
        <>
          <Path d="M6 20 C6 14 18 14 18 8" {...c} />
          <Circle cx={6} cy={20} r={2} {...c} />
          <Circle cx={18} cy={6} r={2} {...c} />
        </>
      )}
      {group === 'distance' && (
        <>
          <Path d="M4 16 A8 8 0 1 1 20 16" {...c} />
          <Path d="M12 15 L16 9" {...c} />
        </>
      )}
      {group === 'time' && (
        <>
          <Circle cx={12} cy={12} r={8.5} {...c} />
          <Path d="M12 7.5 V12 L15 14" {...c} />
        </>
      )}
      {group === 'streak' && (
        <>
          <Rect x={4} y={5} width={16} height={15} rx={2.5} {...c} />
          <Path d="M4 10 H20 M9 3 V7 M15 3 V7 M9 14.5 L11 16.5 L15 12.5" {...c} />
        </>
      )}
      {group === 'special' && <Path d="M12 3.5 L14.6 9 L20.5 9.6 L16 13.6 L17.3 19.5 L12 16.5 L6.7 19.5 L8 13.6 L3.5 9.6 L9.4 9 Z" {...c} />}
    </Svg>
  );
}
