import { createSlice, PayloadAction } from "@reduxjs/toolkit";

interface LocationState {
  tempLocation: {
    address: string;
    lat: number;
    lng: number;
  } | null;
  confirmedLocation: {
    address: string;
    lat: number;
    lng: number;
  } | null;
  isLocationSelected: boolean;
}

const initialState: LocationState = {
  tempLocation: null,
  confirmedLocation: null,
  isLocationSelected: false,
};

const locationSlice = createSlice({
  name: "location",
  initialState,
  reducers: {
    setTempLocation: (
      state,
      action: PayloadAction<{ address: string; lat: number; lng: number }>
    ) => {
      state.tempLocation = action.payload;
      state.isLocationSelected = false; // CHANGE to false
    },
    confirmLocation: (state) => {
      // ADD THIS NEW ACTION
      state.confirmedLocation = state.tempLocation;
      state.isLocationSelected = true;
    },
    clearTempLocation: (state) => {
      state.tempLocation = null;
      state.confirmedLocation = null; // ADD THIS
      state.isLocationSelected = false;
    },
  },
});

export const { setTempLocation, clearTempLocation, confirmLocation } = locationSlice.actions;
export default locationSlice.reducer;
