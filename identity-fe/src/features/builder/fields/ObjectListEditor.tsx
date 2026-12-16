import { useState } from 'react';
import { ArrowDown, ArrowUp, ChevronRight, Plus, Trash2 } from 'lucide-react';
import type { FieldDef } from '@profileforge/shared';
import { Button } from '../../../components/ui/Button';
import { Field } from '../../../components/ui/Inputs';
import { cn } from '../../../lib/cn';
import { FieldEditor } from './FieldEditor';

export function defaultValueForField(field: FieldDef): unknown {
  switch (field.type) {
    case 'toggle':
      return false;
    case 'number':
    case 'range':
      return field.min ?? 0;
    case 'stringList':
    case 'checkboxGroup':
    case 'objectList':
      return [];
    case 'select':
      return field.options?.[0]?.value ?? '';
    case 'color':
      return '#6366F1';
    default:
      return '';
  }
}

export function createEmptyItem(fields: FieldDef[]): Record<string, unknown> {
  return Object.fromEntries(fields.map((field) => [field.key, defaultValueForField(field)]));
}

const itemAction =
  'grid size-7 place-items-center rounded text-muted transition-colors hover:bg-wash hover:text-ink disabled:pointer-events-none disabled:opacity-30';

export function ObjectListEditor({
  field,
  value,
  onChange,
  idPrefix,
}: {
  field: FieldDef;
  value: Array<Record<string, unknown>>;
  onChange: (next: Array<Record<string, unknown>>) => void;
  idPrefix: string;
}) {
  const [collapsed, setCollapsed] = useState<Set<number>>(new Set());
  const itemFields = field.itemFields ?? [];

  const updateItem = (index: number, key: string, next: unknown) => {
    onChange(value.map((item, i) => (i === index ? { ...item, [key]: next } : item)));
  };

  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= value.length) return;
    const next = [...value];
    const [item] = next.splice(index, 1);
    if (item === undefined) return;
    next.splice(target, 0, item);
    onChange(next);
    setCollapsed(new Set());
  };

  const remove = (index: number) => {
    onChange(value.filter((_, i) => i !== index));
    setCollapsed(new Set());
  };

  const toggle = (index: number) => {
    setCollapsed((currentSet) => {
      const next = new Set(currentSet);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  };

  const titleFor = (item: Record<string, unknown>, index: number): string => {
    const raw = item[field.itemLabelKey ?? 'name'];
    const label = typeof raw === 'string' ? raw.trim() : '';
    return label || `${field.label} ${index + 1}`;
  };

  return (
    <Field label={field.label} hint={field.help}>
      <div className="space-y-2">
        {value.length === 0 && (
          <p className="rounded-md border border-dashed border-line-strong px-3 py-3 text-center text-xs text-muted">
            Nothing added yet.
          </p>
        )}

        {value.map((item, index) => {
          const isCollapsed = collapsed.has(index);
          const title = titleFor(item, index);
          return (
            <div key={index} className="rounded-md border border-line">
              <div className="flex items-center gap-1 py-1 pl-1 pr-1">
                <button
                  type="button"
                  onClick={() => toggle(index)}
                  className="flex min-w-0 flex-1 items-center gap-1.5 rounded px-1 py-1 text-left hover:bg-subtle"
                  aria-expanded={!isCollapsed}
                >
                  <ChevronRight
                    className={cn(
                      'size-3.5 shrink-0 text-muted transition-transform',
                      !isCollapsed && 'rotate-90',
                    )}
                    aria-hidden
                  />
                  <span className="truncate text-sm font-medium text-ink">{title}</span>
                </button>
                <button
                  type="button"
                  onClick={() => move(index, -1)}
                  disabled={index === 0}
                  className={itemAction}
                  aria-label={`Move ${title} up`}
                >
                  <ArrowUp className="size-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => move(index, 1)}
                  disabled={index === value.length - 1}
                  className={itemAction}
                  aria-label={`Move ${title} down`}
                >
                  <ArrowDown className="size-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => remove(index)}
                  className={cn(itemAction, 'hover:text-danger')}
                  aria-label={`Remove ${title}`}
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>

              {!isCollapsed && (
                <div className="space-y-3 border-t border-line px-3 py-3">
                  {itemFields.map((itemField) => (
                    <FieldEditor
                      key={itemField.key}
                      field={itemField}
                      value={item[itemField.key]}
                      onChange={(next) => updateItem(index, itemField.key, next)}
                      idPrefix={`${idPrefix}-${field.key}-${index}`}
                    />
                  ))}
                </div>
              )}
            </div>
          );
        })}

        <Button
          size="sm"
          variant="secondary"
          icon={<Plus className="size-3.5" />}
          onClick={() => onChange([...value, createEmptyItem(itemFields)])}
          className="w-full border-dashed"
        >
          {field.addLabel ?? 'Add item'}
        </Button>
      </div>
    </Field>
  );
}
