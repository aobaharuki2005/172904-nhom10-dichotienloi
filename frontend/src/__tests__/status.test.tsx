import { render, screen } from '@testing-library/react-native';

import { BottomSheet } from '@/components/BottomSheet';
import { StatusChip } from '@/components/StatusChip';
import { Button } from '@/components/Button';
import { expiryChip, itemStatusLabel, listStatusChip, LOCATION_LABEL } from '@/features/fridge/status';
import { Text } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

const metrics = { frame: { x: 0, y: 0, width: 375, height: 812 }, insets: { top: 44, left: 0, right: 0, bottom: 34 } };

describe('trạng thái hạn dùng và danh sách', () => {
  it('lô: nhãn chữ đi cùng màu (NFR04)', () => {
    expect(expiryChip('fresh')).toEqual({ label: 'Còn hạn', tone: 'green' });
    expect(expiryChip('expiring')).toEqual({ label: 'Sắp hết hạn', tone: 'amber' });
    expect(expiryChip('expired')).toEqual({ label: 'Đã hết hạn', tone: 'red' });
  });
  it('danh sách và mặt hàng', () => {
    expect(listStatusChip('draft').label).toBe('Đang lập');
    expect(listStatusChip('shopping')).toEqual({ label: 'Đang mua', tone: 'green' });
    expect(listStatusChip('completed').label).toBe('Hoàn tất');
    expect(itemStatusLabel('to_buy')).toBe('Cần mua');
    expect(itemStatusLabel('stocked')).toBe('Đã nhập tủ lạnh');
  });
  it('vị trí lưu trữ', () => {
    expect(LOCATION_LABEL.pantry_shelf).toBe('Kệ bếp');
    expect(LOCATION_LABEL.crisper).toBe('Ngăn rau củ');
  });
});

describe('component dùng chung', () => {
  it('StatusChip hiện nhãn', async () => {
    await render(<StatusChip label="Sắp hết hạn" tone="amber" />);
    expect(screen.getByText('Sắp hết hạn')).toBeTruthy();
  });
  it('BottomSheet hiện tiêu đề và nội dung khi mở, không hiện khi đóng', async () => {
    const { rerender } = await render(
      <SafeAreaProvider initialMetrics={metrics}><BottomSheet visible title="Phân công" onClose={() => {}}><Text>Nội dung</Text></BottomSheet></SafeAreaProvider>,
    );
    expect(screen.getByText('Phân công')).toBeTruthy();
    expect(screen.getByText('Nội dung')).toBeTruthy();
    await rerender(
      <SafeAreaProvider initialMetrics={metrics}><BottomSheet visible={false} title="Phân công" onClose={() => {}}><Text>Nội dung</Text></BottomSheet></SafeAreaProvider>,
    );
    expect(screen.queryByText('Phân công')).toBeNull();
  });
  it('Button có icon vẫn truy cập được theo nhãn', async () => {
    await render(<Button label="Chia sẻ" icon="share" onPress={() => {}} />);
    expect(screen.getByRole('button', { name: 'Chia sẻ' })).toBeTruthy();
  });
});
