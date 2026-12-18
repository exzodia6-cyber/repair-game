import { useEffect, useRef, useState } from "react";
import "@fontsource/press-start-2p/cyrillic-400.css";
import "@fontsource/press-start-2p/latin-400.css";
import { Game } from "./game/game";

export default function App() {
  const wrap = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let g: any = null;
    let dead = false;
    (async () => {
      try {
        await Promise.all([
          (document as any).fonts.load('8px "Press Start 2P"', "Мастерская ДЕНЬ абвгд 0123"),
          (document as any).fonts.load('8px "Press Start 2P"', "Hello"),
        ]);
      } catch (e) {}
      if (dead || !cv.current || !wrap.current) return;
      g = new Game(cv.current, wrap.current);
      (window as any).__game = g;
      setReady(true);
    })();
    return () => {
      dead = true;
    };
  }, []);
  return (
    <div ref={wrap} className="stage">
      <canvas ref={cv} className="screen" />
      {!ready && <div className="loading">Загрузка…</div>}
    </div>
  );
}
