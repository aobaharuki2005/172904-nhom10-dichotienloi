import type { TextStyle } from 'react-native';

export const font = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
} as const;

export const text = {
  title: { fontFamily: font.bold, fontSize: 28 } satisfies TextStyle,
  body: { fontFamily: font.regular, fontSize: 15 } satisfies TextStyle,
  button: { fontFamily: font.semibold, fontSize: 16, lineHeight: 21 } satisfies TextStyle,
};
