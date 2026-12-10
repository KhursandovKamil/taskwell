# Export jobs run on a thread pool inside task-service

Task CSV export runs as a background job inside `task-service`: incoming jobs wait in an in-memory queue and a fixed pool of worker threads processes them. The client starts a job, polls its status and downloads the file by job id. A job is visible only to whoever started it, and its state and file are kept for 10 minutes after it finishes. This supersedes [ADR 0008](0008-csv-export-job-queue-kafka-redis.md).

We chose this over a message broker and a separate job service because those were more machinery than one export feature needs. The trade-off is that queued and running jobs are lost when `task-service` restarts, and the instance that accepts a job does all of its work.

## Considered options

- **Thread pool inside `task-service` (chosen)**: no new service or infrastructure, and the data is already there.
- **Kafka dispatch (ADR 0008)**: jobs survive restarts and spread across instances, at the cost of a consumer and topic to run.
- **Separate Python service with RabbitMQ**: a better fit for job queues and a chance to learn new tools, but judged overengineering.

## Consequences

- A user whose job is lost in a restart has to start the export again.
- `task-service` shares its CPU, memory and database connections between normal requests and exports.
- The general job mechanism lives in the `common` module; each service supplies only how to produce its own files.
- Job state and generated files are held in Redis. This is sized for a `tasks` table of up to 100,000 rows; much larger exports would need the files stored elsewhere.
