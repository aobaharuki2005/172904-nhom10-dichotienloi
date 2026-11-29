import { fireEvent, render, screen } from '@testing-library/react-native';
import { useState } from 'react';

import { OtpInput } from '@/components/OtpInput';

function Harness({ onComplete, error, editable }: { onComplete?: (code: string) => void; error?: boolean; editable?: boolean }) {
  const [value, setValue] = useState('');
  return <OtpInput value={value} onChange={setValue} onComplete={onComplete} error={error} editable={editable} />;
}

const input = () => screen.getByLabelText('Mã xác thực');
const type = async (value: string) => {
  await fireEvent.changeText(input(), value);
};

describe('OtpInput', () => {
  it('nhập 482 hiển thị ba chữ số trong các ô', async () => {
    await render(<Harness />);
    await type('482');
    expect(screen.getByText('4')).toBeTruthy();
    expect(screen.getByText('8')).toBeTruthy();
    expect(screen.getByText('2')).toBeTruthy();
  });

  it('lọc bỏ ký tự không phải chữ số', async () => {
    await render(<Harness />);
    await type('a4b8-2');
    expect(input().props.value).toBe('482');
    expect(screen.getByTestId('otp-cell-2')).toHaveTextContent('2');
  });

  it('gọi onComplete đúng một lần khi đủ mã', async () => {
    const onComplete = jest.fn();
    await render(<Harness onComplete={onComplete} />);
    await type('48291');
    expect(onComplete).not.toHaveBeenCalled();
    await type('482917');
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete).toHaveBeenCalledWith('482917');
    await type('482917');
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('cắt chuỗi dài hơn 6 còn 6 ký tự', async () => {
    await render(<Harness />);
    await type('48291755');
    expect(input().props.value).toBe('482917');
  });

  it('error=true tô viền đỏ cho ô đầu', async () => {
    await render(<Harness error />);
    expect(screen.getByTestId('otp-cell-0')).toHaveStyle({ borderColor: '#E5484D' });
  });

  it('editable=false tắt TextInput', async () => {
    await render(<Harness editable={false} />);
    expect(input().props.editable).toBe(false);
  });
});
