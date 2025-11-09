const { exec } = require('child_process');
const db = require('../storage/Database');
const config = require('../config/Config');


class Worker {
  constructor(workerId) {
    this.workerId = workerId;
    this.isRunning = false;
    this.currentJob = null;
  }

  
  start() {
    this.isRunning = true;
    console.log(`[Worker ${this.workerId}] Started`);
    
    this.work();
  }

  
  stop() {
    console.log(`[Worker ${this.workerId}] Stopping...`);
    this.isRunning = false;
    
    if (this.currentJob) {
      console.log(`[Worker ${this.workerId}] Finishing current job: ${this.currentJob.id}`);
    } else {
      console.log(`[Worker ${this.workerId}] Stopped`);
    }
  }

 
  async work() {
    while (this.isRunning) {
      try {
       
        const job = db.getNextJob();
        
        if (job) {
          this.currentJob = job;
          console.log(`[Worker ${this.workerId}] Picked job: ${job.id} (attempt ${job.attempts + 1}/${job.max_retries + 1})`);
          
          await this.executeJob(job);
          
          this.currentJob = null;
        } else {
       
          await this.sleep(config.get('worker_poll_interval'));
        }
      } catch (error) {
        console.error(`[Worker ${this.workerId}] Error:`, error.message);
        await this.sleep(1000);
      }
    }
    
    console.log(`[Worker ${this.workerId}] Stopped`);
  }

  
  async executeJob(job) {
    const startTime = Date.now();
    
    try {
      console.log(`[Worker ${this.workerId}] Executing: ${job.command}`);
      
      const output = await this.runCommand(job.command);
      
      const executionTime = Date.now() - startTime;
      
      job.state = 'completed';
      job.error = null;
      job.output = output.trim(); 
      job.execution_time = executionTime;
      db.updateJob(job);
      
      console.log(`[Worker ${this.workerId}] ✓ Job ${job.id} completed in ${executionTime}ms`);
      
    } catch (error) {
     
      const executionTime = Date.now() - startTime;
      
      console.error(`[Worker ${this.workerId}] ✗ Job ${job.id} failed: ${error.message}`);
      
      job.attempts += 1;
      job.error = error.message;
      job.execution_time = executionTime;
      
      if (job.canRetry()) {
       
        const backoffBase = config.get('backoff_base');
        job.scheduleRetry(backoffBase);
        job.state = 'pending';
        
        const delay = job.calculateRetryDelay(backoffBase);
        console.log(`[Worker ${this.workerId}] Scheduling retry in ${delay} seconds`);
      } else {
       
        job.state = 'dead';
        console.log(`[Worker ${this.workerId}] Moving job ${job.id} to DLQ (max retries exceeded)`);
      }
      
      db.updateJob(job);
    }
  }

  
  runCommand(command) {
    return new Promise((resolve, reject) => {
      exec(command, { timeout: 60000 }, (error, stdout, stderr) => {
        if (error) {
          
          reject(new Error(stderr || error.message));
        } else {
         
          resolve(stdout);
        }
      });
    });
  }

 
  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

module.exports = Worker;