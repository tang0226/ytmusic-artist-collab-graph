import { useEffect, useRef } from "react";
import { appStore } from "../appStore"

export function GraphCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const canvasWrapperRef = useRef<HTMLDivElement>(null);
  
  useEffect(() => {
    const canvas = canvasRef.current!;
    const gjs = appStore.getGjs();
    gjs.attach(canvas);

    let dragging: string | null = null;
    let mouseDown: boolean = false;

    const pos = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top] as const;
    };

    const onDown = (e: PointerEvent) => {
      const [x, y] = pos(e);
      const id = gjs.nodeAt(x, y);
      if (id !== null) {
        dragging = id;
        canvas.setPointerCapture(e.pointerId);
      }
      mouseDown = true;
    };

    const onMove = (e: PointerEvent) => {
      const [x, y] = pos(e);
      if (dragging) gjs.pin(dragging, x, y);
      else if (mouseDown) {
        const v = gjs.renderer.view;
        // Todo: try clientx for pointer movement outside of window.
        v.x -= e.movementX / v.zoom;
        v.y -= e.movementY / v.zoom;
      }
    };

    const onUp = () => {
      if (dragging) gjs.unpin(dragging);
      dragging = null;
      mouseDown = false;
    };

    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);


    gjs.addNode({ id: "a"});
    gjs.addNode({ id: "b"});
    gjs.addNode({ id: "c"});
    gjs.addNode({ id: "d"});
    gjs.addNode({ id: "e"});
    gjs.addEdge("a", "b");
    gjs.addEdge("a", "c");
    gjs.addEdge("a", "d");
    gjs.addEdge("a", "e");
    gjs.addEdge("b", "c");
    gjs.addEdge("b", "d");
    gjs.addEdge("b", "e");
    gjs.addEdge("c", "d");
    gjs.addEdge("c", "e");
    gjs.addEdge("d", "e");
    gjs.start();

    const ro = new ResizeObserver(() => {
      if (canvasWrapperRef.current) {
        canvasWrapperRef.current.style.background = gjs.renderer.opts.background;
      }
      gjs.resize();
    });
    ro.observe(canvas);
    
    return () => {
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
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