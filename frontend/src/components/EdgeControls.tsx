import { useSyncExternalStore } from "react";
import { appStore } from "../appStore";
import { ColorInput } from "./ColorInput";
import { Slider } from "./Slider";

export function EdgeControls() {
  const { width, color, opacity } = useSyncExternalStore(appStore.subscribe, appStore.snapshots.edgeStyle);
  return (
    <div className="flex flex-col gap-1">
      <Slider
        label="Thickness"
        min={0.5} max={10} step={0.5}
        value={width}
        onChange={(e) => appStore.setEdgeStyle({ width: Number(e.target.value) })}
      />
      <ColorInput label="Color" value={color} onChange={(color) => appStore.setEdgeStyle({ color })} />
      <Slider
        label="Opacity"
        min={0} max={1} step={0.01}
        value={opacity}
        onChange={(e) => appStore.setEdgeStyle({ opacity: Number(e.target.value) })}
      />
    </div>
  );
}
