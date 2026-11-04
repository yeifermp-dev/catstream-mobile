import { useCallback, useEffect, useRef, useState } from 'react';

export function useResource<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const requestId = useRef(0);

  const settle = useCallback((id: number, promise: Promise<T>) => {
    promise
      .then((value) => {
        if (id !== requestId.current) return;
        setData(value);
        setError(null);
      })
      .catch((err: unknown) => {
        if (id !== requestId.current) return;
        setError(err instanceof Error ? err.message : 'Something went wrong');
      })
      .finally(() => {
        if (id !== requestId.current) return;
        setLoading(false);
        setRefreshing(false);
      });
  }, []);

  useEffect(() => {
    const id = ++requestId.current;
    settle(id, Promise.resolve().then(load));
  }, [load, settle]);

  const refresh = useCallback(() => {
    const id = ++requestId.current;
    setRefreshing(true);
    settle(id, Promise.resolve().then(load));
  }, [load, settle]);

  return { data, error, loading, refreshing, refresh };
}
