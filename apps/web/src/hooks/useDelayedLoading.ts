import { useEffect, useState } from "react";

/**
 * Delays showing skeleton placeholders so fast loads (< 200ms) never flash grey shapes.
 */
export function useDelayedLoading(loading: boolean, delayMs = 200): boolean {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!loading) {
      setVisible(false);
      return;
    }
    const id = window.setTimeout(() => setVisible(true), delayMs);
    return () => window.clearTimeout(id);
  }, [delayMs, loading]);

  return loading && visible;
}
