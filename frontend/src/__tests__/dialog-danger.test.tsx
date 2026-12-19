import { fireEvent, render, screen } from '@testing-library/react-native';

import { Dialog } from '@/components/Dialog';
import { colors } from '@/theme/colors';

const base = {
  visible: true,
  title: 'Đăng xuất?',
  message: 'Bạn có chắc chắn muốn đăng xuất khỏi thiết bị này?',
  primaryLabel: 'Đăng xuất',
  secondaryLabel: 'Hủy',
};

describe('Dialog tông danger', () => {
  it('tone="danger": nút chính nền #B42318', async () => {
    await render(<Dialog {...base} tone="danger" onPrimary={jest.fn()} onSecondary={jest.fn()} />);
    expect(screen.getByRole('button', { name: 'Đăng xuất' })).toHaveStyle({ backgroundColor: '#B42318' });
  });

  it('tone mặc định: nút chính dùng nền xanh đậm', async () => {
    await render(<Dialog {...base} onPrimary={jest.fn()} onSecondary={jest.fn()} />);
    expect(screen.getByRole('button', { name: 'Đăng xuất' })).toHaveStyle({ backgroundColor: colors.green.dark });
  });

  it('bấm nút chính gọi onPrimary, bấm Hủy gọi onSecondary', async () => {
    const onPrimary = jest.fn();
    const onSecondary = jest.fn();
    await render(<Dialog {...base} tone="danger" onPrimary={onPrimary} onSecondary={onSecondary} />);

    await fireEvent.press(screen.getByRole('button', { name: 'Đăng xuất' }));
    expect(onPrimary).toHaveBeenCalledTimes(1);
    expect(onSecondary).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByRole('button', { name: 'Hủy' }));
    expect(onSecondary).toHaveBeenCalledTimes(1);
    expect(onPrimary).toHaveBeenCalledTimes(1);
  });

  it('primaryLoading=true: nút chính ở trạng thái busy', async () => {
    await render(<Dialog {...base} tone="danger" primaryLoading onPrimary={jest.fn()} onSecondary={jest.fn()} />);
    expect(screen.getByRole('button', { name: 'Đăng xuất' })).toBeBusy();
  });
});
