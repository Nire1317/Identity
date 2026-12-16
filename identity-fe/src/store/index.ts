import { configureStore } from '@reduxjs/toolkit';
import { authReducer } from './authSlice';
import { builderReducer } from './builderSlice';
import { catalogReducer } from './catalogSlice';
import { toastReducer } from './toastSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    builder: builderReducer,
    catalog: catalogReducer,
    toasts: toastReducer,
  },
  middleware: (getDefault) => getDefault({ serializableCheck: false }),
  devTools: import.meta.env.DEV,
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
