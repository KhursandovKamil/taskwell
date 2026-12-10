export interface JobTarget {
  resource: string;
  jobType: string;
}

export interface JobRequest extends JobTarget {
  body: object;
}

export type JobStatus = 'in_progress' | 'done' | 'failed';

export interface JobDTO {
  jobId: string;
  status: JobStatus;
}

export interface JobFile {
  content: Blob;
  fileName: string;
}

export interface QueueState {
  running: Record<string, boolean>;
  failed: Record<string, boolean>;
}
