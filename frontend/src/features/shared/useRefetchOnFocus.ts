import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';

/** Tải lại dữ liệu mỗi khi màn (tab) được focus; tab giữ nguyên trạng thái nên không tự tải lại khi quay về. */
export function useRefetchOnFocus(...refetches: (() => unknown)[]) {
  useFocusEffect(
    useCallback(() => {
      refetches.forEach((r) => void r());
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );
}
