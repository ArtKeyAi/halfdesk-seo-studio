import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@halfdesk/dashboard';
import { sentence } from './util';

export interface ChoiceOption {
  value: string;
  label?: string;
}

/** A choice as a select, its options in sentence case unless they carry their own label. */
export function Choice({ id, value, onChange, options, label, className = 'w-40' }: { id?: string; value: string; onChange: (value: string) => void; options: readonly (string | ChoiceOption)[]; label: string; className?: string }) {
  const items = options.map((option) => (typeof option === 'string' ? { value: option, label: sentence(option) } : { value: option.value, label: option.label ?? sentence(option.value) }));
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger id={id} aria-label={label} className={className}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {items.map((item) => (
          <SelectItem key={item.value} value={item.value}>
            {item.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/** A filter: its name as a visible label, then the select. */
export function LabelledChoice(props: Parameters<typeof Choice>[0]) {
  return (
    <span className="inline-flex items-center gap-2">
      <span className="text-caption text-fg-secondary">{props.label}</span>
      <Choice {...props} />
    </span>
  );
}
