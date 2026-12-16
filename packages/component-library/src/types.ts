import {
  escapeMarkdown,
  type FieldDef,
  type SectionMeta,
  type SectionPropsMap,
  type SectionType,
} from '@profileforge/shared';
import type { RenderContext } from './markdown';

export interface SectionDefinition<K extends SectionType = SectionType> {
  meta: SectionMeta;
  fields: FieldDef[];
  defaultProps: SectionPropsMap[K];
  render: (props: SectionPropsMap[K], ctx: RenderContext) => string;
}

export type SectionDefinitionMap = { [K in SectionType]: SectionDefinition<K> };

/** Label used by the property panel for list items. */
export function itemLabel(item: Record<string, unknown>, key = 'name'): string {
  const value = item[key];
  return typeof value === 'string' && value.trim() ? value.trim() : 'Untitled';
}

export function fieldLabel(field: FieldDef): string {
  return field.label || field.key;
}

export function describeSection(meta: SectionMeta): string {
  return `${meta.name} — ${meta.description}`;
}

export function escapeLabel(value: string): string {
  return escapeMarkdown(value);
}
