import { fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { Toast } from '@/components/Toast';
import { useToastStore } from '@/state/toast';

const metrics = { frame: { x: 0, y: 0, width: 375, height: 812 }, insets: { top: 44, left: 0, right: 0, bottom: 34 } };
const renderToast = () => render(<SafeAreaProvider initialMetrics={metrics}><Toast /></SafeAreaProvider>);

beforeEach(() => useToastStore.setState({ message: null, action: null }));

describe('Toast', () => {
  it('hiện thông báo thường không có nút', async () => {
    useToastStore.getState().show('Đã lưu thay đổi.');
    await renderToast();
    expect(screen.getByText('Đã lưu thay đổi.')).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('có nút hành động (MSG33 + "Thử lại"): bấm gọi hàm và ẩn toast', async () => {
    const retry = jest.fn();
    useToastStore.getState().show('Không thể kết nối tới máy chủ.', { label: 'Thử lại', onPress: retry });
    await renderToast();
    await fireEvent.press(screen.getByRole('button', { name: 'Thử lại' }));
    expect(retry).toHaveBeenCalledTimes(1);
    expect(useToastStore.getState().message).toBeNull();
  });
});
