import { useEffect, useRef } from "react";
import { appStore } from "../appStore";

export function GraphCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const gjs = appStore.gjs;

  useEffect(() => {
    const canvas = canvasRef.current!;
    gjs.attach(canvas);

    // Interaction
    gjs.enableInteraction({
      pan: true,
      zoom: true,
      dragNodes: true,
    });
    gjs.on("nodedblclick", (e) => {
      appStore.exploreArtist(e.id);
    });
    gjs.on("nodeclick", (e) => {
      appStore.focusArtist(e.id);
    });
    gjs.on("backgroundclick", () => {
      appStore.unfocusArtist();
    });

    gjs.start();

    const ro = new ResizeObserver(() => {
      // CSS background shows through while the bitmap is cleared on resize
      canvas.style.background = gjs.renderer.opts.background || "#00000000";
      gjs.resize();
    });
    ro.observe(canvas);

    return () => {
      ro.disconnect();
      gjs.detach();
    }
  }, []);

  // Fills the nearest positioned ancestor. Absolute positioning keeps the
  // bitmap size (set by gjs.resize) from feeding back into layout.
  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 size-full"
    />
  );
}