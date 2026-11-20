import { useId, type ComponentPropsWithoutRef } from "react";

interface ColorInputProps extends Omit<ComponentPropsWithoutRef<"input">, "type" | "value" | "onChange"> {
  label?: string;
  value: string;  // #rrggbb
  onChange: (value: string) => void;
}

/** Labelled color picker, laid out to line up with `Slider` rows */
export function ColorInput({ label, value, onChange, ...rest }: ColorInputProps) {
  const id = useId();
  return (
    <div className="flex items-center text-sm">
      <label className="flex-2" htmlFor={id}>{label}</label>
      <input
        {...rest}
        id={id}
        type="color"
        className={`h-6 flex-4 cursor-pointer rounded border border-zinc-300 bg-white p-0.5 ${rest.className ?? ""}`}
        value={value}
        onChange={(e) => onChange(e.currentTarget.value)}
      />
    </div>
  );
}
