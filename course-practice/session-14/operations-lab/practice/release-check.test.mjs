import test from 'node:test';import {maySwitch} from './release-check.mjs';import {cases} from './release-check.cases.mjs';
for(const [name,check] of cases)test(name,()=>check(maySwitch));
