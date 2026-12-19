import { useWindowDimensions } from 'react-native';

export const contentLayout = {
  compactWidth: 640,
  expandedWidth: 1040,
  expandedAt: 700,
  compactGutter: 16,
  expandedGutter: 24,
  sectionGap: 20,
  touchTarget: 48,
  photoRadius: 12,
} as const;

export function useContentLayout() {
  const { width, fontScale } = useWindowDimensions();
  return { expanded: width >= contentLayout.expandedAt && fontScale <= 1.35 };
}
