const runSimpleStorageTest = require('./TestCases/SimpleStorageTest');

(async () => {
  try {
    await runSimpleStorageTest();
    console.log('All tests passed.');
    process.exit(0);
  } catch (e) {
    console.error('Tests failed:', e);
    process.exit(1);
  }
})();
