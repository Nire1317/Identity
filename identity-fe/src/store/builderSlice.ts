import { createAsyncThunk, createSlice, current, type PayloadAction } from '@reduxjs/toolkit';
import {
  MAX_SECTIONS,
  type ProjectConfig,
  type ProjectDTO,
  type Section,
  type SectionType,
  type Theme,
} from '@profileforge/shared';
import {
  cloneConfig,
  createSection,
  duplicateSection as cloneSection,
} from '@profileforge/component-library';
import { api, errorMessage, type ProjectUpdateResponse } from '../lib/api';
import type { RootState } from './index';

export type BuilderPanel = 'section' | 'theme';

interface BuilderState {
  projectId: string | null;
  config: ProjectConfig | null;
  past: ProjectConfig[];
  future: ProjectConfig[];
  selectedSectionId: string | null;
  panel: BuilderPanel;
  loadStatus: 'idle' | 'loading' | 'ready' | 'error';
  loadError: string | null;
  revision: number;
  savedRevision: number;
  savingRevision: number | null;
  saveStatus: 'idle' | 'saving' | 'error';
  saveError: string | null;
  lastSavedAt: string | null;
  /** Coalesces bursts of typing into a single undo step. */
  mergeKey: string | null;
  lastMergeAt: number;
}

const initialState: BuilderState = {
  projectId: null,
  config: null,
  past: [],
  future: [],
  selectedSectionId: null,
  panel: 'section',
  loadStatus: 'idle',
  loadError: null,
  revision: 0,
  savedRevision: 0,
  savingRevision: null,
  saveStatus: 'idle',
  saveError: null,
  lastSavedAt: null,
  mergeKey: null,
  lastMergeAt: 0,
};

const HISTORY_LIMIT = 60;
const MERGE_WINDOW_MS = 900;

/**
 * Applies a new config and records history. The *previous* config is captured before the
 * replacement, so undo always restores the value the user actually saw.
 */
function commit(state: BuilderState, next: ProjectConfig, mergeKey: string | null): void {
  if (!state.config) return;

  state.revision += 1;
  state.saveError = null;
  if (state.saveStatus === 'error') state.saveStatus = 'idle';

  const now = Date.now();
  const canMerge =
    mergeKey !== null && state.mergeKey === mergeKey && now - state.lastMergeAt < MERGE_WINDOW_MS;
  if (!canMerge) {
    state.past.push(state.config);
    if (state.past.length > HISTORY_LIMIT) state.past.shift();
    state.future = [];
  }
  state.mergeKey = mergeKey;
  state.lastMergeAt = now;
  state.config = next;
}

function withSections(config: ProjectConfig, sections: Section[]): ProjectConfig {
  return { ...config, sections };
}

/** Shallow-merges a field patch into a section while keeping the discriminated union. */
function patchSection(
  config: ProjectConfig,
  sectionId: string,
  patch: Record<string, unknown>,
): ProjectConfig {
  return withSections(
    config,
    config.sections.map((section) =>
      section.id === sectionId
        ? ({ ...section, props: { ...section.props, ...patch } } as Section)
        : section,
    ),
  );
}

export const loadProject = createAsyncThunk<ProjectDTO, string, { rejectValue: string }>(
  'builder/load',
  async (projectId, { rejectWithValue }) => {
    try {
      const response = await api.getProject(projectId);
      return response.project;
    } catch (error) {
      return rejectWithValue(errorMessage(error));
    }
  },
);

export const saveProject = createAsyncThunk<
  ProjectUpdateResponse,
  { snapshot?: boolean } | void,
  { state: RootState; rejectValue: string }
>('builder/save', async (arg, { getState, rejectWithValue }) => {
  const { projectId, config } = getState().builder;
  if (!projectId || !config) return rejectWithValue('Nothing to save yet.');
  try {
    return await api.updateProject(projectId, {
      config,
      title: config.title,
      snapshot: arg?.snapshot ?? false,
    });
  } catch (error) {
    return rejectWithValue(errorMessage(error));
  }
});

