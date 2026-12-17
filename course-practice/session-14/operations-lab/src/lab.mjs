import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {Store,LabError,LIMITS} from './store.mjs';
import {runCoach} from '../vendor/coach.mjs';
import {createFixtureProvider} from '../vendor/provider.mjs';
import {getQuestion} from '../vendor/fixtures.mjs';
import {decision} from '../vendor/contracts.mjs';
const root=new URL('../',import.meta.url);
export async function verifyReleases(){
  const manifest=JSON.parse(await readFile(new URL('release-manifest.json',root),'utf8'));
  for(const version of ['v1','v2']){
    const bytes=await readFile(new URL(`releases/${version}.mjs`,root));
    if(createHash('sha256').update(bytes).digest('hex')!==manifest[version])throw new LabError('RELEASE_INTEGRITY_FAILED',503);
  }
  return manifest;
}
export async function createLab(file,options={}){
  const hashes=await verifyReleases();
  const releases={v1:await import('../releases/v1.mjs'),v2:await import('../releases/v2.mjs')};
  const store=new Store(file,options);
  return {store,hashes,close:()=>store.close(),async release(input){await verifyReleases();return {...store.release(input),releaseSha256:hashes[input.target]};},async tick(){
    const job=store.claim();if(!job)return {claimed:false};
    const q=getQuestion(job.input.questionId);
    const outage=job.input.fault==='outage'||job.release==='v2'&&job.releaseFault==='v2-outage'||job.input.fault==='transient_once'&&job.attempts===1;
    const entry=job.input.fault==='timeout'?{stall:true}:outage?{error:true}:{value:q.expectedKind==='ask'?decision('ask'):q.expectedKind==='suggest'?decision('suggest','turn',job.input.fixtureId==='blue-turn'?'practice-blue-9':'practice-red-3'):decision('explain',q.expectedRule)};
    let result;
    try{result=await runCoach({questionId:job.input.questionId,fixtureId:job.input.fixtureId},{provider:createFixtureProvider([entry]),limits:{maxAttempts:1,maxToolCalls:1,totalMs:Math.max(1,Math.min(LIMITS.attemptMs,job.deadline-store.clock()))}});}
    catch {result={status:'stopped',reason:'provider_error'};}
    const presentation={...releases[job.release].present(result),mode:'offline_scripted_fixture',coachStatus:result.status,providerCost:null,simulatedAttemptUnits:LIMITS.attemptUnits,executedMoves:0};
    return {claimed:true,...store.finish(job,result,presentation)};
  }};
}
