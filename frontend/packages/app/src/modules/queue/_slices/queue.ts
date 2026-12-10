import type { PayloadAction } from '@reduxjs/toolkit';
import { createSlice } from '@reduxjs/toolkit';
import type { JobRequest, JobTarget, QueueState } from '@modules/queue/_types';
import { getJobKey } from '@modules/queue/_utils';

const initialState: QueueState = {
  running: {},
};

export const queueSlice = createSlice({
  name: '@queue/queue',
  initialState,

  reducers: {
    request: (state, action: PayloadAction<JobRequest>) => {
      state.running[getJobKey(action.payload)] = true;
    },

    success: (state, action: PayloadAction<JobTarget>) => {
      state.running[getJobKey(action.payload)] = false;
    },

    failure: (state, action: PayloadAction<JobTarget>) => {
      state.running[getJobKey(action.payload)] = false;
    },
  },

  selectors: {
    running: (state) => state.running,
  },
});
