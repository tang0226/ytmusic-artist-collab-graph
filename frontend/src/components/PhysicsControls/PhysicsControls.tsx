import type { ComponentPropsWithoutRef } from "react";
import { useSyncExternalStore } from "react";
import type { SimOptsInput } from "@tang0226/graph-js";
import { appStore } from "../../appStore";
import { Slider } from "../Slider/Slider";
import styles from "./PhysicsControls.module.css";

type PhysicsOpt = "repulsion" | "springLength" | "springStiffness" | "gravity" | "friction" | "cooling";

interface ControlConfig {
  key: PhysicsOpt;
  label: string;
  min: number;
  max: number;
  step: number;
  toOpts?: (value: number) => SimOptsInput;
}

const CONTROLS: ControlConfig[] = [
  {
    key: "repulsion",
    label: "Repulsion",
    min: 100, max: 20000, step: 10
  },
  {
    key: "springLength",
    label: "Spring length",
    min: 0, max: 400, step: 1,
    toOpts: (length) => ({ edgeConfig: { length } }),
  },
  {
    key: "springStiffness",
    label: "Spring stiffness",
    min: 0, max: 0.02, step: 0.0005,
    toOpts: (stiffness) => ({ edgeConfig: { stiffness } }),
  },
  {
    key: "gravity",
    label: "Gravity",
    min: 0, max: 0.004, step: 0.0001
  },
  {
    key: "friction",
    label: "Friction",
    min: 0.7, max: 0.999, step: 0.001
  },
  {
    key: "cooling",
    label: "Cooling",
    min: 0.95, max: 0.999, step: 0.001
  },
];

function PhysicsSlider({
  config: { key, label, min, max, step, toOpts = (v) => ({ [key]: v }) },
}: { config: ControlConfig }) {
  const value = useSyncExternalStore(appStore.subscribe, appStore.snapshots[key]);
  return (
    <Slider
      label={label}
      value={value}
      min={min}
      max={max}
      step={step}
      onChange={(e) => appStore.setSimOpts(toOpts(Number(e.target.value)))}
    />
  );
}

export function PhysicsControls(props: ComponentPropsWithoutRef<"div">) {
  return (
    <div {...props} className={styles.root}>
      {CONTROLS.map((c) => <PhysicsSlider key={c.key} config={c} />)}
    </div>
  );
}
