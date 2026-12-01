/**
 * Separates the garment from the studio backdrop.
 *
 * A flood fill inward from the frame edge, NOT a per-pixel colour test: the
 * backdrop is the only grey region touching the border, while the chrome
 * tinsel, the silver cats and the grey "LOADING CHRISTMAS" bar are just as
 * grey but enclosed by knitwear. A colour test punches holes through those.
 */

export const smoothstep = (a, b, t) => {
  const x = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return x * x * (3 - 2 * x);
};

/**
 * @returns Float32Array of alpha, 0 = backdrop, 1 = garment.
 */
export function matte(get, width, height) {
  const n = width * height;

  const backdropness = new Float32Array(n);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const [r, g, b] = get(x, y);
      const mx = Math.max(r, g, b) / 255;
      const sat = (Math.max(r, g, b) - Math.min(r, g, b)) / 255;
      backdropness[y * width + x] = smoothstep(0.5, 0.66, mx) * (1 - smoothstep(0.07, 0.15, sat));
    }
  }

  const outside = new Uint8Array(n);
  const stack = [];
  const push = (i) => {
    if (!outside[i] && backdropness[i] > 0.45) {
      outside[i] = 1;
      stack.push(i);
    }
  };
  for (let x = 0; x < width; x++) {
    push(x);
    push((height - 1) * width + x);
  }
  for (let y = 0; y < height; y++) {
    push(y * width);
    push(y * width + width - 1);
  }
  while (stack.length) {
    const i = stack.pop();
    const x = i % width;
    if (x > 0) push(i - 1);
    if (x < width - 1) push(i + 1);
    if (i >= width) push(i - width);
    if (i < n - width) push(i + width);
  }

  const alpha = new Float32Array(n);
  for (let i = 0; i < n; i++) alpha[i] = outside[i] ? 1 - backdropness[i] : 1;

  // One box blur: the fill is binary, and an unfeathered edge shows a hard
  // jaggy outline once the garment sits on a dark backdrop.
  const blurred = new Float32Array(n);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let sum = 0;
      let count = 0;
      for (let dy = -1; dy <= 1; dy++) {
        const yy = y + dy;
        if (yy < 0 || yy >= height) continue;
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx;
          if (xx < 0 || xx >= width) continue;
          sum += alpha[yy * width + xx];
          count++;
        }
      }
      blurred[y * width + x] = sum / count;
    }
  }
  return blurred;
}
