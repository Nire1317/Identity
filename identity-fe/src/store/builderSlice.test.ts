import { describe, expect, it } from 'vitest';
import { createProjectConfig } from '@profileforge/component-library';
import type { ProjectConfig, Section } from '@profileforge/shared';
import {
  addSection,
  builderReducer,
  duplicateSectionAction,
  loadProject,
  moveSection,
  redo,
  removeSection,
  saveProject,
  selectCanRedo,
  selectCanUndo,
  selectIsDirty,
  setSectionVisible,
  setTitle,
  undo,
  updateSectionField,
} from './builderSlice';
import type { RootState } from './index';

type BuilderState = ReturnType<typeof builderReducer>;

function loadedState(): BuilderState {
  const config = createProjectConfig('Test profile');
  const action = loadProject.fulfilled(
    {
      id: '11111111-1111-4111-8111-111111111111',
      title: config.title,
      config,
      publishStatus: 'draft',
      publishedAt: null,
      publishedRepo: null,
      publishedPath: null,
      publishedUrl: null,
      templateSlug: null,
      sectionCount: config.sections.length,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    'request-id',
    '11111111-1111-4111-8111-111111111111',
  );
  return builderReducer(undefined, action);
}

function withConfig(state: BuilderState): ProjectConfig {
  if (!state.config) throw new Error('config missing');
  return state.config;
}

function sectionOfType(config: ProjectConfig, type: Section['type']): Section {
  const section = config.sections.find((entry) => entry.type === type);
  if (!section) throw new Error(`No ${type} section`);
  return section;
}

function rootWith(state: BuilderState): RootState {
  return { builder: state } as unknown as RootState;
}

describe('builderSlice', () => {
  it('starts clean after a project loads', () => {
    const state = loadedState();
    expect(state.loadStatus).toBe('ready');
    expect(state.config?.sections.length).toBeGreaterThan(0);
    expect(state.revision).toBe(state.savedRevision);
  });

  it('marks edits dirty and coalesces typing into one undo step', () => {
    let state = loadedState();
    const about = sectionOfType(withConfig(state), 'about');

    for (const value of ['H', 'Hi', 'Hi!']) {
      state = builderReducer(
        state,
        updateSectionField({ sectionId: about.id, key: 'heading', value }),
      );
    }

    expect(withConfig(state).sections.find((s) => s.id === about.id)?.props).toMatchObject({
      heading: 'Hi!',
    });
    expect(state.past.length).toBe(1);
    expect(state.revision).toBeGreaterThan(state.savedRevision);

    const undone = builderReducer(state, undo());
    expect(withConfig(undone).sections.find((s) => s.id === about.id)?.props).toMatchObject({
      heading: 'About Me',
    });
    const redone = builderReducer(undone, redo());
    expect(withConfig(redone).sections.find((s) => s.id === about.id)?.props).toMatchObject({
      heading: 'Hi!',
    });
  });

  it('adds, reorders, duplicates and removes sections', () => {
    let state = loadedState();
    const initialCount = withConfig(state).sections.length;

    state = builderReducer(state, addSection('intro'));
    expect(withConfig(state).sections.length).toBe(initialCount + 1);
    const added = sectionOfType(withConfig(state), 'intro');

    state = builderReducer(state, duplicateSectionAction(added.id));
    const intros = withConfig(state).sections.filter((s) => s.type === 'intro');
    expect(intros).toHaveLength(2);
    expect(intros[0]?.id).not.toBe(intros[1]?.id);

    const from = withConfig(state).sections.findIndex((s) => s.id === added.id);
    state = builderReducer(state, moveSection({ from, to: 0 }));
    expect(withConfig(state).sections[0]?.id).toBe(added.id);

    state = builderReducer(state, removeSection(added.id));
    expect(withConfig(state).sections.some((s) => s.id === added.id)).toBe(false);
  });

  it('toggles visibility without deleting content', () => {
    let state = loadedState();
    const contact = sectionOfType(withConfig(state), 'contact');

    state = builderReducer(state, setSectionVisible({ sectionId: contact.id, visible: false }));
    const hidden = withConfig(state).sections.find((s) => s.id === contact.id);
    expect(hidden?.visible).toBe(false);
    expect(hidden?.props).toEqual(contact.props);
  });

  it('keeps dirty state when edits happen during a save', () => {
    let state = loadedState();
    const hero = sectionOfType(withConfig(state), 'hero');
    state = builderReducer(
      state,
      updateSectionField({ sectionId: hero.id, key: 'headline', value: 'Edited' }),
    );

    state = builderReducer(state, saveProject.pending('req', undefined));
    expect(state.saveStatus).toBe('saving');

    // A second edit lands while the request is in flight.
    state = builderReducer(
      state,
      updateSectionField({ sectionId: hero.id, key: 'headline', value: 'Edited again' }),
    );

    state = builderReducer(
      state,
      saveProject.fulfilled(
        {
          project: {
            id: '11111111-1111-4111-8111-111111111111',
            title: 'Test profile',
            config: withConfig(state),
            publishStatus: 'draft',
            publishedAt: null,
            publishedRepo: null,
            publishedPath: null,
            publishedUrl: null,
            templateSlug: null,
            sectionCount: 8,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
        },
        'req',
        undefined,
      ),
    );

    expect(selectIsDirty(rootWith(state))).toBe(true);
    expect(state.saveStatus).toBe('idle');
  });

  it('updates the title and exposes undo/redo availability', () => {
    let state = loadedState();
    expect(selectCanUndo(rootWith(state))).toBe(false);

    state = builderReducer(state, setTitle('Renamed'));
    expect(state.config?.title).toBe('Renamed');
    expect(selectCanUndo(rootWith(state))).toBe(true);
    expect(selectCanRedo(rootWith(state))).toBe(false);

    state = builderReducer(state, undo());
    expect(state.config?.title).toBe('Test profile');
    expect(selectCanRedo(rootWith(state))).toBe(true);
  });
});
