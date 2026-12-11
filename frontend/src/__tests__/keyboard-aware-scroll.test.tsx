import { act, render, screen } from '@testing-library/react-native';
import { Keyboard, Text, TextInput } from 'react-native';

import { KeyboardAwareScrollView } from '@/components/KeyboardAwareScrollView';

type Handler = (e: { endCoordinates: { height: number; screenY: number } }) => void;

describe('KeyboardAwareScrollView', () => {
  const handlers: Record<string, Handler> = {};
  beforeEach(() => {
    jest.useFakeTimers();
    jest.spyOn(Keyboard, 'addListener').mockImplementation(((name: string, cb: Handler) => {
      handlers[name] = cb;
      return { remove: jest.fn() };
    }) as never);
  });
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  function paddingBottom() {
    const style = screen.getByTestId('scroller').props.contentContainerStyle;
    return [style].flat(3).reduce((acc: number | undefined, s) => (s && typeof s === 'object' && 'paddingBottom' in s ? (s.paddingBottom as number) : acc), undefined);
  }

  it('chừa chỗ cuối theo chiều cao bàn phím và bỏ khi bàn phím đóng', async () => {
    await render(<KeyboardAwareScrollView testID="scroller" contentContainerStyle={{ paddingBottom: 8 }}><Text>nội dung</Text></KeyboardAwareScrollView>);
    expect(paddingBottom()).toBe(8);
    await act(async () => handlers.keyboardDidShow({ endCoordinates: { height: 300, screenY: 1000 } }));
    expect(paddingBottom()).toBe(324);
    await act(async () => handlers.keyboardDidHide({ endCoordinates: { height: 0, screenY: 1300 } }));
    expect(paddingBottom()).toBe(8);
  });

  it('cuộn ô đang nhập lên khi bàn phím che', async () => {
    const measure = jest.fn((cb: (x: number, y: number, w: number, h: number) => void) => cb(0, 950, 300, 50));
    jest.spyOn(TextInput.State, 'currentlyFocusedInput').mockReturnValue({ measureInWindow: measure } as never);
    await render(<KeyboardAwareScrollView testID="scroller"><Text>nội dung</Text></KeyboardAwareScrollView>);
    await act(async () => handlers.keyboardDidShow({ endCoordinates: { height: 300, screenY: 1000 } }));
    await act(async () => { jest.advanceTimersByTime(250); });
    expect(measure).toHaveBeenCalled();
  });
});
