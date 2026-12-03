/**
 * Escritor con límite de frecuencia: como mucho una escritura cada `intervalMs`.
 * Los valores intermedios se descartan, pero el último siempre acaba escribiéndose
 * (al vencer el plazo o con flush()). Las escrituras nunca se solapan.
 */
export function createThrottledWriter<T>(intervalMs: number, write: (value: T) => Promise<void>, now: () => number = Date.now) {
  let last = -Infinity;
  let pending: { value: T } | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let inflight: Promise<void> = Promise.resolve();

  const doWrite = () => {
    if (!pending) return inflight;
    const { value } = pending;
    pending = null;
    last = now();
    inflight = inflight.then(() => write(value)).catch(() => {});
    return inflight;
  };

  return {
    push(value: T) {
      pending = { value };
      const wait = intervalMs - (now() - last);
      if (wait <= 0) {
        if (timer) clearTimeout(timer);
        timer = null;
        void doWrite();
      } else if (!timer) {
        timer = setTimeout(() => {
          timer = null;
          void doWrite();
        }, wait);
      }
    },
    async flush() {
      if (timer) clearTimeout(timer);
      timer = null;
      await doWrite();
    },
  };
}
