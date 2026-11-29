import type { PayloadAction } from '@reduxjs/toolkit';
import { createSlice } from '@reduxjs/toolkit';

/**
 * UI state owned by the application shell.
 * Feature tickets (tasks, filters, themes, ...) add their own slices later.
 */
export interface UiState {
  /** Whether the create-task SidePopup is open. */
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
