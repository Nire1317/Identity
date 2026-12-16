import { useEffect, useMemo, useRef, useState } from 'react';
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { Modifier } from '@dnd-kit/core';
import { Copy, Eye, EyeOff, GripVertical, Trash2 } from 'lucide-react';
import type { Section } from '@profileforge/shared';
import { getSectionDefinition } from '@profileforge/component-library';
import { cn } from '../../lib/cn';
import { sectionIcon } from '../../lib/icons';

/** Sections only move up and down; locking the x axis keeps the drag steady. */
const restrictToVerticalAxis: Modifier = ({ transform }) => ({ ...transform, x: 0 });

const rowAction =
  'grid size-7 place-items-center rounded text-muted transition-colors hover:bg-wash hover:text-ink';

function SortableRow({
  section,
  index,
  selected,
  fresh,
  onSelect,
  onToggleVisible,
  onDuplicate,
  onRemove,
}: {
  section: Section;
  index: number;
  selected: boolean;
  /** Just added or duplicated: flashes once so the eye finds it. */
  fresh: boolean;
  onSelect: () => void;
  onToggleVisible: () => void;
  onDuplicate: () => void;
  onRemove: () => void;
}) {
  const definition = getSectionDefinition(section.type);
  const Icon = sectionIcon(definition.meta.icon);
  const name = definition.meta.name;
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: section.id,
  });
  const rowRef = useRef<HTMLLIElement | null>(null);

  useEffect(() => {
    if (!fresh) return;
    rowRef.current?.scrollIntoView({ block: 'nearest' });
  }, [fresh]);

  return (
    <li
      ref={(node) => {
        setNodeRef(node);
        rowRef.current = node;
      }}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        'group relative flex items-center rounded-md transition-[background-color,box-shadow]',
        selected ? 'bg-wash' : 'hover:bg-subtle',
        isDragging && 'z-10 bg-surface shadow-overlay ring-1 ring-line',
        fresh && 'pf-flash',
      )}
    >
      {selected && (
        <span className="absolute inset-y-1.5 left-0 w-0.5 rounded-full bg-ink" aria-hidden />
      )}
      <button
        type="button"
        {...attributes}
        {...listeners}
        className="grid h-9 w-6 shrink-0 cursor-grab touch-none place-items-center text-faint transition-colors hover:text-ink active:cursor-grabbing"
        aria-label={`Reorder ${name}. Use space to lift, arrow keys to move.`}
      >
        <GripVertical className="size-3.5" />
      </button>

      <button
        type="button"
        onClick={onSelect}
        aria-current={selected ? 'true' : undefined}
        className="flex min-w-0 flex-1 items-center gap-2 py-2 pr-1 text-left"
      >
        <Icon className={cn('size-4 shrink-0', selected ? 'text-ink' : 'text-muted')} aria-hidden />
        <span
          className={cn(
            'truncate text-sm',
            selected ? 'font-medium text-ink' : 'text-ink',
            !section.visible && 'text-faint',
          )}
        >
          {name}
        </span>
        {!section.visible && (
          <span
            className="shrink-0 rounded border border-line px-1 text-2xs text-faint"
            aria-hidden
          >
            Hidden
          </span>
        )}
        <span className="sr-only">
          , position {index + 1}
          {!section.visible && ', hidden'}
        </span>
      </button>

      <div className="flex shrink-0 items-center pr-1">
        <button
          type="button"
          onClick={onDuplicate}
          className={cn(
            rowAction,
            'opacity-0 focus-visible:opacity-100 group-hover:opacity-100 [@media(hover:none)]:hidden',
          )}
          aria-label={`Duplicate ${name}`}
          title="Duplicate"
        >
          <Copy className="size-3.5" />
        </button>
        <button
          type="button"
          onClick={onRemove}
          className={cn(
            rowAction,
            'hover:text-danger opacity-0 focus-visible:opacity-100 group-hover:opacity-100 [@media(hover:none)]:hidden',
          )}
          aria-label={`Delete ${name}`}
          title="Delete"
        >
          <Trash2 className="size-3.5" />
        </button>
        <button
          type="button"
          onClick={onToggleVisible}
          className={cn(rowAction, !section.visible && 'text-ink')}
          aria-label={section.visible ? `Hide ${name}` : `Show ${name}`}
          aria-pressed={!section.visible}
          title={section.visible ? 'Hide from README' : 'Show in README'}
        >
          {section.visible ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5" />}
        </button>
      </div>
    </li>
  );
}

export function SectionOutline({
  sections,
  selectedId,
  onSelect,
  onMove,
  onToggleVisible,
  onDuplicate,
  onRemove,
}: {
  sections: Section[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onMove: (from: number, to: number) => void;
  onToggleVisible: (section: Section) => void;
  onDuplicate: (id: string) => void;
  onRemove: (id: string) => void;
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const ids = useMemo(() => sections.map((section) => section.id), [sections]);

  // Ids seen on the previous render. Anything new since then was just added or duplicated
  // (the first render is the project loading, so nothing counts as new yet).
  const known = useRef<Set<string> | null>(null);
  const [fresh, setFresh] = useState<ReadonlySet<string>>(() => new Set());
  useEffect(() => {
    const previous = known.current;
    known.current = new Set(ids);
    if (!previous) return;
    const added = ids.filter((id) => !previous.has(id));
    if (added.length > 0) setFresh(new Set(added));
  }, [ids]);
  useEffect(() => {
    if (fresh.size === 0) return;
    const timer = window.setTimeout(() => setFresh(new Set()), 1200);
    return () => window.clearTimeout(timer);
  }, [fresh]);

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const from = ids.indexOf(String(active.id));
    const to = ids.indexOf(String(over.id));
    if (from === -1 || to === -1) return;
    onMove(from, to);
  };

  if (sections.length === 0) {
    return (
      <p className="rounded-md border border-dashed border-line-strong px-3 py-6 text-center text-sm text-muted">
        No sections yet. Add one to start your README.
      </p>
    );
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      modifiers={[restrictToVerticalAxis]}
      onDragEnd={handleDragEnd}
    >
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        <ol className="pf-stagger space-y-0.5" aria-label="README sections, in order">
          {sections.map((section, index) => (
            <SortableRow
              key={section.id}
              section={section}
              index={index}
              selected={section.id === selectedId}
              fresh={fresh.has(section.id)}
              onSelect={() => onSelect(section.id)}
              onToggleVisible={() => onToggleVisible(section)}
              onDuplicate={() => onDuplicate(section.id)}
              onRemove={() => onRemove(section.id)}
            />
          ))}
        </ol>
      </SortableContext>
    </DndContext>
  );
}
