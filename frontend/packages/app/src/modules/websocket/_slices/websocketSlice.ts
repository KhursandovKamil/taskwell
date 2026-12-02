import type { PayloadAction } from '@reduxjs/toolkit';
import { createSlice } from '@reduxjs/toolkit';

export interface WebsocketState {
  error: string | null;
}

export const initialWebsocketState: WebsocketState = {
  error: null,
};

export const websocketSlice = createSlice({
  name: '@websocket/websocket',
  initialState: initialWebsocketState,
  reducers: {
    wsError: (state, action: PayloadAction<string>) => {
      state.error = action.payload;
    },
  },
});

export const { wsError } = websocketSlice.actions;

export default websocketSlice.reducer;
