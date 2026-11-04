import { useId, type ComponentPropsWithoutRef } from "react";
import styles from "./Slider.module.css";

interface SliderProps extends Omit<ComponentPropsWithoutRef<"input">, "type"> {
  label?: string;
}

export function Slider({ label, ...rest }: SliderProps) {
  const id = useId();
  const decimals = String(rest.step ?? 1).split(".")[1]?.length ?? 0;
  return (
    <div className={styles.root}>
      <label className={styles.label} htmlFor={id}>{label}</label>
      <span className={styles.track}>
        <input {...rest} id={id} type="range" className={`${styles.input} ${rest.className ?? ""}`} />
      </span>
      <span className={styles.value}>{Number(rest.value).toFixed(decimals)}</span>
    </div>
  )
}