import { useFocusEffect } from 'expo-router';
import { useCallback, useLayoutEffect, useRef } from 'react';

/** Tải lại truy vấn hiện tại khi tab được focus, kể cả sau khi đổi không gian. */
export function useRefetchOnFocus(...refetches: (() => unknown)[]) {
  const latest = useRef(refetches);
  useLayoutEffect(() => {
    latest.current = refetches;
  });

  useFocusEffect(
    useCallback(() => {
      latest.current.forEach((refetch) => void refetch());
    }, []),
  );
}
