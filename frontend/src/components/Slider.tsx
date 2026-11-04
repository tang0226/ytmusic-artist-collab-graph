import { useId, type ComponentPropsWithoutRef } from "react";
import "./Slider.css";

interface SliderProps extends Omit<ComponentPropsWithoutRef<"input">, "type"> {
  label?: string;
}

export function Slider({ label, ...rest }: SliderProps) {
  const id = useId();
  const decimals = String(rest.step ?? 1).split(".")[1]?.length ?? 0;
  return (
    <div className="slider-container">
      <label className="slider-label" htmlFor={id}>{label}</label>
      <span className="slider-input-container">
        <input {...rest} id={id} type="range" className={`slider-input ${rest.className ?? ""}`} />
      </span>
      <span className="slider-value">{Number(rest.value).toFixed(decimals)}</span>
    </div>
  )
}