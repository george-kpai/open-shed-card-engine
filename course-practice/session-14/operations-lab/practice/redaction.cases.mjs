import assert from 'node:assert/strict';
export const cases=[
  ['safe event remains readable',fn=>assert.deepEqual(fn({event:'attempt',attempt:1}),{event:'attempt',attempt:1})],
  ['prompt content is never logged',fn=>assert.deepEqual(fn({event:'attempt',attempt:1,prompt:'PRIVATE FIXTURE MARKER'}),{event:'attempt',attempt:1})],
  ['raw exceptions are never logged',fn=>assert.deepEqual(fn({event:'failure',error:'secret=PRIVATE FIXTURE MARKER'}),{event:'failure'})],
  ['future fields are excluded by default',fn=>assert.deepEqual(fn({event:'failure',newField:'PRIVATE FIXTURE MARKER'}),{event:'failure'})]
];
