import { StyleSheet, useWindowDimensions } from 'react-native';

export const contentLayout = {
  compactWidth: 640,
  expandedWidth: 1040,
  expandedAt: 700,
  compactGutter: 16,
  expandedGutter: 24,
  sectionGap: 20,
  touchTarget: 48,
  photoRadius: 12,
  controlRadius: 14,
  panelRadius: 18,
} as const;

export function useContentLayout() {
  const { width, fontScale } = useWindowDimensions();
  return { expanded: width >= contentLayout.expandedAt && fontScale <= 1.35 };
}

export const contentFrame = StyleSheet.create({
  base: {
    width: '100%', alignSelf: 'center', maxWidth: contentLayout.compactWidth,
    paddingHorizontal: contentLayout.compactGutter,
  },
  expanded: {
    maxWidth: contentLayout.expandedWidth,
    paddingHorizontal: contentLayout.expandedGutter,
  },
  form: {
    width: '100%', alignSelf: 'center', maxWidth: contentLayout.compactWidth,
  },
});
