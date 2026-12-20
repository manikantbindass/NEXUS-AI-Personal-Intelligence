// Deterministic contours keep the artwork stable between renders.
function ridge(layer: number) {
  const heights = [
    [189, 158, 136, 150, 112, 83, 104, 62, 96, 78, 59, 30, 58],
    [180, 178, 148, 159, 130, 106, 125, 134, 108, 125, 90, 66, 91],
    [212, 202, 188, 158, 180, 138, 143, 169, 144, 124, 135, 104, 97],
    [225, 216, 180, 204, 185, 177, 158, 170, 192, 163, 145, 150, 129],
    [231, 224, 211, 212, 205, 182, 195, 202, 194, 193, 165, 147, 159],
  ][layer];
  const points = Array.from({ length: 361 }, (_, i) => {
    const k = Math.min(11, Math.floor(i / 30)),
      t = i / 30 - k;
    const noise = Math.sin(i * 0.27 + layer) * 3 + Math.sin(i * 0.69) * 1.7 + Math.sin(i * 2.5 + layer);
    return [i * 2, heights[k] * (1 - t) + heights[k + 1] * t + noise];
  });
  return (
    <g key={layer}>
      <path d={"M0 240 " + points.map(([x, y]) => `L${x} ${y.toFixed(1)}`).join(" ") + "V240Z"} />
      {layer >= 2 &&
        points
          .filter((_, i) => i % 2 === 0)
          .map(([x, y], i) => {
            const h = (layer - 1) * (0.35 + Math.sin(i * 17) ** 4) * 7;
            return (
              <path
                key={i}
                d={`M${x - h * 0.28} ${y + 3}l${h * 0.28} ${-h - 4}l${h * 0.28} ${h + 4}Z`}
              />
            );
          })}
    </g>
  );
}
export function Landscape() {
  return (
    <svg
      className="landscape"
      viewBox="0 0 720 230"
      preserveAspectRatio="xMaxYMid slice"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="dawn" cx=".65" cy=".64" r=".72">
          <stop stopColor="#e3d69b" />
          <stop offset=".23" stopColor="#8e9e6b" />
          <stop offset=".54" stopColor="#4c6853" />
          <stop offset="1" stopColor="#20312b" />
        </radialGradient>
        <linearGradient id="sunlight" x2="0" y2="1">
          <stop stopColor="#fff6cc" />
          <stop offset="1" stopColor="#f4d388" />
        </linearGradient>
      </defs>
      <rect width="720" height="230" fill="url(#dawn)" />
      {Array.from({ length: 75 }, (_, i) => (
        <circle
          key={i}
          cx={(i * 109) % 720}
          cy={(i * 31) % 101}
          r={i % 3 === 1 ? 1 : 0.6}
          fill="#fffbdc"
          opacity={0.15 + (i % 5) * 0.09}
        />
      ))}
      {[63, 87, 116, 148].map((r) => (
        <circle
          key={r}
          cx="465"
          cy="112"
          r={r}
          fill="none"
          stroke="#fff5cc"
          strokeOpacity=".22"
          strokeWidth=".8"
        />
      ))}
      <circle cx="465" cy="112" r="46" fill="url(#sunlight)" />
      <path
        d="M327 61q5 -1 9 4q3 -6 10 -7M363 48q4 0 6 3q2 -4 6 -4M302 78q3 -1 6 2q2 -3 5 -4"
        stroke="#192e25"
        fill="none"
        strokeWidth="1.7"
      />
      {["#738660", "#506b53", "#345443", "#213c32", "#112821"].map((fill, i) => (
        <g key={i} fill={fill}>
          {ridge(i)}
        </g>
      ))}
    </svg>
  );
}
