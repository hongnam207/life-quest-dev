import { Image, StyleSheet, type ImageSourcePropType, type ImageStyle, type StyleProp } from 'react-native';

import type { QuestCategory } from '@/domain/types';
import { colors, radius } from '@/theme';

const artwork = {
  study: require('../../../assets/quest-results/study.jpg') as ImageSourcePropType,
  trail: require('../../../assets/quest-results/trail.jpg') as ImageSourcePropType,
  workshop: require('../../../assets/quest-results/workshop.jpg') as ImageSourcePropType,
  landing: require('../../../assets/quest-results/landing.jpg') as ImageSourcePropType,
};

const scenes: Record<QuestCategory, keyof typeof artwork> = {
  health: 'trail',
  fitness: 'trail',
  learning: 'study',
  work: 'workshop',
  mindfulness: 'study',
  social: 'workshop',
  creative: 'workshop',
  exploration: 'trail',
  home: 'workshop',
};

export function questArtwork(category?: QuestCategory, quiet = false): ImageSourcePropType {
  return artwork[quiet ? 'landing' : category ? scenes[category] : 'workshop'];
}

interface QuestIllustrationProps {
  category?: QuestCategory;
  quiet?: boolean;
  variant?: 'banner' | 'thumbnail';
  style?: StyleProp<ImageStyle>;
}

export function QuestIllustration({ category, quiet, variant = 'banner', style }: QuestIllustrationProps) {
  return (
    <Image
      accessible={false}
      importantForAccessibility="no"
      source={questArtwork(category, quiet)}
      resizeMode="cover"
      style={[styles.base, styles[variant], style]}
    />
  );
}

const styles = StyleSheet.create({
  base: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.line,
  },
  banner: { width: '100%', height: 92 },
  thumbnail: { width: 64, height: 46 },
});
