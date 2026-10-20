import { useEffect, useRef } from "react";
import { appStore } from "../appStore"

export function GraphCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const canvasWrapperRef = useRef<HTMLDivElement>(null);
  
  useEffect(() => {
    const canvas = canvasRef.current!;
    const gjs = appStore.gjs;
    gjs.attach(canvas);

    let last = [0, 0];
    let dragging: string | null = null;
    let mouseDown: boolean = false;

    const pos = (e: PointerEvent | MouseEvent) => {
      const r = canvas.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top] as const;
    };

    const onDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const [x, y] = pos(e);
      const id = gjs.nodeAt(x, y);
      if (id !== null) {
        dragging = id;
      }
      canvas.setPointerCapture(e.pointerId);
      mouseDown = true;
    };

    const onMove = (e: PointerEvent) => {
      const [x, y] = pos(e);
      if (dragging) gjs.pin(dragging, x, y);
      else if (mouseDown) {
        const v = gjs.renderer.view;
        v.x -= (e.clientX - last[0]) / v.zoom;
        v.y -= (e.clientY - last[1]) / v.zoom;
      }
      last = [e.clientX, e.clientY];
    };

    const onUp = () => {
      if (dragging) gjs.unpin(dragging);
      dragging = null;
      mouseDown = false;
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const dpr = window.devicePixelRatio ?? 1;
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? canvas.clientHeight : dpr;
      let scale = Math.exp(-e.deltaY * unit / 600);

      const v = gjs.renderer.view;
      let newZoom = v.zoom * scale;

      const { maxZoom, minZoom } = appStore.settings;
      if (newZoom > maxZoom) {
        const m = maxZoom / newZoom;
        newZoom *= m, scale *= m;
      }
      if (newZoom < minZoom) {
        const m = minZoom / newZoom;
        newZoom *= m, scale *= m;
      }

      const [x, y] = pos(e);
      const [sx, sy] = gjs.canvasToSim(x, y);
      gjs.renderer.view = {
        x: sx - (sx - v.x) / scale,
        y: sy - (sy - v.y) / scale,
        zoom: newZoom,
      }
    };

    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("wheel", onWheel, { passive: false});

    gjs.start();

    const ro = new ResizeObserver(() => {
      if (canvasWrapperRef.current) {
        canvasWrapperRef.current.style.background = gjs.renderer.opts.background;
      }
      gjs.resize();
    });
    ro.observe(canvas);

    let b = false;
    canvas.addEventListener("click", async () => {
      if (b) return;
      b = true;
      // TODO: replace with search
      const startId = "UC29hq_2-W49f0ItCVvXzOfQ"
      await appStore.seedArtist(startId);
    });

    canvas.addEventListener("dblclick", async (e: MouseEvent) => {
      const [x, y] = pos(e);
      const id = gjs.nodeAt(x, y);
      if (id === null) return;
      appStore.exploreArtist(id);
    });

    return () => {
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("wheel", onWheel);
      ro.disconnect();
      gjs.detach();
    }
  }, []);

  return (
    <div ref={canvasWrapperRef} id="canvas-wrapper">
      <canvas ref={canvasRef} id={"canvas"}></canvas>
    </div>
  );
}