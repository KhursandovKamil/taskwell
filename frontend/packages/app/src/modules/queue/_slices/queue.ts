import type { PayloadAction } from '@reduxjs/toolkit';
import { createSlice } from '@reduxjs/toolkit';
import { authSlice } from '@modules/auth/_slices';
import type { JobRequest, JobTarget, QueueState } from '@modules/queue/_types';
import { getJobKey } from '@modules/queue/_utils';

const initialState: QueueState = {
  running: {},
  failed: {},
};

export const queueSlice = createSlice({
  name: '@queue/queue',
  initialState,

  reducers: {
    request: (state, action: PayloadAction<JobRequest>) => {
      state.running[getJobKey(action.payload)] = true;
      state.failed[getJobKey(action.payload)] = false;
    },

    success: (state, action: PayloadAction<JobTarget>) => {
      state.running[getJobKey(action.payload)] = false;
    },

    failure: (state, action: PayloadAction<JobTarget>) => {
      state.running[getJobKey(action.payload)] = false;
      state.failed[getJobKey(action.payload)] = true;
    },

    dismiss: (state, action: PayloadAction<JobTarget>) => {
      state.failed[getJobKey(action.payload)] = false;
    },
  },

  extraReducers: (builder) => {
    builder.addCase(authSlice.actions.logout, () => initialState);
  },

  selectors: {
    running: (state) => state.running,
    failed: (state) => state.failed,
  },
});
