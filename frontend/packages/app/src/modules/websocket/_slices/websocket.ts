import type { PayloadAction } from '@reduxjs/toolkit';
import { createSlice } from '@reduxjs/toolkit';

import type { NotificationEvent } from '@modules/notifications/_types';

export interface WebsocketState {
  messages: NotificationEvent[];
  error: string | null;
}

export const initialWebsocketState: WebsocketState = {
  messages: [],
  error: null,
};

export const websocketSlice = createSlice({
  name: '@websocket/websocket',
  initialState: initialWebsocketState,
  selectors: {
    messages: (state) => {
      return state.messages;
    },
  },
  reducers: {
    wsError: (state, action: PayloadAction<string>) => {
      state.error = action.payload;
    },

    addMessage: (state, action: PayloadAction<NotificationEvent>) => {
      state.messages.unshift(action.payload);
    },
  },
});
