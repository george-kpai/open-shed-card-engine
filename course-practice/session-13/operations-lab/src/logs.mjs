const EVENTS=new Set(['submitted','attempt_started','attempt_finished','job_expired','job_interrupted','release_changed','fault_changed']);
const REASONS=new Set(['answered','needs_human','provider_error','total_deadline','max_attempts','card_not_permitted','policy_stop','deadline','interrupted_unknown','retry','release','fault']);
export function safeLog(event,fields={}) {
  if(!EVENTS.has(event))throw new Error('Unknown log event');
  const safe={event};
  if(typeof fields.jobId==='string' && /^[a-f0-9-]{36}$/.test(fields.jobId))safe.jobId=fields.jobId;
  if(['v1','v2'].includes(fields.release))safe.release=fields.release;
  if(REASONS.has(fields.reason))safe.reason=fields.reason;
  for(const key of ['attempt','spent','reserved'])if(Number.isSafeInteger(fields[key])&&fields[key]>=0&&fields[key]<=100000)safe[key]=fields[key];
  return safe; // No prompts, transcripts, raw errors, headers, tokens, names or filesystem paths.
}
