import { ArrowDown, ArrowUp, Plus, X } from 'lucide-react';
import type { FieldDef } from '@profileforge/shared';
import { cn } from '../../../lib/cn';
import { Button } from '../../../components/ui/Button';
import { Field, Input } from '../../../components/ui/Inputs';

const itemAction =
  'grid size-7 place-items-center rounded text-muted transition-colors hover:bg-wash hover:text-ink disabled:pointer-events-none disabled:opacity-30';

export function StringListEditor({
  field,
  value,
  onChange,
}: {
  field: FieldDef;
  value: string[];
  onChange: (next: string[]) => void;
}) {
  const update = (index: number, next: string) => {
    onChange(value.map((entry, i) => (i === index ? next : entry)));
  };

  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= value.length) return;
    const next = [...value];
    const [item] = next.splice(index, 1);
    if (item === undefined) return;
    next.splice(target, 0, item);
    onChange(next);
  };

  return (
    <Field label={field.label} hint={field.help}>
      <div className="space-y-1.5">
        {value.length === 0 && (
          <p className="rounded-md border border-dashed border-line-strong px-3 py-2 text-center text-xs text-muted">
            No entries yet.
          </p>
        )}
        {value.map((entry, index) => (
          <div key={index} className="group flex items-center gap-1">
            <Input
              value={entry}
              placeholder={field.placeholder}
              onChange={(event) => update(index, event.target.value)}
              aria-label={`${field.label} item ${index + 1}`}
            />
            <div className="flex shrink-0 items-center">
              <div className="flex items-center opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100">
                <button
                  type="button"
                  onClick={() => move(index, -1)}
                  disabled={index === 0}
                  className={itemAction}
                  aria-label="Move up"
                >
                  <ArrowUp className="size-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => move(index, 1)}
                  disabled={index === value.length - 1}
                  className={itemAction}
                  aria-label="Move down"
                >
                  <ArrowDown className="size-3.5" />
                </button>
              </div>
              <button
                type="button"
                onClick={() => onChange(value.filter((_, i) => i !== index))}
                className={cn(itemAction, 'hover:text-danger')}
                aria-label="Remove item"
              >
                <X className="size-3.5" />
              </button>
            </div>
          </div>
        ))}
        <Button
          size="sm"
          variant="secondary"
          icon={<Plus className="size-3.5" />}
          onClick={() => onChange([...value, ''])}
          className="w-full border-dashed"
        >
          Add item
        </Button>
      </div>
    </Field>
  );
}
