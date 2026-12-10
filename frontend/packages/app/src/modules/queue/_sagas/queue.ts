import { call, delay, put, race, takeEvery } from 'redux-saga/effects';
import { fetchJob, fetchJobFile, startJob } from '@modules/queue/_api';
import { JOB_TIMEOUT_MS } from '@modules/queue/_consts';
import { queueSlice } from '@modules/queue/_slices';
import type { JobDTO, JobFile, JobRequest } from '@modules/queue/_types';
import { getPollInterval, saveFile } from '@modules/queue/_utils';

function* pollJob(
  resource: string,
  jobId: string,
): Generator<any, JobDTO, any> {
  let failedPolls = 0;

  while (true) {
    yield delay(getPollInterval(failedPolls));

    try {
      const job: JobDTO = yield call(fetchJob, resource, jobId);

      if (job.status !== 'in_progress') {
        return job;
      }

      failedPolls = 0;
    } catch {
      failedPolls += 1;
    }
  }
}

function* runJob(request: JobRequest): Generator<any, boolean, any> {
  const jobId: string = yield call(startJob, request);
  const job: JobDTO = yield call(pollJob, request.resource, jobId);

  if (job.status !== 'done') {
    return false;
  }

  const file: JobFile = yield call(fetchJobFile, request.resource, jobId);

  yield call(saveFile, file.content, file.fileName);

  return true;
}

function* handleJob(
  action: ReturnType<typeof queueSlice.actions.request>,
): Generator<any, void, any> {
  const { resource, jobType } = action.payload;

  try {
    const { succeeded } = yield race({
      succeeded: call(runJob, action.payload),
      timedOut: delay(JOB_TIMEOUT_MS),
    });

    if (!succeeded) {
      yield put(queueSlice.actions.failure({ resource, jobType }));
      return;
    }

    yield put(queueSlice.actions.success({ resource, jobType }));
  } catch {
    yield put(queueSlice.actions.failure({ resource, jobType }));
  }
}

export function* queueSaga(): Generator<any, void, any> {
  yield takeEvery(queueSlice.actions.request.type, handleJob);
}
