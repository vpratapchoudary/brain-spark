import { AGE_GROUPS, type AgeBracket } from "../lib/types";

interface Props {
  label: string;
  value: AgeBracket;
  onChange: (ageGroup: AgeBracket) => void;
}

export function AgeGroupPicker({ label, value, onChange }: Props) {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label={label}>
      {AGE_GROUPS.map((group) => (
        <button key={group} type="button" data-age-group={group} aria-pressed={value === group} onClick={() => onChange(group)}
          className={`tactile-btn flex-1 px-2 py-2 rounded-xl font-bold text-xs sm:text-sm whitespace-nowrap border-2 transition-all cursor-pointer ${value === group ? "bg-sun text-white border-sunDeep shadow-sm" : "bg-white text-ink border-slate-200 hover:border-amber-300"}`}>{group}</button>
      ))}
    </div>
  );
}
