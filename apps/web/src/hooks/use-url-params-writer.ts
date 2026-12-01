import { useCallback, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router';

/**
 * URL 查询参数的公共写入器。
 * 同一微任务内连续调用多个 setter 时，基于同一份 pending 参数叠加，避免后一次覆盖前一次。
 */
export function useUrlParamsWriter() {
  const [currentQueryParameters, setSearchParams] = useSearchParams();
  const currentRef = useRef(currentQueryParameters);
  const pendingRef = useRef<URLSearchParams | null>(null);

  useEffect(() => {
    currentRef.current = currentQueryParameters;
  }, [currentQueryParameters]);

  const write = useCallback(
    (apply: (params: URLSearchParams) => void, replace = false) => {
      const next = new URLSearchParams(pendingRef.current ?? currentRef.current);
      apply(next);
      pendingRef.current = next;
      setSearchParams(next, { replace });
      queueMicrotask(() => {
        if (pendingRef.current === next) pendingRef.current = null;
      });
    },
    [setSearchParams],
  );

  const getCurrentParams = useCallback(() => new URLSearchParams(pendingRef.current ?? currentRef.current), []);

  return { write, getCurrentParams };
}
