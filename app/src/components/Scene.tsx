import { useEffect, useRef } from "react";

const CANDLES = [3, 5, 5, 9, 6, 8, 9, 11, 7, 6, 4, 7, 5, 9];

/** Open book with floating glass candles. Must sit directly inside a positioned section. */
export function Scene() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const scene = ref.current;
    const host = scene?.parentElement;
    if (!scene || !host || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const box = host.getBoundingClientRect();
      host.style.setProperty("--mx", String((e.clientX - box.left) / box.width - 0.5));
      host.style.setProperty("--my", String((e.clientY - box.top) / box.height - 0.5));
    };
    const onScroll = () => {
      host.style.setProperty("--depth", String(Math.min(1, scrollY / host.offsetHeight)));
    };
    host.addEventListener("pointermove", onMove);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      host.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <div className="scene" ref={ref} aria-hidden="true">
      <div className="volume" />
      {CANDLES.map((height, i) => (
        <img
          key={i}
          src="/glass.webp"
          alt=""
          style={{
            height: `${height}%`,
            left: `${10 + 6.1 * i}%`,
            bottom: `${31 + Math.sin(i * 0.55) * 2 + (i === 7 ? 4 : 0)}%`,
            animationDelay: `${-0.7 * i}s`,
          }}
        />
      ))}
    </div>
  );
}
