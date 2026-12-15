export type Point = { step: number; value: number };

export const round = (n: number) => Math.round(n * 1e4) / 1e4;

export function stats(values: ArrayLike<number>, from = 0, to = values.length - 1) {
  let sum = 0, min = Infinity, max = -Infinity;
  for (let i = from; i <= to; i++) {
    const v = values[i];
    sum += v;
    if (v < min) min = v;
    if (v > max) max = v;
  }
  const n = to - from + 1;
  const mean = sum / n;
  let sq = 0;
  for (let i = from; i <= to; i++) sq += (values[i] - mean) ** 2;
  return { mean, std: Math.sqrt(sq / n), min, max };
}

// Keeps each bucket's min and max so spikes survive downsampling
export function minMaxDownsample(values: ArrayLike<number>, maxPoints: number): Point[] {
  const n = values.length;
  if (n <= maxPoints) return Array.from({ length: n }, (_, i) => ({ step: i, value: round(values[i]) }));

  const buckets = Math.floor(maxPoints / 2);
  const size = n / buckets;
  const out: Point[] = [];
  for (let b = 0; b < buckets; b++) {
    const s = Math.floor(b * size);
    const e = Math.min(n, Math.floor((b + 1) * size));
    let minI = s, maxI = s;
    for (let i = s; i < e; i++) {
      if (values[i] < values[minI]) minI = i;
      if (values[i] > values[maxI]) maxI = i;
    }
    const first = Math.min(minI, maxI);
    const second = Math.max(minI, maxI);
    out.push({ step: first, value: round(values[first]) });
    if (second !== first) out.push({ step: second, value: round(values[second]) });
  }
  return out;
}