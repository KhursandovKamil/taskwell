import { call, delay, put, takeEvery } from 'redux-saga/effects';
import { fetchJob, fetchJobFile, startJob } from '@modules/queue/_api';
import { POLL_INTERVAL_MS } from '@modules/queue/_consts';
import { queueSlice } from '@modules/queue/_slices';
import type { JobDTO, JobFile } from '@modules/queue/_types';
import { saveFile } from '@modules/queue/_utils';

function* handleJob(
  action: ReturnType<typeof queueSlice.actions.request>,
): Generator<any, void, any> {
  const { resource, jobType } = action.payload;

  try {
    const jobId: string = yield call(startJob, action.payload);
    let job: JobDTO;

    do {
      yield delay(POLL_INTERVAL_MS);
      job = yield call(fetchJob, resource, jobId);
    } while (job.status === 'in_progress');

    if (job.status !== 'done') {
      yield put(queueSlice.actions.failure({ resource, jobType }));
      return;
    }

    const file: JobFile = yield call(fetchJobFile, resource, jobId);

    yield call(saveFile, file.content, file.fileName);
    yield put(queueSlice.actions.success({ resource, jobType }));
  } catch {
    yield put(queueSlice.actions.failure({ resource, jobType }));
  }
}

export function* queueSaga(): Generator<any, void, any> {
  yield takeEvery(queueSlice.actions.request.type, handleJob);
}
