import test from 'node:test';import {redactEvent} from './redaction.mjs';import {cases} from './redaction.cases.mjs';
for(const [name,check] of cases)test(name,()=>check(redactEvent));
