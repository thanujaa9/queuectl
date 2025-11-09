const Worker = require('./Worker');

const workerId = process.argv[2] || '1';

const worker = new Worker(`worker-${workerId}`);

process.on('SIGTERM', () => {
  console.log(`[Worker ${workerId}] Received SIGTERM, shutting down gracefully...`);
  worker.stop();
  setTimeout(() => {
    process.exit(0);
  }, 5000); 
});

process.on('SIGINT', () => {
  console.log(`[Worker ${workerId}] Received SIGINT, shutting down gracefully...`);
  worker.stop();
  
  setTimeout(() => {
    process.exit(0);
  }, 5000);
});

worker.start();