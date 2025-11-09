const db = require('../storage/Database');
const fs = require('fs');
const path = require('path');
const { bold, green, yellow, red, cyan, gray } = require('../utils/colors');

function statusCommand() {
  try {
   
    const stats = db.getStats();

    const total = stats.pending + stats.processing + stats.completed + stats.failed + stats.dead;

    console.log(`\n${bold('=== Queue Status ===')}\n`);
    console.log(`${bold('Total Jobs:')}      ${cyan(total.toString())}`);
    console.log(`${gray('Pending:')}         ${yellow(stats.pending.toString())}`);
    console.log(`${gray('Processing:')}      ${cyan(stats.processing.toString())}`);
    console.log(`${gray('Completed:')}       ${green(stats.completed.toString())}`);
    console.log(`${gray('Failed:')}          ${yellow(stats.failed.toString())}`);
    console.log(`${gray('Dead (DLQ):')}      ${red(stats.dead.toString())}`);

    const workerPidFile = path.join(__dirname, '../../data/workers.pid');
    
    if (fs.existsSync(workerPidFile)) {
      const pids = fs.readFileSync(workerPidFile, 'utf8').trim().split('\n').filter(Boolean);
      
      const activeWorkers = pids.filter(pid => {
        try {
          
          process.kill(pid, 0);
          return true;
        } catch (e) {
          return false;
        }
      });

      console.log(`\n${bold('Active Workers:')}  ${green(activeWorkers.length.toString())}`);
      
      if (activeWorkers.length > 0) {
        console.log(`${gray('Worker PIDs:')}     ${activeWorkers.join(', ')}`);
      }
    } else {
      console.log(`\n${bold('Active Workers:')}  ${gray('0')}`);
    }

    console.log('');

  } catch (error) {
    console.error('Error getting status:', error.message);
    process.exit(1);
  }
}

module.exports = statusCommand;