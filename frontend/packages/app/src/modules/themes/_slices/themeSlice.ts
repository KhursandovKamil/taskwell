import type { PayloadAction } from '@reduxjs/toolkit';
import { createSlice } from '@reduxjs/toolkit';

export interface ThemeState {
  themeId: string;
}

export const initialThemeState: ThemeState = {
  themeId: 'dark',
};

export const themeSlice = createSlice({
  name: '@themes/theme',
  initialState: initialThemeState,
  reducers: {
    setTheme: (state, action: PayloadAction<string>) => {
      state.themeId = action.payload;
    },
  },
});

export const { setTheme } = themeSlice.actions;

export default themeSlice.reducer;