const builderSlice = createSlice({
  name: 'builder',
  initialState,
  reducers: {
    resetBuilder() {
      return initialState;
    },
    selectSection(state, action: PayloadAction<string | null>) {
      state.selectedSectionId = action.payload;
      if (action.payload) state.panel = 'section';
    },
    setPanel(state, action: PayloadAction<BuilderPanel>) {
      state.panel = action.payload;
    },
    setTitle(state, action: PayloadAction<string>) {
      if (!state.config) return;
      commit(state, { ...state.config, title: action.payload }, 'title');
    },
    setTheme(state, action: PayloadAction<Partial<Theme>>) {
      if (!state.config) return;
      commit(
        state,
        { ...state.config, theme: { ...state.config.theme, ...action.payload } },
        'theme',
      );
    },
    updateSectionField(
      state,
      action: PayloadAction<{ sectionId: string; key: string; value: unknown }>,
    ) {
      const { sectionId, key, value } = action.payload;
      if (!state.config) return;
      commit(state, patchSection(state.config, sectionId, { [key]: value }), `${sectionId}:${key}`);
    },
    setSectionVisible(state, action: PayloadAction<{ sectionId: string; visible: boolean }>) {
      if (!state.config) return;
      commit(
        state,
        withSections(
          state.config,
          state.config.sections.map((section) =>
            section.id === action.payload.sectionId
              ? { ...section, visible: action.payload.visible }
              : section,
          ),
        ),
        null,
      );
    },
    moveSection(state, action: PayloadAction<{ from: number; to: number }>) {
      if (!state.config) return;
      const { from, to } = action.payload;
      const sections = state.config.sections;
      if (from === to || from < 0 || to < 0 || from >= sections.length || to >= sections.length) {
        return;
      }
      const next = [...sections];
      const [moved] = next.splice(from, 1);
      if (!moved) return;
      next.splice(to, 0, moved);
      commit(state, withSections(state.config, next), null);
    },
    addSection(state, action: PayloadAction<SectionType>) {
      if (!state.config || state.config.sections.length >= MAX_SECTIONS) return;
      const section = createSection(action.payload);
      const selectedIndex = state.config.sections.findIndex(
        (entry) => entry.id === state.selectedSectionId,
      );
      const next = [...state.config.sections];
      next.splice(selectedIndex === -1 ? next.length : selectedIndex + 1, 0, section);
      commit(state, withSections(state.config, next), null);
      state.selectedSectionId = section.id;
      state.panel = 'section';
    },
    duplicateSectionAction(state, action: PayloadAction<string>) {
      if (!state.config || state.config.sections.length >= MAX_SECTIONS) return;
      const index = state.config.sections.findIndex((entry) => entry.id === action.payload);
      const original = state.config.sections[index];
      if (!original) return;
      // `current` unwraps the Immer draft so structuredClone can copy it.
      const copy = cloneSection(current(original));
      const next = [...state.config.sections];
      next.splice(index + 1, 0, copy);
      commit(state, withSections(state.config, next), null);
      state.selectedSectionId = copy.id;
      state.panel = 'section';
    },
    removeSection(state, action: PayloadAction<string>) {
      if (!state.config) return;
      const next = withSections(
        state.config,
        state.config.sections.filter((section) => section.id !== action.payload),
      );
      commit(state, next, null);
      if (state.selectedSectionId === action.payload) {
        state.selectedSectionId = next.sections[0]?.id ?? null;
      }
    },
    undo(state) {
      const previous = state.past.pop();
      if (!previous || !state.config) return;
      state.future.unshift(state.config);
      if (state.future.length > HISTORY_LIMIT) state.future.pop();
      state.config = current(previous);
      state.revision += 1;
      state.mergeKey = null;
      if (!state.config.sections.some((section) => section.id === state.selectedSectionId)) {
        state.selectedSectionId = state.config.sections[0]?.id ?? null;
      }
    },
    redo(state) {
      const next = state.future.shift();
      if (!next || !state.config) return;
      state.past.push(state.config);
      if (state.past.length > HISTORY_LIMIT) state.past.shift();
      state.config = current(next);
      state.revision += 1;
      state.mergeKey = null;
      if (!state.config.sections.some((section) => section.id === state.selectedSectionId)) {
        state.selectedSectionId = state.config.sections[0]?.id ?? null;
      }
    },
    applyServerConfig(state, action: PayloadAction<ProjectConfig>) {
      if (!state.config) return;
      state.config = cloneConfig(action.payload);
      state.revision += 1;
      state.mergeKey = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loadProject.pending, (state) => {
        state.loadStatus = 'loading';
        state.loadError = null;
      })
      .addCase(loadProject.fulfilled, (state, action) => {
        state.loadStatus = 'ready';
        state.projectId = action.payload.id;
        state.config = cloneConfig(action.payload.config);
        state.selectedSectionId = action.payload.config.sections[0]?.id ?? null;
        state.past = [];
        state.future = [];
        state.revision = 0;
        state.savedRevision = 0;
        state.savingRevision = null;
        state.saveStatus = 'idle';
        state.saveError = null;
        state.lastSavedAt = action.payload.updatedAt;
        state.panel = 'section';
      })
      .addCase(loadProject.rejected, (state, action) => {
        state.loadStatus = 'error';
        state.loadError = (action.payload as string | undefined) ?? 'Could not load this project.';
      })
      .addCase(saveProject.pending, (state) => {
        state.saveStatus = 'saving';
        state.saveError = null;
        state.savingRevision = state.revision;
      })
      .addCase(saveProject.fulfilled, (state, action) => {
        const savedRevision = state.savingRevision ?? state.revision;
        state.savedRevision = savedRevision;
        state.savingRevision = null;
        state.saveStatus = 'idle';
        state.lastSavedAt = action.payload.project.updatedAt;
        if (state.revision === savedRevision) {
          state.saveError = null;
        }
      })
      .addCase(saveProject.rejected, (state, action) => {
        state.savingRevision = null;
        state.saveStatus = 'error';
        state.saveError = (action.payload as string | undefined) ?? 'Could not save this project.';
      });
  },
});

export const {
  resetBuilder,
  selectSection,
  setPanel,
  setTitle,
  setTheme,
  updateSectionField,
  setSectionVisible,
  moveSection,
  addSection,
  duplicateSectionAction,
  removeSection,
  undo,
  redo,
  applyServerConfig,
} = builderSlice.actions;

export const builderReducer = builderSlice.reducer;

export const selectBuilder = (state: RootState): BuilderState => state.builder;
export const selectConfig = (state: RootState): ProjectConfig | null => state.builder.config;
export const selectSelectedSection = (state: RootState): Section | null => {
  const { config, selectedSectionId } = state.builder;
  return config?.sections.find((section) => section.id === selectedSectionId) ?? null;
};
export const selectIsDirty = (state: RootState): boolean =>
  state.builder.revision !== state.builder.savedRevision;
export const selectCanUndo = (state: RootState): boolean => state.builder.past.length > 0;
export const selectCanRedo = (state: RootState): boolean => state.builder.future.length > 0;
