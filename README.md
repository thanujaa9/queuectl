# QueueCTL - Background Job Queue System

A CLI-based job queue system that manages background jobs with multiple workers, automatic retries, and a dead letter queue. Built with Node.js and SQLite.

## Demo Video

## 🎥 Demo Video  
[![Watch the video](https://img.shields.io/badge/Watch%20Demo-Click%20Here-blue?style=for-the-badge&logo=google-drive)](https://drive.google.com/file/d/1C1GMrysKzbobK6VJvhxe3P3scIprhcpM/view?usp=sharing)


## Features

**Core Features:**
- Add jobs to a queue via CLI
- Run multiple worker processes that execute jobs in parallel
- Automatic retry with exponential backoff for failed jobs
- Dead Letter Queue (DLQ) for permanently failed jobs
- All data persists in SQLite (survives restarts)
- Configurable settings (retry count, backoff rate)

**Bonus Features:**
- Job output logging - see what your commands printed
- Scheduled jobs - run jobs at specific times
- Colored CLI output for better visibility

## Setup

### What you need:
- Node.js (v14 or later)
- npm

### Installation:

1. Clone this repo:
```bash
git clone https://github.com/thanujaa9/queuectl.git
cd queuectl
```

2. Install dependencies:
```bash
npm install
```

3. Link the CLI globally so you can use `queuectl` from anywhere:
```bash
npm link
```

4. Verify it works:
```bash
queuectl --help
```

You should see a list of available commands.

## Usage

### Basic Job Management

**Add a job:**
```bash
queuectl enqueue '{"command":"echo Hello World"}'
```

**Start workers:**
```bash
queuectl worker start --count 3
```
This starts 3 worker processes that will pick up and execute jobs.

**Check status:**
```bash
queuectl status
```
Shows how many jobs are pending, completed, failed, etc., and how many workers are running.

**Stop workers:**
```bash
queuectl worker stop
```
Workers will finish their current jobs before stopping.

### Viewing Jobs

**List all jobs:**
```bash
queuectl list
```

**Filter by state:**
```bash
queuectl list --state pending
queuectl list --state completed
queuectl list --state dead
```

**View job output and logs:**
```bash
queuectl logs job_abc123
```
Shows the command output, execution time, and any errors.

### Dead Letter Queue (DLQ)

Jobs that fail after all retry attempts end up in the DLQ.

**View failed jobs:**
```bash
queuectl dlq list
```

**Retry a failed job:**
```bash
queuectl dlq retry job_abc123
```
This resets the job and puts it back in the queue.

### Configuration

**Show current settings:**
```bash
queuectl config show
```

**Change settings:**
```bash
queuectl config set max-retries 5
queuectl config set backoff-base 3
```

- `max-retries`: How many times to retry a failed job (default: 3)
- `backoff-base`: Base for exponential backoff calculation (default: 2)

### Scheduled Jobs (Bonus Feature)

You can schedule jobs to run at a specific time:

```bash
queuectl enqueue '{"command":"echo Hello","run_at":"2025-11-09T10:30:00Z"}'
```

The job will wait in the queue until the scheduled time.

### Example Workflow

```bash
# 1. Start with fresh queue
queuectl status

# 2. Add some jobs
queuectl enqueue '{"command":"echo Job 1"}'
queuectl enqueue '{"command":"sleep 2"}'
queuectl enqueue '{"command":"date"}'

# 3. Start 2 workers
queuectl worker start --count 2

# 4. Wait a few seconds
sleep 5

# 5. Check what happened
queuectl status
queuectl list --state completed

# 6. View output of a job
queuectl logs job_xyz123

# 7. Stop workers
queuectl worker stop
```

## Architecture

### How It Works

**Job Lifecycle:**
```
1. Job added → state: pending
2. Worker picks job → state: processing
3a. Success → state: completed
3b. Failure → retry with delay → back to pending
3c. Max retries exceeded → state: dead (moved to DLQ)
```

**Components:**

1. **Database (SQLite)**
   - Stores all job data in `data/queuectl.db`
   - Survives app restarts
   - Uses transactions to prevent race conditions

2. **Workers**
   - Each worker is a separate Node.js process
   - Polls the database every second for pending jobs
   - Uses database transactions to lock jobs (prevents duplicate processing)
   - Runs in background (detached from terminal)

3. **Retry Logic**
   - Failed jobs automatically retry with exponential backoff
   - Delay formula: `backoff_base ^ attempts` seconds
   - Example with base=2: 1st retry after 2s, 2nd after 4s, 3rd after 8s
   - After max retries, job moves to DLQ

4. **Configuration**
   - Settings stored in `data/config.json`
   - Changes take effect immediately for new jobs

### Preventing Duplicate Job Execution

When multiple workers are running, we need to make sure they don't pick the same job.

**Solution:** Database transactions
```javascript
// This happens atomically (all at once)
transaction(() => {
  job = SELECT pending job
  UPDATE job SET state='processing'
  return job
})
```

Only one worker can complete this transaction at a time, so each job gets picked by exactly one worker.

### Data Persistence

Everything is stored in SQLite:
- `data/queuectl.db` - all job data
- `data/config.json` - configuration settings
- `data/workers.pid` - running worker process IDs

If you restart the computer and run `queuectl status`, all  jobs will still be there.

## Testing

### Manual Testing

**Test 1: Basic job execution**
```bash
queuectl enqueue '{"command":"echo Hello"}'
queuectl worker start --count 1
sleep 3
queuectl list --state completed
queuectl worker stop
```

**Test 2: Failed job with retry**
```bash
queuectl enqueue '{"command":"exit 1","max_retries":2}'
queuectl worker start --count 1
sleep 10
queuectl dlq list
queuectl worker stop
```
The job should fail, retry twice, then move to DLQ.

**Test 3: Multiple workers (no duplicates)**
```bash
queuectl enqueue '{"command":"sleep 1"}'
queuectl enqueue '{"command":"sleep 1"}'
queuectl enqueue '{"command":"sleep 1"}'
queuectl worker start --count 3
sleep 3
queuectl list --state completed
queuectl worker stop
```
All 3 jobs should complete with no duplicates.

**Test 4: Persistence**
```bash
queuectl status
# Note the numbers
# Close terminal, open new one
queuectl status
# Same numbers - data persisted!
```

**Test 5: Scheduled job**
```bash
queuectl enqueue '{"command":"date","run_at":"2025-11-09T10:30:00Z"}'
queuectl worker start --count 1
# Job won't execute until scheduled time
```

**Test 6: Job output logging**
```bash
queuectl enqueue '{"command":"ls -la"}'
queuectl worker start --count 1
sleep 3
queuectl list --state completed
# Copy job ID
queuectl logs job_abc123
queuectl worker stop
```

### Automated Test
```bash
npm test
```

## Design Decisions & Trade-offs

### What I chose and why:

**1. SQLite instead of Redis/RabbitMQ**
- **Why:** No external dependencies, easy setup, good enough for single machine
- **Trade-off:** Can't distribute across multiple servers 

**2. Polling instead of event-driven**
- **Why:** Simple to implement, reliable
- **Trade-off:** Workers check database every second (slightly inefficient, but works fine)

**3. Separate processes for workers**
- **Why:** Each worker is isolated, one crash doesn't affect others
- **Trade-off:** More resource usage than threads (but more robust)

**4. File-based PID tracking**
- **Why:** Simple way to track worker processes
- **Trade-off:** Doesn't work across multiple machines 

**5. 60-second job timeout**
- **Why:** Prevents jobs from hanging forever
- **Trade-off:** Long-running jobs will fail (can be increased if needed)

### Assumptions:

- Jobs are shell commands that can be executed
- Jobs are independent (don't depend on each other)
- Running on a single machine (not distributed)
- Jobs complete within 60 seconds
- Maximum 10 workers at once (arbitrary limit for safety)

## Project Structure

```
queuectl/
├── bin/
│   └── queuectl.js          # Makes CLI executable
├── src/
│   ├── cli.js               # Main CLI setup with Commander
│   ├── commands/            # Each CLI command in separate file
│   │   ├── enqueue.js
│   │   ├── worker.js
│   │   ├── status.js
│   │   ├── list.js
│   │   ├── dlq.js
│   │   ├── config.js
│   │   └── logs.js
│   ├── models/
│   │   └── Job.js           # Job class with validation
│   ├── storage/
│   │   └── Database.js      # All SQLite operations
│   ├── worker/
│   │   ├── Worker.js        # Worker class
│   │   └── run-worker.js    # Worker process entry point
│   ├── config/
│   │   └── Config.js        # Configuration management
│   └── utils/
│       └── colors.js        # CLI color helpers
├── data/                     # Created at runtime
│   ├── queuectl.db          # SQLite database
│   ├── config.json          # Settings
│   └── workers.pid          # Worker process IDs
├── test/
│   └── test_basic.js        # Basic test script
├── package.json
├── .gitignore
└── README.md
```

## What Could Be Added (Not Implemented)

- Job priorities (run important jobs first)
- Web dashboard for monitoring
- Job dependencies (job B runs after job A)
- Distributed workers across multiple machines
- Better logging (write to files)
- Job progress tracking
- Pause/resume queue

## Common Issues & Solutions

**Q: `queuectl: command not found`**
A: Run `npm link` in the project directory.

**Q: Workers not picking up jobs**
A: Check if workers are running with `queuectl status`. Start them with `queuectl worker start`.

**Q: Jobs stuck in processing state**
A: Worker probably crashed. Stop all workers (`queuectl worker stop`) and start them again.

**Q: Can't see job output**
A: Use `queuectl logs <job-id>` to see what the command printed.

## License

MIT

## Author

Built for QueueCTL Backend Developer Assignment

---

**Dependencies:** 2 (better-sqlite3, commander)
