import type { PayloadAction } from '@reduxjs/toolkit';
import { createSlice } from '@reduxjs/toolkit';

export interface UiState {
  createTaskOpen: boolean;
}

export const initialUiState: UiState = {
  createTaskOpen: false,
};

export const uiSlice = createSlice({
  name: 'ui',
  initialState: initialUiState,
  reducers: {
    toggleCreateTask: (state) => {
      state.createTaskOpen = !state.createTaskOpen;
    },
    openCreateTask: (state) => {
      state.createTaskOpen = true;
    },
    closeCreateTask: (state) => {
      state.createTaskOpen = false;
    },
  },
});

export const { toggleCreateTask, openCreateTask, closeCreateTask } = uiSlice.actions;

export default uiSlice.reducer;
