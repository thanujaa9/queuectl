const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');


function workerCommand(action, options) {
  const workerPidFile = path.join(__dirname, '../../data/workers.pid');

  try {
    if (action === 'start') {
     
      const count = options.count || 1;

      if (count < 1 || count > 10) {
        console.error('Error: Worker count must be between 1 and 10');
        process.exit(1);
      }

      if (fs.existsSync(workerPidFile)) {
        const existingPids = fs.readFileSync(workerPidFile, 'utf8').trim().split('\n').filter(Boolean);
        
        const activeWorkers = existingPids.filter(pid => {
          try {
            process.kill(pid, 0);
            return true;
          } catch (e) {
            return false;
          }
        });

        if (activeWorkers.length > 0) {
          console.log(`Warning: ${activeWorkers.length} worker(s) already running`);
          console.log('Stop them first with: queuectl worker stop');
          process.exit(1);
        }
      }

      const dataDir = path.dirname(workerPidFile);
      if (!fs.existsSync(dataDir)) {
        fs.mkdirSync(dataDir, { recursive: true });
      }

      console.log(`Starting ${count} worker(s)...`);

      const workerPids = [];
      const workerScript = path.join(__dirname, '../worker/run-worker.js');

      for (let i = 1; i <= count; i++) {
       
        const worker = spawn('node', [workerScript, i], {
          detached: true,
          stdio: 'ignore'
        });

        worker.unref();

        workerPids.push(worker.pid);
        console.log(`  Worker ${i} started (PID: ${worker.pid})`);
      }

      fs.writeFileSync(workerPidFile, workerPids.join('\n') + '\n', 'utf8');

      console.log(`\n✓ ${count} worker(s) started successfully`);
      console.log('Use "queuectl status" to monitor workers');

    } else if (action === 'stop') {
      
      if (!fs.existsSync(workerPidFile)) {
        console.log('No workers running');
        return;
      }

      const pids = fs.readFileSync(workerPidFile, 'utf8').trim().split('\n').filter(Boolean);

      console.log('Stopping workers...');

      let stoppedCount = 0;
      pids.forEach(pid => {
        try {
       
          process.kill(pid, 'SIGTERM');
          console.log(`  Stopped worker (PID: ${pid})`);
          stoppedCount++;
        } catch (error) {
          console.log(`  Worker (PID: ${pid}) not running`);
        }
      });

     
      fs.unlinkSync(workerPidFile);

      console.log(`\n✓ ${stoppedCount} worker(s) stopped`);

    } else {
      console.error(`Error: Unknown action "${action}"`);
      console.log('Usage: queuectl worker start --count <number>');
      console.log('       queuectl worker stop');
      process.exit(1);
    }

  } catch (error) {
    console.error('Error with worker command:', error.message);
    process.exit(1);
  }
}

module.exports = workerCommand;