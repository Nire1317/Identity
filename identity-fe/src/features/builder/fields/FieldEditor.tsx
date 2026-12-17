import type { FieldDef } from '@profileforge/shared';
import {
  ColorInput,
  Field,
  Input,
  RangeInput,
  Select,
  Switch,
  Textarea,
} from '../../../components/ui/Inputs';
import { EmojiInput, EmojiTextarea } from '../../../components/ui/EmojiInput';
import { cn } from '../../../lib/cn';
import { ObjectListEditor } from './ObjectListEditor';
import { StringListEditor } from './StringListEditor';

export interface FieldEditorProps {
  field: FieldDef;
  value: unknown;
  onChange: (next: unknown) => void;
  idPrefix: string;
}

export function stringValue(value: unknown): string {
  return typeof value === 'string'
    ? value
    : value === undefined || value === null
      ? ''
      : String(value);
}

export function numberValue(value: unknown, fallback = 0): number {
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function FieldEditor({ field, value, onChange, idPrefix }: FieldEditorProps) {
  const id = `${idPrefix}-${field.key}`;

  switch (field.type) {
    case 'text':
      return (
        <Field label={field.label} hint={field.help} htmlFor={id}>
          {field.emoji === false ? (
            <Input
              id={id}
              value={stringValue(value)}
              placeholder={field.placeholder}
              onChange={(event) => onChange(event.target.value)}
            />
          ) : (
            <EmojiInput
              id={id}
              value={stringValue(value)}
              placeholder={field.placeholder}
              onValueChange={onChange}
            />
          )}
        </Field>
      );

    case 'textarea':
      return (
        <Field label={field.label} hint={field.help} htmlFor={id}>
          {field.emoji === false ? (
            <Textarea
              id={id}
              value={stringValue(value)}
              placeholder={field.placeholder}
              onChange={(event) => onChange(event.target.value)}
            />
          ) : (
            <EmojiTextarea
              id={id}
              value={stringValue(value)}
              placeholder={field.placeholder}
              onValueChange={onChange}
            />
          )}
        </Field>
      );

    case 'color':
      return (
        <ColorInput
          label={field.label}
          hint={field.help}
          value={stringValue(value) || '#111111'}
          onChange={onChange}
        />
      );

    case 'select':
      return (
        <Field label={field.label} hint={field.help} htmlFor={id}>
          <Select
            id={id}
            value={stringValue(value)}
            onChange={(event) => onChange(event.target.value)}
          >
            {field.options?.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </Field>
      );

    case 'toggle':
      return (
        <Switch
          label={field.label}
          description={field.help}
          checked={Boolean(value)}
          onChange={onChange}
        />
      );

    case 'range':
      return (
        <RangeInput
          label={field.label}
          value={numberValue(value, field.min ?? 0)}
          min={field.min}
          max={field.max}
          step={field.step}
          onChange={onChange}
        />
      );

    case 'number':
      return (
        <Field label={field.label} hint={field.help} htmlFor={id}>
          <Input
            id={id}
            type="number"
            value={numberValue(value)}
            min={field.min}
            max={field.max}
            step={field.step}
            onChange={(event) => onChange(Number(event.target.value))}
          />
        </Field>
      );

    case 'stringList':
      return (
        <StringListEditor
          field={field}
          value={Array.isArray(value) ? value.map(stringValue) : []}
          onChange={onChange}
        />
      );

    case 'checkboxGroup': {
      const selected = Array.isArray(value) ? value.map(stringValue) : [];
      return (
        <Field label={field.label} hint={field.help}>
          <div className="flex flex-wrap gap-1.5">
            {field.options?.map((option) => {
              const active = selected.includes(option.value);
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    onChange(
                      active
                        ? selected.filter((entry) => entry !== option.value)
                        : [...selected, option.value],
                    )
                  }
                  className={cn(
                    'inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs transition-colors',
                    active
                      ? 'border-ink bg-ink text-canvas'
                      : 'border-line text-muted hover:border-line-strong hover:text-ink',
                  )}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </Field>
      );
    }

    case 'objectList':
      return (
        <ObjectListEditor
          field={field}
          value={Array.isArray(value) ? (value as Array<Record<string, unknown>>) : []}
          onChange={onChange}
          idPrefix={idPrefix}
        />
      );

    default:
      return null;
  }
}
