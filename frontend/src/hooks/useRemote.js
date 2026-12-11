import { useCallback, useEffect, useState } from "react";
import { errorMessage } from "../services/api";

/**
 * Loads data with `fetcher` whenever `deps` change and keeps the previous
 * data on screen while the next request is running.
 */
export default function useRemote(fetcher, deps) {
  const [state, setState] = useState({ loading: true, data: null, error: "" });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let cancelled = false;

    fetcher()
      .then((data) => {
        if (!cancelled) setState({ loading: false, data, error: "" });
      })
      .catch((error) => {
        if (!cancelled) {
          setState((previous) => ({
            ...previous,
            loading: false,
            error: errorMessage(error),
          }));
        }
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);

  const reload = useCallback(() => setTick((value) => value + 1), []);

  return { ...state, reload };
}
