import { configureStore } from '@reduxjs/toolkit';
import eventReducer from './features/eventSlice';
import locationReducer from './features/locationSlice';

export const makeStore = () => {
  return configureStore({
    reducer: {
      events: eventReducer,
      location: locationReducer,
    },
  });
};

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore['getState']>;
export type AppDispatch = AppStore['dispatch'];