import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Svg, { Path } from 'react-native-svg';

import { AppText } from '../../../../design-system/components';
import { formatNumber } from '../../../../localization/formatting';
import type { WishlistStatistics } from '../../model/wishlist';

const MAX_STARS = 10;
const STAR =
  'M12 2.6l2.8 5.9 6.4.8-4.7 4.5 1.2 6.4L12 17.1l-5.7 3.1 1.2-6.4L2.8 9.3l6.4-.8z';

/** One star per dream, lit once the dream is lived. Sits on the night sky. */
export function JourneyProgress({ stats }: { stats: WishlistStatistics }) {
  const { t } = useTranslation();
  const count = Math.min(stats.total, MAX_STARS);
  const lit =
    stats.total <= MAX_STARS
      ? stats.completed
      : Math.floor((stats.completed / stats.total) * MAX_STARS);
  const label = t('wishlist.journeyCount', {
    done: formatNumber(stats.completed),
    total: formatNumber(stats.total),
  });

  return (
    <View
      accessible
      accessibilityLabel={label}
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 8,
      }}
    >
      <View style={{ flexDirection: 'row', gap: 3 }}>
        {Array.from({ length: count }, (_, index) => (
          <Svg key={index} width={17} height={17} viewBox="0 0 24 24">
            <Path
              d={STAR}
              fill={index < lit ? '#FFD66B' : 'rgba(255,255,255,0.12)'}
              stroke={index < lit ? '#FFD66B' : 'rgba(255,255,255,0.7)'}
              strokeWidth={1.6}
              strokeLinejoin="round"
            />
          </Svg>
        ))}
      </View>
      <AppText variant="caption" color="rgba(255,255,255,0.88)">
        {label}
      </AppText>
    </View>
  );
}
