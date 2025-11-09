//basic test

const { execSync } = require('child_process');

console.log('=== QueueCTL Basic Tests ===\n');

function run(command) {
  console.log(`> ${command}`);
  try {
    const output = execSync(command, { encoding: 'utf8' });
    console.log(output);
    return output;
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function runTests() {
  try {
    console.log('Test 1: Show initial status');
    run('node bin/queuectl.js status');

    console.log('\nTest 2: Enqueue a simple job');
    run('node bin/queuectl.js enqueue \'{"command":"echo Hello from QueueCTL"}\'');

    console.log('\nTest 3: Enqueue a job that will fail');
    run('node bin/queuectl.js enqueue \'{"command":"exit 1","max_retries":2}\'');

    console.log('\nTest 4: List pending jobs');
    run('node bin/queuectl.js list --state pending');

    console.log('\nTest 5: Show configuration');
    run('node bin/queuectl.js config show');

    console.log('\nTest 6: Update configuration');
    run('node bin/queuectl.js config set max-retries 5');
    run('node bin/queuectl.js config show');

    console.log('\nTest 7: Start workers');
    run('node bin/queuectl.js worker start --count 2');

    console.log('\nWaiting 5 seconds for jobs to process...');
    await sleep(5000);

    console.log('\nTest 8: Check status after processing');
    run('node bin/queuectl.js status');

    console.log('\nTest 9: List completed jobs');
    run('node bin/queuectl.js list --state completed');

    console.log('\nTest 10: Check DLQ');
    run('node bin/queuectl.js dlq list');

    console.log('\nTest 11: Stop workers');
    run('node bin/queuectl.js worker stop');

    console.log('\n✓ All tests completed successfully!\n');

  } catch (error) {
    console.error('\n✗ Tests failed:', error.message);
    process.exit(1);
  }
}

runTests();