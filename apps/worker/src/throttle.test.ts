import { describe, expect, it, vi } from "vitest";
import { createThrottledWriter } from "./throttle";

describe("escritura limitada del progreso", () => {
  it("escribe el primero al momento, agrupa los siguientes y nunca pierde el último", async () => {
    vi.useFakeTimers();
    const written: number[] = [];
    const w = createThrottledWriter<number>(1_500, async (v) => void written.push(v), () => Date.now());
    w.push(10);
    w.push(20);
    w.push(30);
    await vi.advanceTimersByTimeAsync(0);
    expect(written).toEqual([10]);
    await vi.advanceTimersByTimeAsync(1_500);
    expect(written).toEqual([10, 30]);
    w.push(40);
    await w.flush();
    expect(written).toEqual([10, 30, 40]);
    vi.useRealTimers();
  });

  it("un fallo al escribir no detiene la investigación", async () => {
    const w = createThrottledWriter<number>(0, async () => {
      throw new Error("sin conexión");
    });
    w.push(1);
    await expect(w.flush()).resolves.toBeUndefined();
  });
});
