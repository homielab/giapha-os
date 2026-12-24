// core/ — pure logic: data shapes, validation, calculations (kinship, lunar dates, statistics).
// No I/O and no framework: code here imports only from core/ and takes its data as arguments,
// so it runs the same on the server, in the browser and in tests.
// See docs/architecture.md.
export * from './schema'
