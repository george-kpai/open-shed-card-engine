import {mkdir,mkdtemp,writeFile} from 'node:fs/promises';import {fileURLToPath} from 'node:url';import path from 'node:path';import assert from 'node:assert/strict';import {setTimeout as delay} from 'node:timers/promises';import {createLab} from '../src/lab.mjs';
if(process.versions.node!=='22.14.0')throw new Error('Use Node 22.14.0');
const base=fileURLToPath(new URL('../.lab-state/',import.meta.url));await mkdir(base,{recursive:true});const dir=await mkdtemp(path.join(base,'rehearsal-')),file=path.join(dir,'state.sqlite');let lab=await createLab(file);const observations=[];
const note=(step,value)=>{observations.push({step,value});console.log(JSON.stringify({step,value}));};
const input=(key,client='learner-a',fault='none')=>({client,key,questionId:'players',fixtureId:'red-turn',fault});
try{
  const first=lab.store.submit(input('baseline-001'));note('v1_submit',first);note('v1_smoke',await lab.tick());assert.equal(lab.store.get(first.job.id).result.release,'v1');
  note('same_key_no_second_job',lab.store.submit(input('baseline-001')));assert.equal(lab.store.list().length,1);
  const before=lab.store.get(first.job.id);lab.close();lab=await createLab(file);assert.deepEqual(lab.store.get(first.job.id),before);note('restart_preserved_job',before.id);
  note('local_v2_switch',await lab.release({target:'v2',expected:'v1',acknowledged:true}));
  const second=lab.store.submit(input('v2-smoke-001'));await lab.tick();assert.equal(lab.store.get(second.job.id).result.presentation,'structured');note('v2_smoke',lab.store.get(second.job.id));
  note('injected_release_fault',lab.store.fault('v2-outage'));const failure=lab.store.submit(input('v2-failure-001','learner-b'));await lab.tick();await delay(220);await lab.tick();assert.equal(lab.store.get(failure.job.id).state,'failed');note('v2_failure_and_fallback',lab.store.get(failure.job.id));
  const historical=lab.store.list();note('local_rollback',await lab.release({target:'v1',expected:'v2',acknowledged:true}));assert.deepEqual(lab.store.list(),historical);
  const recovered=lab.store.submit(input('rollback-smoke-001','learner-b'));await lab.tick();assert.equal(lab.store.get(recovered.job.id).state,'succeeded');assert.equal(lab.store.get(recovered.job.id).result.release,'v1');note('rollback_smoke',lab.store.get(recovered.job.id));
  note('health',lab.store.health());assert.equal(lab.store.health().reserved,0);assert.equal(lab.store.health().spent,15);assert.equal(lab.store.health().jobs,4);
  const evidence={mode:'actual local scripted rehearsal; no model, CI or cloud deployment',operator:'scripted acceptance sequence, not a human approval',node:process.version,releaseHashes:lab.hashes,observations,events:lab.store.events(),limitations:['No actual provider usage or billing','No cloud/Hub/CI/deployed commit verification','No database schema rollback; component-only switch','No browser, Windows, multi-host or learner-trainer journey proof']};
  await writeFile(path.join(dir,'evidence.json'),JSON.stringify(evidence,null,2)+'\n',{flag:'wx'});note('evidence_directory',dir);
}finally{lab.close();}
