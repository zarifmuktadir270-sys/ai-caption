import { parseSRT, parseVTT, generateSRT, generateVTT, formatSRTTime, formatVTTTime } from './AppContext.jsx';

function assert(condition, message) {
  if (!condition) {
    throw new Error(message || 'Assertion failed');
  }
}

console.log('--- Running SRT / VTT Parser & Generator Unit Tests ---');

// Test 1: SRT Parsing
try {
  const srtText = `1
00:00:01,100 --> 00:00:03,500
Hello World!

2
00:00:04,250 --> 00:00:07,000
This is a test.`;

  const parsed = parseSRT(srtText);
  assert(parsed.length === 2, `Expected 2 segments, got ${parsed.length}`);
  assert(parsed[0].start === 1100, `Expected start 1100, got ${parsed[0].start}`);
  assert(parsed[0].end === 3500, `Expected end 3500, got ${parsed[0].end}`);
  assert(parsed[0].text === 'Hello World!', `Expected text 'Hello World!', got '${parsed[0].text}'`);
  assert(parsed[1].start === 4250, `Expected start 4250, got ${parsed[1].start}`);
  assert(parsed[1].end === 7000, `Expected end 7000, got ${parsed[1].end}`);
  assert(parsed[1].text === 'This is a test.', `Expected text 'This is a test.', got '${parsed[1].text}'`);
  console.log('[PASS] SRT Parser unit test');
} catch (e) {
  console.error('[FAIL] SRT Parser unit test:', e.message);
  process.exit(1);
}

// Test 2: VTT Parsing (with and without hours)
try {
  const vttText = `WEBVTT

1
00:00:01.100 --> 00:00:03.500
Hello VTT!

2
01:05.200 --> 01:08.500
Hours optional test.`;

  const parsed = parseVTT(vttText);
  assert(parsed.length === 2, `Expected 2 segments, got ${parsed.length}`);
  assert(parsed[0].start === 1100, `Expected start 1100, got ${parsed[0].start}`);
  assert(parsed[0].end === 3500, `Expected end 3500, got ${parsed[0].end}`);
  assert(parsed[0].text === 'Hello VTT!', `Expected text 'Hello VTT!', got '${parsed[0].text}'`);
  assert(parsed[1].start === 65200, `Expected start 65200, got ${parsed[1].start}`);
  assert(parsed[1].end === 68500, `Expected end 68500, got ${parsed[1].end}`);
  assert(parsed[1].text === 'Hours optional test.', `Expected text 'Hours optional test.', got '${parsed[1].text}'`);
  console.log('[PASS] VTT Parser unit test');
} catch (e) {
  console.error('[FAIL] VTT Parser unit test:', e.message);
  process.exit(1);
}

// Test 3: SRT Generation
try {
  const captions = [
    { id: '1', start: 1100, end: 3500, text: 'Hello World!' },
    { id: '2', start: 4250, end: 7000, text: 'This is a test.' },
  ];
  const generated = generateSRT(captions);
  const expected = `1
00:00:01,100 --> 00:00:03,500
Hello World!

2
00:00:04,250 --> 00:00:07,000
This is a test.`;
  assert(generated.trim() === expected.trim(), `Expected:\n${expected}\n\nGot:\n${generated}`);
  console.log('[PASS] SRT Generator unit test');
} catch (e) {
  console.error('[FAIL] SRT Generator unit test:', e.message);
  process.exit(1);
}

// Test 4: VTT Generation
try {
  const captions = [
    { id: '1', start: 1100, end: 3500, text: 'Hello VTT!' },
    { id: '2', start: 65200, end: 68500, text: 'Hours optional test.' },
  ];
  const generated = generateVTT(captions);
  const expected = `WEBVTT

1
00:00:01.100 --> 00:00:03.500
Hello VTT!

2
00:01:05.200 --> 00:01:08.500
Hours optional test.`;
  assert(generated.trim() === expected.trim(), `Expected:\n${expected}\n\nGot:\n${generated}`);
  console.log('[PASS] VTT Generator unit test');
} catch (e) {
  console.error('[FAIL] VTT Generator unit test:', e.message);
  process.exit(1);
}

console.log('--- All Unit Tests Passed Successfully ---');
