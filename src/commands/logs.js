const db = require('../storage/Database');

function logsCommand(jobId) {
  try {
    if (!jobId) {
      console.error('Error: Job ID is required');
      console.log('Usage: queuectl logs <job-id>');
      process.exit(1);
    }

    const job = db.getJob(jobId);

    if (!job) {
      console.error(`Error: Job ${jobId} not found`);
      process.exit(1);
    }

    console.log(`\n=== Job Logs: ${job.id} ===\n`);
    console.log(`Command:       ${job.command}`);
    console.log(`State:         ${job.state}`);
    console.log(`Attempts:      ${job.attempts}/${job.max_retries}`);
    console.log(`Created:       ${new Date(job.created_at).toLocaleString()}`);
    console.log(`Last Updated:  ${new Date(job.updated_at).toLocaleString()}`);

    if (job.execution_time !== null) {
      const seconds = (job.execution_time / 1000).toFixed(2);
      console.log(`Execution Time: ${job.execution_time}ms (${seconds}s)`);
    }

    if (job.output) {
      console.log(`\n--- Output (stdout) ---`);
      console.log(job.output);
    } else if (job.state === 'completed') {
      console.log(`\n--- Output ---`);
      console.log('(No output captured)');
    }

    if (job.error) {
      console.log(`\n--- Error (stderr) ---`);
      console.log(job.error);
    }

    if (job.run_at && job.state === 'pending') {
      console.log(`\n--- Scheduled ---`);
      console.log(`Next Run: ${new Date(job.run_at).toLocaleString()}`);
    }

    console.log('');

  } catch (error) {
    console.error('Error getting logs:', error.message);
    process.exit(1);
  }
}

module.exports = logsCommand;