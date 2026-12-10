import { call, delay, put, race, take, takeEvery } from 'redux-saga/effects';
import { authSlice } from '@modules/auth/_slices';
import { fetchJob, fetchJobFile, startJob } from '@modules/queue/_api';
import { JOB_TIMEOUT_MS } from '@modules/queue/_consts';
import { queueSlice } from '@modules/queue/_slices';
import type { JobDTO, JobFile, JobRequest } from '@modules/queue/_types';
import { getPollInterval, saveFile } from '@modules/queue/_utils';

function* pollJob(
  resource: string,
  jobId: string,
  signal: AbortSignal,
): Generator<any, JobDTO, any> {
  let failedPolls = 0;

  while (true) {
    yield delay(getPollInterval(failedPolls));

    try {
      const job: JobDTO = yield call(fetchJob, resource, jobId, signal);

      if (job.status !== 'in_progress') {
        return job;
      }

      failedPolls = 0;
    } catch {
      failedPolls += 1;
    }
  }
}

function* runJob(
  request: JobRequest,
  signal: AbortSignal,
): Generator<any, boolean, any> {
  const jobId: string = yield call(startJob, request, signal);
  const job: JobDTO = yield call(pollJob, request.resource, jobId, signal);

  if (job.status !== 'done') {
    return false;
  }

  const file: JobFile = yield call(
    fetchJobFile,
    request.resource,
    jobId,
    signal,
  );

  yield call(saveFile, file.content, file.fileName);

  return true;
}

function* handleJob(
  action: ReturnType<typeof queueSlice.actions.request>,
): Generator<any, void, any> {
  const { resource, jobType } = action.payload;
  const abortController = new AbortController();

  try {
    const { succeeded, loggedOut } = yield race({
      succeeded: call(runJob, action.payload, abortController.signal),
      timedOut: delay(JOB_TIMEOUT_MS),
      loggedOut: take(authSlice.actions.logout.type),
    });

    if (loggedOut) {
      return;
    }

    if (!succeeded) {
      yield put(queueSlice.actions.failure({ resource, jobType }));
      return;
    }

    yield put(queueSlice.actions.success({ resource, jobType }));
  } catch {
    yield put(queueSlice.actions.failure({ resource, jobType }));
  } finally {
    abortController.abort();
  }
}

export function* queueSaga(): Generator<any, void, any> {
  yield takeEvery(queueSlice.actions.request.type, handleJob);
}
