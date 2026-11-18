import { useId, type ComponentPropsWithoutRef } from "react";

interface SelectProps<V extends string> extends Omit<ComponentPropsWithoutRef<"select">, "value" | "onChange"> {
  label?: string;
  value: V;
  options: { value: V; label: string }[];
  onChange: (value: V) => void;
}

/** Labelled dropdown, laid out to line up with `Slider` rows */
export function Select<V extends string>({ label, value, options, onChange, ...rest }: SelectProps<V>) {
  const id = useId();
  return (
    <div className="flex items-center text-sm">
      <label className="flex-2" htmlFor={id}>{label}</label>
      <select
        {...rest}
        id={id}
        className={`flex-4 rounded border border-zinc-300 bg-white px-1 py-0.5 ${rest.className ?? ""}`}
        value={value}
        onChange={(e) => onChange(e.currentTarget.value as V)}
      >
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  );
}
