const db = require('../storage/Database');


function listCommand(options) {
  try {
    const state = options.state;

    const validStates = ['pending', 'processing', 'completed', 'failed', 'dead'];
    if (state && !validStates.includes(state)) {
      console.error(`Error: Invalid state "${state}"`);
      console.log(`Valid states: ${validStates.join(', ')}`);
      process.exit(1);
    }

    let jobs;
    if (state) {
      jobs = db.getJobsByState(state);
      console.log(`\n=== Jobs with state: ${state} ===\n`);
    } else {
      jobs = db.getAllJobs(50); 
      console.log(`\n=== All Jobs (last 50) ===\n`);
    }

    if (jobs.length === 0) {
      console.log('No jobs found.');
      return;
    }

    jobs.forEach(job => {
      console.log(`ID:       ${job.id}`);
      console.log(`Command:  ${job.command}`);
      console.log(`State:    ${job.state}`);
      console.log(`Attempts: ${job.attempts}/${job.max_retries}`);
      console.log(`Created:  ${new Date(job.created_at).toLocaleString()}`);
      
      if (job.error) {
        console.log(`Error:    ${job.error}`);
      }
      
      if (job.run_at) {
        console.log(`Run At:   ${new Date(job.run_at).toLocaleString()}`);
      }
      
      console.log('---');
    });

    console.log(`\nTotal: ${jobs.length} job(s)\n`);

  } catch (error) {
    console.error('Error listing jobs:', error.message);
    process.exit(1);
  }
}

module.exports = listCommand;