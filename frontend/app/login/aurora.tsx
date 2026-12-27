"use client";

import { useEffect, useRef } from "react";

// Draw a projected sheet of silk and the points of light carried along its folds.
export default function Aurora({ paused }: { paused: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const c = canvas.getContext("2d");
    if (!c) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    let w = 0,
      h = 0,
      frame = 0,
      previous = -100,
      visible = true;
    let seed = 716;
    const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const stars = Array.from({ length: 1500 }, () => [rng(), rng(), rng(), rng()]);
    const draw = (t: number) => {
      c.clearRect(0, 0, w, h);
      const gradient = c.createLinearGradient(0, 0, w, 0);
      ["#785bff", "#af8bff", "#ff96eb", "#ffb0a7", "#ff9165", "#e354af", "#8a72fc"].forEach(
        (s, i) => gradient.addColorStop(i / 6, s),
      );
      c.globalCompositeOperation = "lighter";
      const { sin, cos, PI } = Math;
      const curve = (x: number, z: number) => {
        const a = x * PI * 2;
        return (
          h *
          (0.61 +
            0.19 * sin(a * 1.42 - 0.66 + 0.42 * z + 0.18 * cos(t)) +
            0.14 * cos(a * 2.05 + 1.73 * z + 0.16 * t) +
            0.058 * sin(a * 3.25 + z + 0.36 * sin(t)) +
            0.08 * z * cos(1.8 * a - t * 0.23) +
            0.035 * sin(t + z * 2))
        );
      };
      c.strokeStyle = gradient;
      for (let i = 0; i <= 112; i++) {
        const z = i / 56 - 1;
        c.beginPath();
        for (let j = 0; j <= 250; j++) {
          const x = j / 250;
          c.lineTo(x * w, curve(x, z));
        }
        c.lineWidth = i % 8 === 0 ? 1.05 : 0.65;
        c.globalAlpha = 0.12 + 0.2 * (0.5 + 0.5 * sin(i * 0.16 + t)) ** 3;
        c.stroke();
        if (i % 7 === 0) {
          c.lineWidth = 15;
          c.globalAlpha = 0.027;
          c.stroke();
        }
      }
      c.fillStyle = gradient;
      for (const [u, v, b, q] of stars) {
        const x = (u + 0.006 * t * q) % 1;
        const y = curve(x, v * 2 - 1) + (q - 0.5) * h * (b ** 4 + 0.06);
        const radius = 0.4 + q ** 6 * 1.65;
        c.globalAlpha = (0.13 + 0.75 * q) * (0.65 + 0.35 * cos(t * 2.5 + u * 82));
        c.beginPath();
        c.arc(x * w, y, radius, 0, PI * 2);
        c.fill();
      }
      c.globalAlpha = 1;
    };
    const resize = () => {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      const ratio = Math.min(window.devicePixelRatio, 1.6);
      canvas.width = Math.ceil(w * ratio);
      canvas.height = Math.ceil(h * ratio);
      c.setTransform(ratio, 0, 0, ratio, 0, 0);
      draw(0);
    };
    const loop = (ms: number) => {
      if (ms - previous > 48) {
        draw(ms / 3400);
        previous = ms;
      }
      frame = requestAnimationFrame(loop);
    };
    const sync = () => {
      cancelAnimationFrame(frame);
      if (visible && !paused && !reduce.matches && !document.hidden)
        frame = requestAnimationFrame(loop);
    };
    const observer = new IntersectionObserver(([item]) => {
      visible = item.isIntersecting;
      sync();
    });
    observer.observe(canvas);
    const size = new ResizeObserver(resize);
    size.observe(canvas);
    document.addEventListener("visibilitychange", sync);
    reduce.addEventListener("change", sync);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      size.disconnect();
      document.removeEventListener("visibilitychange", sync);
      reduce.removeEventListener("change", sync);
    };
  }, [paused]);
  return <canvas ref={ref} className="aurora" aria-hidden="true" />;
}
