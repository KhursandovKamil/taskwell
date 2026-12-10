import {
  FAILED_POLLS_BEFORE_BACKOFF,
  MAX_POLL_INTERVAL_MS,
  POLL_INTERVAL_MS,
} from '@modules/queue/_consts';

export function getPollInterval(failedPolls: number): number {
  const doublings = Math.max(failedPolls - FAILED_POLLS_BEFORE_BACKOFF + 1, 0);

  return Math.min(POLL_INTERVAL_MS * 2 ** doublings, MAX_POLL_INTERVAL_MS);
}
