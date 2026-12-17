// A transparent, editorial rubric for an image resized to 160 x 90.
// These thresholds are heuristics, not coefficients learned from click data.
const clamp = (x) => Math.min(1, Math.max(0, x));
export function judge(pixels, width, height, badgeWidth = 30) {
  const w = 160,
    h = 90,
    n = w * h;
  const gray = new Float32Array(n),
    cells = new Float32Array(40);
  let energy = 0,
    corner = 0,
    busy = 0;
  for (let i = 0; i < n; i++) {
    const j = i * 4;
    gray[i] =
      0.2126 * pixels[j] + 0.7152 * pixels[j + 1] + 0.0722 * pixels[j + 2];
  }
  const sorted = gray.slice().sort();
  const spread = sorted[Math.floor(n * 0.97)] - sorted[Math.floor(n * 0.03)];
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x,
        dx = gray[i - 1] - gray[i + 1],
        dy = gray[i - w] - gray[i + w];
      const e = Math.max(0, Math.hypot(dx, dy) - 18);
      cells[Math.floor(x / 20) + 8 * Math.floor(y / 18)] += e;
      energy += e;
      if (e > 32) busy++;
      if (x > w - badgeWidth - 3 && y > h - 16) corner += e;
    }
  const density = busy / n,
    visible = clamp(energy / (n * 6));
  const concentration =
    Array.from(cells)
      .sort((a, b) => b - a)
      .slice(0, 8)
      .reduce((a, b) => a + b, 0) / (energy || 1);
  const crop = Math.min(
    ((width / height) * 9) / 16,
    ((height / width) * 16) / 9,
  );
  const metrics = [
    [
      "Small-screen contrast",
      30,
      clamp((spread - 15) / 160),
      "The light and dark areas are distinct.",
      "Try separating the subject from the background with lighter or darker tones.",
    ],
    [
      "Visual focus",
      25,
      visible * clamp((concentration - 0.2) / 0.45),
      "Detail is concentrated in a few areas.",
      "Try one larger subject and soften competing background details.",
    ],
    [
      "Simplicity",
      20,
      visible * clamp((0.42 - density) / 0.25),
      "The image has room to breathe.",
      "Check for fine text, noise or too little visible detail at phone size.",
    ],
    [
      "Timestamp space",
      10,
      clamp(1 - (corner / (energy || 1) - 0.018) / 0.075),
      "The bottom-right corner is relatively clear.",
      "The duration covers detail. Move important text or faces away from the lower right.",
    ],
    [
      "Frame & resolution",
      15,
      clamp((crop - 0.62) / 0.38) * clamp(Math.min(width / 1280, height / 720)),
      "The image fits a 16:9 preview well.",
      "Export a 16:9 image at 1280 × 720 or larger to limit cropping and softness.",
    ],
  ].map(([name, max, value, positive, negative]) => ({
    name,
    max,
    points: Math.round(max * value),
    tip: value >= 0.75 ? positive : negative,
  }));
  return { metrics, total: metrics.reduce((a, b) => a + b.points, 0) };
}
export function formatViews(input) {
  const v = String(input)
    .trim()
    .replace(/\s*views?$/i, "")
    .replaceAll(",", "");
  if (!v) return "125K views";
  const numeric = Number(v);
  if (/^\d+$/.test(v))
    return (
      (numeric === 0
        ? "No"
        : new Intl.NumberFormat("en-US", {
            notation: "compact",
            maximumFractionDigits: 1,
          }).format(numeric)) + (numeric === 1 ? " view" : " views")
    );
  return v.toUpperCase() + " views";
}
