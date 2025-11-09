const config = require('../config/Config');


function configCommand(action, key, value) {
  try {
    if (action === 'show') {
     
      const allConfig = config.getAll();

      console.log('\n=== Configuration ===\n');
      console.log(`max-retries:         ${allConfig.max_retries}`);
      console.log(`backoff-base:        ${allConfig.backoff_base}`);
      console.log(`worker-poll-interval: ${allConfig.worker_poll_interval}ms`);
      console.log('');

    } else if (action === 'set') {
     
      if (!key || value === undefined) {
        console.error('Error: Key and value are required');
        console.log('Usage: queuectl config set <key> <value>');
        console.log('Example: queuectl config set max-retries 5');
        process.exit(1);
      }

      const configKey = key.replace(/-/g, '_');

      const numValue = parseInt(value, 10);
      if (isNaN(numValue) || numValue < 0) {
        console.error('Error: Value must be a positive number');
        process.exit(1);
      }

      try {
        config.set(configKey, numValue);
        console.log(`✓ Configuration updated`);
        console.log(`  ${key}: ${numValue}`);
      } catch (error) {
        console.error(`Error: ${error.message}`);
        console.log('Valid keys: max-retries, backoff-base, worker-poll-interval');
        process.exit(1);
      }

    } else {
      console.error(`Error: Unknown action "${action}"`);
      console.log('Usage: queuectl config show');
      console.log('       queuectl config set <key> <value>');
      process.exit(1);
    }

  } catch (error) {
    console.error('Error with config command:', error.message);
    process.exit(1);
  }
}

module.exports = configCommand;