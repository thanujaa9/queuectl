

const { Command } = require('commander');
const enqueueCommand = require('./commands/enqueue');
const workerCommand = require('./commands/worker');
const statusCommand = require('./commands/status');
const listCommand = require('./commands/list');
const dlqCommand = require('./commands/dlq');
const configCommand = require('./commands/config');
const logsCommand = require('./commands/logs');

const program = new Command();

// Program info
program
  .name('queuectl')
  .description('CLI-based background job queue system')
  .version('1.0.0');

// Enqueue command
program
  .command('enqueue <job-data>')
  .description('Add a new job to the queue')
  .action((jobData) => {
    enqueueCommand(jobData);
  });

// Worker commands
program
  .command('worker <action>')
  .description('Manage worker processes (start/stop)')
  .option('-c, --count <number>', 'Number of workers to start', '1')
  .action((action, options) => {
    workerCommand(action, options);
  });

// Status command
program
  .command('status')
  .description('Show queue statistics and active workers')
  .action(() => {
    statusCommand();
  });

// List command
program
  .command('list')
  .description('List jobs')
  .option('-s, --state <state>', 'Filter by state (pending/processing/completed/failed/dead)')
  .action((options) => {
    listCommand(options);
  });

// DLQ commands
program
  .command('dlq <action> [job-id]')
  .description('Manage Dead Letter Queue (list/retry)')
  .action((action, jobId) => {
    dlqCommand(action, jobId);
  });

// Config commands
program
  .command('config <action> [key] [value]')
  .description('Manage configuration (show/set)')
  .action((action, key, value) => {
    configCommand(action, key, value);
  });

// Logs command
program
  .command('logs <job-id>')
  .description('Show job output and execution details')
  .action((jobId) => {
    logsCommand(jobId);
  });

// Parse arguments
program.parse(process.argv);


if (!process.argv.slice(2).length) {
  program.outputHelp();
}