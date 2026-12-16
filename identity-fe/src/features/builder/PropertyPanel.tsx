import { useMemo } from 'react';
import { ChevronDown, ChevronUp, Copy, Eye, EyeOff, MousePointerClick, Trash2 } from 'lucide-react';
import { getSectionDefinition } from '@profileforge/component-library';
import { DEFAULT_THEME, FONT_STACKS, type FontFamily, type Section } from '@profileforge/shared';
import { cn } from '../../lib/cn';
import { sectionIcon } from '../../lib/icons';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { pushToast } from '../../store/toastSlice';
import {
  duplicateSectionAction,
  removeSection,
  selectSection,
  setPanel,
  setSectionVisible,
  setTheme,
  setTitle,
  updateSectionField,
  type BuilderPanel,
} from '../../store/builderSlice';
import { Button } from '../../components/ui/Button';
import { Alert } from '../../components/ui/Feedback';
import { ColorInput, Field, Input, Select, Switch } from '../../components/ui/Inputs';
import { FieldEditor } from './fields/FieldEditor';
import { matchPreset, ThemePresetGrid, type ThemePreset } from './ThemePanel';

/** Stable empty list so the selector doesn't return a new array on every render. */
const EMPTY_SECTIONS: Section[] = [];

const TABS: Array<{ id: BuilderPanel; label: string }> = [
  { id: 'section', label: 'Section' },
  { id: 'theme', label: 'README theme' },
];

