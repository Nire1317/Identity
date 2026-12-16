import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import type { TemplateDTO } from '@profileforge/shared';
import { api, errorMessage } from '../lib/api';

interface CatalogState {
  templates: TemplateDTO[];
  status: 'idle' | 'loading' | 'ready' | 'error';
  error: string | null;
}

const initialState: CatalogState = {
  templates: [],
  status: 'idle',
  error: null,
};

export const loadTemplates = createAsyncThunk<TemplateDTO[], void, { rejectValue: string }>(
  'catalog/templates',
  async (_arg, { rejectWithValue }) => {
    try {
      const response = await api.listTemplates();
      return response.templates;
    } catch (error) {
      return rejectWithValue(errorMessage(error));
    }
  },
  {
    condition: (_arg, { getState }) => {
      const { catalog } = getState() as { catalog: CatalogState };
      return catalog.status !== 'loading';
    },
  },
);

const catalogSlice = createSlice({
  name: 'catalog',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(loadTemplates.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(loadTemplates.fulfilled, (state, action) => {
        state.status = 'ready';
        state.templates = action.payload;
      })
      .addCase(loadTemplates.rejected, (state, action) => {
        state.status = 'error';
        state.error = (action.payload as string | undefined) ?? 'Could not load templates.';
      });
  },
});

export const catalogReducer = catalogSlice.reducer;
