import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

const MIME = { pdf: 'application/pdf', csv: 'text/csv' } as const;
const UTI = { pdf: 'com.adobe.pdf', csv: 'public.comma-separated-values-text' } as const;

/** Tải tệp báo cáo từ URL ký về bộ nhớ tạm (ghi đè tệp cùng tên); trả đường dẫn cục bộ. */
export async function downloadToCache(url: string, fileName: string): Promise<string> {
  const target = new File(Paths.cache, fileName);
  if (target.exists) target.delete();
  const file = await File.downloadFileAsync(url, target);
  return file.uri;
}

/** Mở bảng chia sẻ của hệ điều hành với tệp thật (UC22 · 02). */
export async function shareFile(uri: string, format: 'pdf' | 'csv'): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) throw new Error('Thiết bị không hỗ trợ chia sẻ tệp.');
  await Sharing.shareAsync(uri, { mimeType: MIME[format], UTI: UTI[format], dialogTitle: 'Chia sẻ báo cáo' });
}

/** Xóa tệp tạm sau khi chia sẻ hoặc khi đóng bảng chia sẻ (UC22 · E03); bỏ qua lỗi. */
export function removeFile(uri: string): void {
  try {
    const f = new File(uri);
    if (f.exists) f.delete();
  } catch {
    // tệp tạm có thể đã bị hệ thống dọn
  }
}
