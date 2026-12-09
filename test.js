const { exec } = require('child_process');
exec('node ./smoke-test.cjs ./healthcare-sti-test-card.html --min-cards 8', (error, stdout, stderr) => {
  if (error) {
    console.error('Error:', error);
    console.error(stdout);
    console.error(stderr);
  } else {
    console.log('Success:', stdout);
  }
});