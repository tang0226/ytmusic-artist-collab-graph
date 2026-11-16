import { useId, type ComponentPropsWithoutRef } from "react";

interface SliderProps extends Omit<ComponentPropsWithoutRef<"input">, "type"> {
  label?: string;
}

export function Slider({ label, ...rest }: SliderProps) {
  const id = useId();
  const decimals = String(rest.step ?? 1).split(".")[1]?.length ?? 0;
  return (
    <div className="flex items-center text-sm">
      <label className="flex-2" htmlFor={id}>{label}</label>
      <span className="flex flex-3 justify-center">
        <input {...rest} id={id} type="range" className={`w-4/5 ${rest.className ?? ""}`} />
      </span>
      <span className="flex-1 tabular-nums">{Number(rest.value).toFixed(decimals)}</span>
    </div>
  )
}
