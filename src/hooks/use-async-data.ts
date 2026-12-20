import { useEffect, useState } from 'react';

export function useAsyncData<T>(load: () => Promise<T>) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ load: typeof load; attempt: number; data?: T; error?: true }>();

  useEffect(() => {
    let active = true;
    load().then(
      (data) => { if (active) setResult({ load, attempt, data }); },
      () => { if (active) setResult({ load, attempt, error: true }); },
    );
    return () => { active = false; };
  }, [attempt, load]);

  const current = result?.load === load && result.attempt === attempt ? result : undefined;
  return { data: current?.data, loading: !current, error: !!current?.error, retry: () => setAttempt((value) => value + 1) };
}
