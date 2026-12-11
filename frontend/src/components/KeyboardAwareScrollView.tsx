import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Keyboard, ScrollView, TextInput, type ScrollViewProps } from 'react-native';

const REVEAL_GAP = 24;

/** ScrollView chừa chỗ cuối theo chiều cao bàn phím và cuộn ô đang nhập lên phía trên bàn phím. */
export function KeyboardAwareScrollView({ contentContainerStyle, onScroll, children, ...rest }: ScrollViewProps) {
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null);
  const offset = useRef(0);
  const [kbHeight, setKbHeight] = useState(0);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const show = Keyboard.addListener('keyboardDidShow', (e) => {
      setKbHeight(e.endCoordinates.height);
      const keyboardTop = e.endCoordinates.screenY;
      timer = setTimeout(() => {
        const input = TextInput.State.currentlyFocusedInput?.();
        input?.measureInWindow((_x, y, _w, h) => {
          const overlap = y + h + REVEAL_GAP - keyboardTop;
          if (overlap > 0) scroller.current?.scrollTo({ y: offset.current + overlap, animated: true });
        });
      }, 200);
    });
    const hide = Keyboard.addListener('keyboardDidHide', () => setKbHeight(0));
    return () => {
      clearTimeout(timer);
      show.remove();
      hide.remove();
    };
  }, []);

  return (
    <ScrollView
      {...rest}
      ref={scroller}
      scrollEventThrottle={16}
      onScroll={(e) => {
        offset.current = e.nativeEvent.contentOffset.y;
        onScroll?.(e);
      }}
      contentContainerStyle={[contentContainerStyle, kbHeight ? { paddingBottom: kbHeight + REVEAL_GAP } : null]}
    >
      {children}
    </ScrollView>
  );
}
