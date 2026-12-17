import {DatabaseSync} from 'node:sqlite';
import {randomUUID} from 'node:crypto';
import {exactRecord} from '../vendor/contracts.mjs';
import {getFixture,getQuestion} from '../vendor/fixtures.mjs';
import {safeLog} from './logs.mjs';

export const LIMITS=Object.freeze({budgetUnits:24,attemptUnits:3,maxAttempts:2,maxQueued:4,maxJobs:100,ratePerMinute:3,deadlineMs:30000,attemptMs:150,retryMs:200,leaseMs:1000});
export class LabError extends Error {constructor(code,status=409){super(code);this.code=code;this.status=status;}}
export class Store {
  constructor(file,{clock=()=>Date.now()}={}) {
    this.clock=clock;this.db=new DatabaseSync(file);
    this.db.exec(`PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=1000;
      CREATE TABLE IF NOT EXISTS settings(id INTEGER PRIMARY KEY CHECK(id=1),active TEXT NOT NULL CHECK(active IN ('v1','v2')),fault TEXT NOT NULL CHECK(fault IN ('none','v2-outage')));
      INSERT OR IGNORE INTO settings VALUES(1,'v1','none');
      CREATE TABLE IF NOT EXISTS jobs(id TEXT PRIMARY KEY,client TEXT NOT NULL,key TEXT NOT NULL,payload TEXT NOT NULL,release TEXT NOT NULL CHECK(release IN ('v1','v2')),fault TEXT NOT NULL,
        state TEXT NOT NULL CHECK(state IN ('queued','running','retry','succeeded','failed','expired')),attempts INTEGER NOT NULL DEFAULT 0 CHECK(attempts BETWEEN 0 AND 2),
        spent INTEGER NOT NULL DEFAULT 0 CHECK(spent>=0),reserved INTEGER NOT NULL CHECK(reserved>=0),created INTEGER NOT NULL,deadline INTEGER NOT NULL,next_at INTEGER NOT NULL,
        lease_until INTEGER,token TEXT,result TEXT,reason TEXT,UNIQUE(client,key));
      CREATE TABLE IF NOT EXISTS events(sequence INTEGER PRIMARY KEY AUTOINCREMENT,at INTEGER NOT NULL,event TEXT NOT NULL);
      CREATE TRIGGER IF NOT EXISTS events_no_update BEFORE UPDATE ON events BEGIN SELECT RAISE(ABORT,'append-only log');END;
      CREATE TRIGGER IF NOT EXISTS events_no_delete BEFORE DELETE ON events BEGIN SELECT RAISE(ABORT,'append-only log');END;`);
  }
  close(){this.db.close();}
  tx(action){this.db.exec('BEGIN IMMEDIATE');try{const r=action();this.db.exec('COMMIT');return r;}catch(error){this.db.exec('ROLLBACK');throw error;}}
  log(event,fields){if(this.db.prepare('SELECT count(*) n FROM events').get().n>=500)throw new LabError('LOCAL_LOG_LIMIT');this.db.prepare('INSERT INTO events(at,event) VALUES(?,?)').run(this.clock(),JSON.stringify(safeLog(event,fields)));}
  get(id){const r=this.db.prepare('SELECT * FROM jobs WHERE id=?').get(id);if(!r)return null;const {token,lease_until,payload,...safe}=r;return {...safe,result:r.result?JSON.parse(r.result):null};}
  health(){const totals=this.db.prepare('SELECT coalesce(sum(spent),0) spent,coalesce(sum(reserved),0) reserved,count(*) jobs FROM jobs').get();return {mode:'local_sqlite_scripted_provider',...this.db.prepare('SELECT active,fault FROM settings WHERE id=1').get(),...totals,budgetUnits:LIMITS.budgetUnits,actualProviderCost:null,executedMoves:0,storageCheck:this.db.prepare('PRAGMA quick_check').get().quick_check};}
  events(){return this.db.prepare('SELECT sequence,at,event FROM events ORDER BY sequence').all().map(r=>({sequence:r.sequence,at:r.at,...JSON.parse(r.event)}));}
  list(){return this.db.prepare('SELECT id FROM jobs ORDER BY created,id').all().map(r=>this.get(r.id));}
  submit(input){
    if(!exactRecord(input,['client','key','questionId','fixtureId','fault'])||!['learner-a','learner-b'].includes(input.client)||typeof input.key!=='string'||!/^[A-Za-z0-9_-]{8,80}$/.test(input.key)||typeof input.questionId!=='string'||typeof input.fixtureId!=='string'||!getQuestion(input.questionId)||!getFixture(input.fixtureId)||!['none','transient_once','outage','timeout'].includes(input.fault))throw new LabError('INVALID_SYNTHETIC_INPUT',400);
    const payload=JSON.stringify({questionId:input.questionId,fixtureId:input.fixtureId,fault:input.fault});
    return this.tx(()=>{
      const old=this.db.prepare('SELECT * FROM jobs WHERE client=? AND key=?').get(input.client,input.key);
      if(old){if(old.payload!==payload)throw new LabError('IDEMPOTENCY_CONFLICT');return {duplicate:true,job:this.get(old.id)};}
      const now=this.clock(),h=this.health();
      if(h.jobs>=LIMITS.maxJobs)throw new LabError('LOCAL_RECORD_LIMIT');
      if(this.db.prepare("SELECT count(*) n FROM jobs WHERE state IN ('queued','running','retry')").get().n>=LIMITS.maxQueued)throw new LabError('QUEUE_LIMIT',429);
      if(this.db.prepare('SELECT count(*) n FROM jobs WHERE client=? AND created>?').get(input.client,now-60000).n>=LIMITS.ratePerMinute)throw new LabError('RATE_LIMIT',429);
      const reserve=LIMITS.attemptUnits*LIMITS.maxAttempts;
      if(h.spent+h.reserved+reserve>LIMITS.budgetUnits)throw new LabError('BUDGET_LIMIT',429);
      const id=randomUUID();
      this.db.prepare('INSERT INTO jobs(id,client,key,payload,release,fault,state,reserved,created,deadline,next_at) VALUES(?,?,?,?,?,?,\'queued\',?,?,?,?)').run(id,input.client,input.key,payload,h.active,input.fault,reserve,now,now+LIMITS.deadlineMs,now);
      this.log('submitted',{jobId:id,release:h.active,reserved:reserve});return {duplicate:false,job:this.get(id)};
    });
  }
  recover(){return this.tx(()=>{
    let count=0;const now=this.clock();
    for(const job of this.db.prepare("SELECT * FROM jobs WHERE state IN ('queued','running','retry') ORDER BY created,id").all()){
      const interrupted=job.state==='running'&&job.lease_until<=now;
      if(interrupted||job.deadline<=now){
        const reason=interrupted?'interrupted_unknown':'deadline';
        this.db.prepare('UPDATE jobs SET state=?,reserved=0,token=NULL,lease_until=NULL,reason=? WHERE id=?').run(interrupted?'failed':'expired',reason,job.id);
        this.log(interrupted?'job_interrupted':'job_expired',{jobId:job.id,reason});count++;
      }
    }
    return count;
  });}
  claim(){this.recover();return this.tx(()=>{
    // One active worker across all processes sharing this DB. No duplicate lease reclaim.
    if(this.db.prepare("SELECT count(*) n FROM jobs WHERE state='running'").get().n)return null;
    const job=this.db.prepare("SELECT * FROM jobs WHERE state IN ('queued','retry') AND next_at<=? ORDER BY created,id LIMIT 1").get(this.clock());
    if(!job)return null;
    const token=randomUUID(),attempt=job.attempts+1;
    this.db.prepare("UPDATE jobs SET state='running',attempts=?,spent=spent+?,reserved=reserved-?,token=?,lease_until=? WHERE id=?").run(attempt,LIMITS.attemptUnits,LIMITS.attemptUnits,token,this.clock()+LIMITS.leaseMs,job.id);
    this.log('attempt_started',{jobId:job.id,attempt,spent:LIMITS.attemptUnits});
    return {...job,attempts:attempt,token,input:JSON.parse(job.payload),releaseFault:this.db.prepare('SELECT fault FROM settings WHERE id=1').get().fault};
  });}
  finish(claim,result,presentation){return this.tx(()=>{
    const job=this.db.prepare('SELECT * FROM jobs WHERE id=?').get(claim.id);
    if(!job||job.state!=='running'||job.token!==claim.token)return {ignored:true};
    const expired=this.clock()>=job.deadline||this.clock()>=job.lease_until;
    const success=['answered','needs_human','suggestion'].includes(result.status);
    const retry=!expired&&!success&&result.reason==='provider_error'&&job.attempts<LIMITS.maxAttempts;
    const state=expired?'expired':success?'succeeded':retry?'retry':'failed';
    const reason=expired?'deadline':retry?'retry':success?(result.status==='needs_human'?'needs_human':'answered'):(['provider_error','total_deadline','max_attempts','card_not_permitted'].includes(result.reason)?result.reason:'policy_stop');
    // A late answer never becomes a success. Unknown/in-flight billing is not refunded.
    const output=expired?{status:'safe_fallback',text:'The local deadline expired. Read the pinned guide or ask a trainer.',release:job.release}:presentation;
    this.db.prepare('UPDATE jobs SET state=?,reserved=?,next_at=?,lease_until=NULL,token=NULL,result=?,reason=? WHERE id=?').run(state,retry?job.reserved:0,this.clock()+LIMITS.retryMs,JSON.stringify(output),reason,job.id);
    this.log('attempt_finished',{jobId:job.id,attempt:job.attempts,reason,spent:job.spent,reserved:retry?job.reserved:0});return {ignored:false,job:this.get(job.id)};
  });}
  release({target,expected,acknowledged}){
    if(!['v1','v2'].includes(target)||!['v1','v2'].includes(expected)||acknowledged!==true)throw new LabError('LOCAL_RELEASE_ACK_REQUIRED',400);
    return this.tx(()=>{const old=this.db.prepare('SELECT active FROM settings WHERE id=1').get().active;if(old!==expected)throw new LabError('RELEASE_CONFLICT');if(target===old)return {active:old,duplicate:true};this.db.prepare('UPDATE settings SET active=? WHERE id=1').run(target);this.log('release_changed',{release:target,reason:'release'});return {active:target,duplicate:false};});
  }
  fault(value){if(!['none','v2-outage'].includes(value))throw new LabError('INVALID_FAULT',400);return this.tx(()=>{this.db.prepare('UPDATE settings SET fault=? WHERE id=1').run(value);this.log('fault_changed',{reason:'fault'});return {fault:value};});}
}
