import { useEffect, useRef } from "react";
import { appStore } from "../../appStore";
import styles from "./GraphCanvas.module.css";

export function GraphCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  const last = useRef<[number, number]>(null);
  const gjs = appStore.gjs;
  const dragging = useRef<string>(null);
  const mouseDown = useRef<boolean>(false);

  // Structural type so it accepts both React synthetic events and the native
  // WheelEvent from the manually attached wheel listener
  const pos = (e: { clientX: number, clientY: number }) => {
    const r = canvasRef.current!.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top] as const;
  };

  const onDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    const [x, y] = pos(e);
    const id = gjs.nodeAt(x, y);
    if (id !== null) {
      dragging.current = id;
    }
    canvasRef.current!.setPointerCapture(e.pointerId);
    mouseDown.current = true;
    last.current = [e.clientX, e.clientY];
  };

  const onMove = (e: React.PointerEvent) => {
    const [x, y] = pos(e);
    if (dragging.current) gjs.pin(dragging.current, x, y);
    else if (mouseDown.current && last.current) {
      const v = gjs.renderer.view;
      v.x -= (e.clientX - last.current[0]) / v.zoom;
      v.y -= (e.clientY - last.current[1]) / v.zoom;
    }
    last.current = [e.clientX, e.clientY];
  };

  const onUp = () => {
    if (dragging.current) gjs.unpin(dragging.current);
    dragging.current = null;
    mouseDown.current = false;
  };

  const onDblClick = async (e: React.MouseEvent) => {
    const [x, y] = pos(e);
    const id = gjs.nodeAt(x, y);
    if (id === null) return;
    appStore.exploreArtist(id);
  };

  useEffect(() => {    
    const canvas = canvasRef.current!;
    gjs.attach(canvas);

    // Attached with `addEventListener`, so it must use the non-React event type
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const dpr = window.devicePixelRatio ?? 1;
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? canvasRef.current!.clientHeight : dpr;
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

    canvas.addEventListener("wheel", onWheel, { passive: false});
    gjs.start();

    const ro = new ResizeObserver(() => {
      // CSS background shows through while the bitmap is cleared on resize
      canvas.style.background = gjs.renderer.opts.background;
      gjs.resize();
    });
    ro.observe(canvas);

    return () => {
      canvas.removeEventListener("wheel", onWheel);
      ro.disconnect();
      gjs.detach();
    }
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className={styles.canvas}
      onPointerDown={onDown}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      onPointerMove={onMove}
      onDoubleClick={onDblClick}
    />
  );
}