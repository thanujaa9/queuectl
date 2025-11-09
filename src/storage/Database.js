const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');
const Job = require('../models/Job');


class JobDatabase {
  constructor() {

    const dataDir = path.join(__dirname, '../../data');
    
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }

    const dbPath = path.join(dataDir, 'queuectl.db');
  
    this.db = new Database(dbPath);
    
    this.init();
  }

  
  init() {
    const createTableSQL = `
      CREATE TABLE IF NOT EXISTS jobs (
        id TEXT PRIMARY KEY,
        command TEXT NOT NULL,
        state TEXT NOT NULL,
        attempts INTEGER DEFAULT 0,
        max_retries INTEGER DEFAULT 3,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        run_at TEXT,
        error TEXT,
        output TEXT,
        execution_time INTEGER
      )
    `;
    
    this.db.exec(createTableSQL);
    
    try {
      this.db.exec('ALTER TABLE jobs ADD COLUMN output TEXT');
    } catch (e) {
      
    }
    
    try {
      this.db.exec('ALTER TABLE jobs ADD COLUMN execution_time INTEGER');
    } catch (e) {
      
    }
    
    this.db.exec('CREATE INDEX IF NOT EXISTS idx_state ON jobs(state)');
    
    this.db.exec('CREATE INDEX IF NOT EXISTS idx_run_at ON jobs(run_at)');
  }

  insertJob(job) {
 
    job.validate();
    
    const sql = `
      INSERT INTO jobs (id, command, state, attempts, max_retries, created_at, updated_at, run_at, error, output, execution_time)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;
    
    const stmt = this.db.prepare(sql);
    const jobData = job.toJSON();
    
    stmt.run(
      jobData.id,
      jobData.command,
      jobData.state,
      jobData.attempts,
      jobData.max_retries,
      jobData.created_at,
      jobData.updated_at,
      jobData.run_at,
      jobData.error,
      jobData.output,
      jobData.execution_time
    );
    
    return job;
  }

  getJob(jobId) {
    const sql = 'SELECT * FROM jobs WHERE id = ?';
    const row = this.db.prepare(sql).get(jobId);
    
    if (!row) {
      return null;
    }
    
    return Job.fromDatabase(row);
  }

 
  updateJob(job) {
    job.touch(); 
    
    const sql = `
      UPDATE jobs 
      SET command = ?, state = ?, attempts = ?, max_retries = ?, 
          updated_at = ?, run_at = ?, error = ?, output = ?, execution_time = ?
      WHERE id = ?
    `;
    
    const jobData = job.toJSON();
    const stmt = this.db.prepare(sql);
    
    stmt.run(
      jobData.command,
      jobData.state,
      jobData.attempts,
      jobData.max_retries,
      jobData.updated_at,
      jobData.run_at,
      jobData.error,
      jobData.output,
      jobData.execution_time,
      jobData.id
    );
    
    return job;
  }

  
  getJobsByState(state) {
    const sql = 'SELECT * FROM jobs WHERE state = ? ORDER BY created_at ASC';
    const rows = this.db.prepare(sql).all(state);
    
    return rows.map(row => Job.fromDatabase(row));
  }

  
  getNextJob() {
  
    const transaction = this.db.transaction(() => {
      const now = new Date().toISOString();
      
      const sql = `
        SELECT * FROM jobs 
        WHERE state = 'pending' 
        AND (run_at IS NULL OR run_at <= ?)
        ORDER BY created_at ASC 
        LIMIT 1
      `;
      
      const row = this.db.prepare(sql).get(now);
      
      if (!row) {
        return null;
      }
      
      const updateSQL = `
        UPDATE jobs 
        SET state = 'processing', updated_at = ?
        WHERE id = ?
      `;
      
      this.db.prepare(updateSQL).run(now, row.id);
      
      const job = Job.fromDatabase(row);
      job.state = 'processing';
      job.updated_at = now;
      
      return job;
    });
    
    return transaction();
  }

  
  getStats() {
    const sql = `
      SELECT state, COUNT(*) as count 
      FROM jobs 
      GROUP BY state
    `;
    
    const rows = this.db.prepare(sql).all();
    
    const stats = {
      pending: 0,
      processing: 0,
      completed: 0,
      failed: 0,
      dead: 0
    };
    
    rows.forEach(row => {
      stats[row.state] = row.count;
    });
    
    return stats;
  }

  deleteJob(jobId) {
    const sql = 'DELETE FROM jobs WHERE id = ?';
    const result = this.db.prepare(sql).run(jobId);
    return result.changes > 0;
  }

  
  getAllJobs(limit = 100) {
    const sql = 'SELECT * FROM jobs ORDER BY created_at DESC LIMIT ?';
    const rows = this.db.prepare(sql).all(limit);
    return rows.map(row => Job.fromDatabase(row));
  }

  close() {
    this.db.close();
  }
}
module.exports = new JobDatabase();