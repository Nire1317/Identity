import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { PublicUser, SessionDTO } from '@profileforge/shared';
import { api, errorMessage } from '../lib/api';

interface AuthState {
  status: 'idle' | 'loading' | 'ready' | 'error';
  user: PublicUser | null;
  githubOAuthConfigured: boolean;
  devAuthEnabled: boolean;
  error: string | null;
  signingIn: boolean;
}

const initialState: AuthState = {
  status: 'idle',
  user: null,
  githubOAuthConfigured: false,
  devAuthEnabled: false,
  error: null,
  signingIn: false,
};

function applySession(state: AuthState, session: SessionDTO): void {
  state.status = 'ready';
  state.user = session.user;
  state.githubOAuthConfigured = session.githubOAuthConfigured;
  state.devAuthEnabled = session.devAuthEnabled;
  state.error = null;
}

export const bootstrapSession = createAsyncThunk<SessionDTO>(
  'auth/bootstrap',
  async (_arg, { rejectWithValue }) => {
    try {
      return await api.getSession();
    } catch (error) {
      return rejectWithValue(errorMessage(error));
    }
  },
);

export const signInWithDev = createAsyncThunk<SessionDTO>(
  'auth/devSignIn',
  async (_arg, { rejectWithValue }) => {
    try {
      return await api.devLogin();
    } catch (error) {
      return rejectWithValue(errorMessage(error));
    }
  },
);

export const confirmGitHubConnection = createAsyncThunk<SessionDTO>(
  'auth/confirmGitHub',
  async (_arg, { rejectWithValue }) => {
    try {
      return await api.confirmGitHub();
    } catch (error) {
      return rejectWithValue(errorMessage(error));
    }
  },
);

export const signOut = createAsyncThunk<void>('auth/signOut', async () => {
  await api.logout();
});

export const disconnectGitHub = createAsyncThunk<PublicUser>(
  'auth/disconnectGitHub',
  async (_arg, { rejectWithValue }) => {
    try {
      const response = await api.disconnectGitHub();
      return response.user;
    } catch (error) {
      return rejectWithValue(errorMessage(error));
    }
  },
);

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    signedOut(state) {
      state.user = null;
      state.status = 'ready';
    },
    sessionExpired(state) {
      state.user = null;
      state.status = 'ready';
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(bootstrapSession.pending, (state) => {
        if (state.status === 'idle') state.status = 'loading';
      })
      .addCase(bootstrapSession.fulfilled, (state, action) => {
        applySession(state, action.payload);
      })
      .addCase(bootstrapSession.rejected, (state, action) => {
        state.status = 'error';
        state.error = (action.payload as string | undefined) ?? 'Could not reach the API.';
      })
      .addCase(signInWithDev.pending, (state) => {
        state.signingIn = true;
        state.error = null;
      })
      .addCase(signInWithDev.fulfilled, (state, action) => {
        state.signingIn = false;
        applySession(state, action.payload);
      })
      .addCase(signInWithDev.rejected, (state, action) => {
        state.signingIn = false;
        state.error = (action.payload as string | undefined) ?? 'Sign-in failed.';
      })
      .addCase(confirmGitHubConnection.fulfilled, (state, action) => {
        applySession(state, action.payload);
      })
      .addCase(signOut.fulfilled, (state) => {
        state.user = null;
        state.status = 'ready';
      })
      .addCase(disconnectGitHub.fulfilled, (state, action) => {
        state.user = action.payload;
      });
  },
});

export const { signedOut, sessionExpired } = authSlice.actions;
export const authReducer = authSlice.reducer;
export const selectUser = (state: { auth: AuthState }): PublicUser | null => state.auth.user;