function PanelTabs() {
  const panel = useAppSelector((state) => state.builder.panel);
  const dispatch = useAppDispatch();

  return (
    <div role="tablist" aria-label="Editor" className="flex gap-4 px-4">
      {TABS.map((tab) => (
        <button
          key={tab.id}
          type="button"
          role="tab"
          aria-selected={panel === tab.id}
          onClick={() => dispatch(setPanel(tab.id))}
          className={cn(
            '-mb-px border-b-2 py-3 text-sm transition-colors',
            panel === tab.id
              ? 'border-ink font-medium text-ink'
              : 'border-transparent text-muted hover:text-ink',
          )}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}

function SectionEditor() {
  const sections = useAppSelector((state) => state.builder.config?.sections ?? EMPTY_SECTIONS);
  const selectedId = useAppSelector((state) => state.builder.selectedSectionId);
  const dispatch = useAppDispatch();
  const index = sections.findIndex((section) => section.id === selectedId);
  const selected = index === -1 ? undefined : sections[index];

  if (!selected) {
    const first = sections[0];
    return (
      <div className="pf-page flex flex-col items-center px-2 py-14 text-center">
        <span className="grid size-10 place-items-center rounded-xl border border-line text-muted">
          <MousePointerClick className="size-4" aria-hidden />
        </span>
        <p className="mt-4 text-sm font-medium text-ink">No section selected</p>
        <p className="mx-auto mt-1 max-w-[16rem] text-sm text-muted">
          Choose a section in the outline or click one in the preview to edit it.
        </p>
        {first && (
          <Button
            size="sm"
            variant="secondary"
            className="mt-5"
            onClick={() => dispatch(selectSection(first.id))}
          >
            Edit the first section
          </Button>
        )}
      </div>
    );
  }

  const definition = getSectionDefinition(selected.type);
  const Icon = sectionIcon(definition.meta.icon);
  const props = selected.props as unknown as Record<string, unknown>;
  const previous = sections[index - 1];
  const next = sections[index + 1];

  const remove = () => {
    dispatch(removeSection(selected.id));
    dispatch(
      pushToast({
        message: `${definition.meta.name} deleted.`,
        detail: 'Press Ctrl+Z to undo.',
        tone: 'info',
      }),
    );
  };

  return (
    <div className="pf-page space-y-5">
      <div className="flex items-center justify-between gap-2">
        <p className="font-mono text-2xs tabular-nums text-faint">
          Section {String(index + 1).padStart(2, '0')} of {String(sections.length).padStart(2, '0')}
        </p>
        <div className="-mr-1.5 flex items-center">
          <Button
            variant="ghost"
            size="icon-sm"
            disabled={!previous}
            onClick={() => previous && dispatch(selectSection(previous.id))}
            aria-label="Previous section"
            title="Previous section (Alt+↑)"
          >
            <ChevronUp className="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            disabled={!next}
            onClick={() => next && dispatch(selectSection(next.id))}
            aria-label="Next section"
            title="Next section (Alt+↓)"
          >
            <ChevronDown className="size-4" />
          </Button>
        </div>
      </div>

      <div className="flex items-start gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-lg border border-line bg-subtle text-ink">
          <Icon className="size-4" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-base font-semibold text-ink">{definition.meta.name}</h2>
          <p className="mt-0.5 text-xs text-muted">{definition.meta.description}</p>
        </div>
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={() =>
            dispatch(setSectionVisible({ sectionId: selected.id, visible: !selected.visible }))
          }
          aria-pressed={!selected.visible}
          aria-label={selected.visible ? 'Hide section from README' : 'Show section in README'}
          title={selected.visible ? 'Hide from README' : 'Show in README'}
          className="-mr-1.5"
        >
          {selected.visible ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
        </Button>
      </div>

      {!selected.visible && (
        <Alert>This section is hidden and won’t appear in the generated README.</Alert>
      )}

      <div className="space-y-4">
        {definition.fields.map((field) => (
          <FieldEditor
            key={field.key}
            field={field}
            value={props[field.key]}
            onChange={(next) =>
              dispatch(updateSectionField({ sectionId: selected.id, key: field.key, value: next }))
            }
            idPrefix={`${selected.type}-${selected.id}`}
          />
        ))}
      </div>

      <div className="flex gap-2 border-t border-line pt-4">
        <Button
          size="sm"
          variant="secondary"
          className="flex-1"
          icon={<Copy className="size-3.5" />}
          onClick={() => dispatch(duplicateSectionAction(selected.id))}
        >
          Duplicate
        </Button>
        <Button
          size="sm"
          variant="secondary"
          className="flex-1 hover:text-danger"
          icon={<Trash2 className="size-3.5" />}
          onClick={remove}
        >
          Delete
        </Button>
      </div>
    </div>
  );
}

function ThemeEditor() {
  const config = useAppSelector((state) => state.builder.config);
  const dispatch = useAppDispatch();
  const activePreset = useMemo(() => (config ? matchPreset(config.theme) : null), [config]);

  if (!config) return null;

  const applyPreset = (preset: ThemePreset) => {
    dispatch(setTheme({ ...preset.theme }));
  };

  return (
    <div className="space-y-6">
      <p className="text-xs text-muted">
        These colours and the font are used for the generated banner and divider images in your
        README. They don’t change how the app looks.
      </p>

      <div className="space-y-2">
        <h3 className="pf-label">Presets</h3>
        <ThemePresetGrid activePresetId={activePreset} onApply={applyPreset} />
      </div>

      <div className="space-y-4 border-t border-line pt-5">
        <h3 className="pf-label">Colours</h3>
        <ColorInput
          label="Accent"
          value={config.theme.accent}
          onChange={(accent) => dispatch(setTheme({ accent }))}
        />
        <ColorInput
          label="Secondary accent"
          value={config.theme.accentSecondary}
          onChange={(accentSecondary) => dispatch(setTheme({ accentSecondary }))}
        />
        <ColorInput
          label="Background"
          value={config.theme.background}
          onChange={(background) => dispatch(setTheme({ background }))}
        />
        <ColorInput
          label="Surface"
          value={config.theme.surface}
          onChange={(surface) => dispatch(setTheme({ surface }))}
        />
        <ColorInput
          label="Text"
          value={config.theme.text}
          onChange={(text) => dispatch(setTheme({ text }))}
        />
        <ColorInput
          label="Muted text"
          value={config.theme.muted}
          onChange={(muted) => dispatch(setTheme({ muted }))}
        />
      </div>

      <div className="space-y-4 border-t border-line pt-5">
        <h3 className="pf-label">Typography &amp; artwork</h3>
        <Field label="Font family" htmlFor="readme-font">
          <Select
            id="readme-font"
            value={config.theme.font}
            onChange={(event) => dispatch(setTheme({ font: event.target.value as FontFamily }))}
          >
            {Object.keys(FONT_STACKS).map((font) => (
              <option key={font} value={font}>
                {font === 'sans'
                  ? 'Sans (Inter)'
                  : font === 'serif'
                    ? 'Serif (Georgia)'
                    : 'Mono (JetBrains)'}
              </option>
            ))}
          </Select>
        </Field>

        <Switch
          label="Light artwork"
          description="Generate banners and dividers with a light palette."
          checked={config.theme.mode === 'light'}
          onChange={(next) =>
            dispatch(
              setTheme(
                next
                  ? {
                      mode: 'light',
                      background: '#FFFFFF',
                      surface: '#F8FAFC',
                      text: '#0F172A',
                      muted: '#475569',
                    }
                  : {
                      ...DEFAULT_THEME,
                      accent: config.theme.accent,
                      accentSecondary: config.theme.accentSecondary,
                    },
              ),
            )
          }
        />
      </div>

      <div className="border-t border-line pt-5">
        <Field
          label="Project name"
          htmlFor="project-title"
          hint="Shown in your project list. It isn’t part of the README."
        >
          <Input
            id="project-title"
            value={config.title}
            maxLength={120}
            onChange={(event) => dispatch(setTitle(event.target.value))}
          />
        </Field>
      </div>
    </div>
  );
}

export function PropertyPanel() {
  const panel = useAppSelector((state) => state.builder.panel);
  const selectedId = useAppSelector((state) => state.builder.selectedSectionId);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="shrink-0 border-b border-line">
        <PanelTabs />
      </div>
      <div className="pf-scroll min-h-0 flex-1 overflow-y-auto p-4" role="tabpanel">
        {panel === 'section' ? <SectionEditor key={selectedId ?? 'none'} /> : <ThemeEditor />}
      </div>
    </div>
  );
}
