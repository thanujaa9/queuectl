const Job = require('../models/Job');
const db = require('../storage/Database');
const config = require('../config/Config');
const { success, error, warning, green, cyan, gray, yellow } = require('../utils/colors');


function enqueueCommand(jobDataString) {
  try {
    
    let jobData;
    try {
      jobData = JSON.parse(jobDataString);
    } catch (err) {
      console.error(error('Invalid JSON format'));
      console.log(gray('Example: queuectl enqueue \'{"command":"echo hello"}\''));
      process.exit(1);
    }

   
    if (!jobData.command) {
      console.error(error('Job must have a "command" field'));
      console.log(gray('Example: queuectl enqueue \'{"command":"echo hello"}\''));
      process.exit(1);
    }

    if (!jobData.max_retries) {
      jobData.max_retries = config.get('max_retries');
    }

    if (jobData.run_at) {
      const runAtDate = new Date(jobData.run_at);
      if (isNaN(runAtDate.getTime())) {
        console.error(error('Invalid run_at timestamp'));
        console.log(gray('Example: queuectl enqueue \'{"command":"echo hello","run_at":"2025-11-09T10:00:00Z"}\''));
        process.exit(1);
      }
      
      if (runAtDate < new Date()) {
        console.log(warning('run_at is in the past, job will run immediately'));
      }
    }

    const job = new Job(jobData);

    db.insertJob(job);

    console.log(success('Job enqueued successfully'));
    console.log(`  ${gray('ID:')} ${cyan(job.id)}`);
    console.log(`  ${gray('Command:')} ${job.command}`);
    console.log(`  ${gray('Max Retries:')} ${job.max_retries}`);
    console.log(`  ${gray('State:')} ${yellow(job.state)}`);
    
    if (job.run_at) {
      const runAtDate = new Date(job.run_at);
      console.log(`  ${gray('Scheduled for:')} ${green(runAtDate.toLocaleString())}`);
      
      const now = new Date();
      const delaySeconds = Math.floor((runAtDate - now) / 1000);
      
      if (delaySeconds > 0) {
        console.log(`  ${gray('Will run in:')} ${yellow(delaySeconds + ' seconds')}`);
      } else {
        console.log(`  ${gray('Will run:')} ${green('immediately')}`);
      }
    }

  } catch (err) {
    console.error(error('Error enqueueing job: ' + err.message));
    process.exit(1);
  }
}

module.exports = enqueueCommand;