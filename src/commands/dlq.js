const db = require('../storage/Database');

function dlqCommand(action, jobId) {
  try {
    if (action === 'list') {
      // List all dead jobs
      const deadJobs = db.getJobsByState('dead');

      console.log('\n=== Dead Letter Queue ===\n');

      if (deadJobs.length === 0) {
        console.log('No jobs in DLQ.');
        return;
      }

      deadJobs.forEach(job => {
        console.log(`ID:       ${job.id}`);
        console.log(`Command:  ${job.command}`);
        console.log(`Attempts: ${job.attempts}`);
        console.log(`Error:    ${job.error || 'Unknown'}`);
        console.log(`Failed:   ${new Date(job.updated_at).toLocaleString()}`);
        console.log('---');
      });

      console.log(`\nTotal: ${deadJobs.length} job(s) in DLQ\n`);

    } else if (action === 'retry') {
    
      if (!jobId) {
        console.error('Error: Job ID is required for retry');
        console.log('Usage: queuectl dlq retry <job-id>');
        process.exit(1);
      }

     
      const job = db.getJob(jobId);

      if (!job) {
        console.error(`Error: Job ${jobId} not found`);
        process.exit(1);
      }

      if (job.state !== 'dead') {
        console.error(`Error: Job ${jobId} is not in DLQ (current state: ${job.state})`);
        process.exit(1);
      }

      job.state = 'pending';
      job.attempts = 0;
      job.error = null;
      job.run_at = null;

      db.updateJob(job);

      console.log(`✓ Job ${jobId} moved back to queue`);
      console.log(`  State: ${job.state}`);
      console.log(`  Attempts reset to: 0`);

    } else {
      console.error(`Error: Unknown action "${action}"`);
      console.log('Usage: queuectl dlq list');
      console.log('       queuectl dlq retry <job-id>');
      process.exit(1);
    }

  } catch (error) {
    console.error('Error with DLQ command:', error.message);
    process.exit(1);
  }
}

module.exports = dlqCommand;