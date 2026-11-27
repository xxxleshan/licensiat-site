import { useCallback, useEffect, useState } from 'react';

// Загрузка данных с API: { data, loading, error, reload }
export function useApi(fn, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const load = useCallback(fn, deps);

  const reload = useCallback(() => {
    let alive = true;
    setState((s) => ({ ...s, loading: true, error: null }));
    load()
      .then((data) => alive && setState({ data, loading: false, error: null }))
      .catch((error) => alive && setState({ data: null, loading: false, error }));
    return () => { alive = false; };
  }, [load]);

  useEffect(() => reload(), [reload]);
  return { ...state, reload };
}

export function useDebounced(value, ms = 300) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

export const formatAbv = (abv) => `${String(abv).replace('.', ',').replace(/,0+$/, '')}%`;
export const formatVolume = (v) => `${String(v).replace('.', ',').replace(/(,\d*?)0+$/, '$1').replace(/,$/, '')} л`;
