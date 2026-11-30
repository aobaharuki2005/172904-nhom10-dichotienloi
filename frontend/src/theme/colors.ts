// Biến màu lấy từ Figma hi-fi (trang "[Template] Exclusive components for DiChoThongMinh").
export const colors = {
  green: { primary: '#5DB075', secondary: '#4B9460', dark: '#2F6B40', light: '#E8F5EC' },
  amber: { primary: '#F5A524', dark: '#A15C00', light: '#FFF4DB' },
  red: { primary: '#E5484D', dark: '#B42318', light: '#FDECEC' },
  gray: { g01: '#F6F6F6', g02: '#E8E8E8', g03: '#BDBDBD', g04: '#666666' },
  chart: { series1: '#2A78D6', series2: '#EB6834', series3: '#1BAF7A' },
  black: '#000000',
  white: '#FFFFFF',
} as const;

export type Tone = 'green' | 'amber' | 'red' | 'gray';
