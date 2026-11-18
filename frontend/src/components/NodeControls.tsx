import { useSyncExternalStore } from "react";
import { appStore, type NodeSizeMode, type NodeSizeParams } from "../appStore";
import { Select } from "./Select";
import { Slider } from "./Slider";

interface ParamSlider {
  param: keyof NodeSizeParams;
  label: string;
  min: number;
  max: number;
  step: number;
}

const BASE_RADIUS: ParamSlider = { param: "base", label: "Base radius", min: 1, max: 50, step: 1 };

const SIZE_MODES: Record<NodeSizeMode, { label: string; sliders: ParamSlider[] }> = {
  constant: {
    label: "Constant",
    sliders: [{ param: "base", label: "Radius", min: 1, max: 50, step: 1 }],
  },
  subscribers: {
    label: "Subscribers",
    sliders: [BASE_RADIUS, { param: "scale", label: "Log scale", min: 0, max: 10, step: 0.05 }],
  },
  degree: {
    label: "Collaborators",
    sliders: [BASE_RADIUS, { param: "scale", label: "Per collab", min: 0, max: 5, step: 0.1 }],
  },
};

const MODE_OPTIONS = (Object.keys(SIZE_MODES) as NodeSizeMode[])
  .map(value => ({ value, label: SIZE_MODES[value].label }));

export function NodeControls() {
  const { mode, params } = useSyncExternalStore(appStore.subscribe, appStore.snapshots.nodeSize);
  return (
    <div className="flex flex-col gap-1">
      <Select label="Size by" value={mode} options={MODE_OPTIONS} onChange={appStore.setNodeSizeMode} />
      {SIZE_MODES[mode].sliders.map(({ param, ...s }) => (
        <Slider
          key={param}
          {...s}
          value={params[mode][param]}
          onChange={(e) => appStore.setNodeSizeParams({ [param]: Number(e.target.value) })}
        />
      ))}
    </div>
  );
}
