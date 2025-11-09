const crypto = require('crypto');


class Job {
  constructor(data) {
    
    this.id = data.id || this.generateId();
    this.command = data.command;
    
    this.state = data.state || 'pending';
    
    this.attempts = data.attempts || 0;
    
    this.max_retries = data.max_retries || 3;
    
    this.created_at = data.created_at || new Date().toISOString();
    this.updated_at = data.updated_at || new Date().toISOString();
    
    this.run_at = data.run_at || null;
    
    this.error = data.error || null;
    
    this.output = data.output || null;
    
    this.execution_time = data.execution_time || null;
  }

  
  generateId() {
    return 'job_' + crypto.randomBytes(8).toString('hex');
  }

 
  validate() {
    
    if (!this.command || typeof this.command !== 'string') {
      throw new Error('Job command is required and must be a string');
    }

    const validStates = ['pending', 'processing', 'completed', 'failed', 'dead'];
    if (!validStates.includes(this.state)) {
      throw new Error(`Invalid job state: ${this.state}`);
    }

    if (typeof this.attempts !== 'number' || this.attempts < 0) {
      throw new Error('Attempts must be a non-negative number');
    }

    if (typeof this.max_retries !== 'number' || this.max_retries < 0) {
      throw new Error('Max retries must be a non-negative number');
    }

    return true;
  }

  toJSON() {
    return {
      id: this.id,
      command: this.command,
      state: this.state,
      attempts: this.attempts,
      max_retries: this.max_retries,
      created_at: this.created_at,
      updated_at: this.updated_at,
      run_at: this.run_at,
      error: this.error,
      output: this.output,
      execution_time: this.execution_time
    };
  }

 
  static fromDatabase(row) {
    return new Job({
      id: row.id,
      command: row.command,
      state: row.state,
      attempts: row.attempts,
      max_retries: row.max_retries,
      created_at: row.created_at,
      updated_at: row.updated_at,
      run_at: row.run_at,
      error: row.error,
      output: row.output,
      execution_time: row.execution_time
    });
  }

  
  touch() {
    this.updated_at = new Date().toISOString();
  }

  canRetry() {
    return this.attempts < this.max_retries;
  }

 
  calculateRetryDelay(backoffBase = 2) {
    return Math.pow(backoffBase, this.attempts);
  }

  
  scheduleRetry(backoffBase = 2) {
    const delaySeconds = this.calculateRetryDelay(backoffBase);
    const nextRunTime = new Date();
    nextRunTime.setSeconds(nextRunTime.getSeconds() + delaySeconds);
    this.run_at = nextRunTime.toISOString();
  }
}

module.exports = Job;