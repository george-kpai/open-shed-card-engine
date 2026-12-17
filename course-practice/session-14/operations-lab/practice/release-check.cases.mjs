import assert from 'node:assert/strict';
const hash='a'.repeat(64);
export const cases=[
  ['matching reviewed digest and acknowledgement permit local switch',fn=>assert.equal(fn({acknowledged:true,expectedHash:hash,actualHash:hash}),true)],
  ['no acknowledgement blocks switch',fn=>assert.equal(fn({acknowledged:false,expectedHash:hash,actualHash:hash}),false)],
  ['changed release bytes block switch',fn=>assert.equal(fn({acknowledged:true,expectedHash:hash,actualHash:'b'.repeat(64)}),false)],
  ['missing digest is not a matching reviewed release',fn=>assert.equal(fn({acknowledged:true}),false)]
];
