import {createServer} from 'node:http';
import {readFile,mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {createLab} from './src/lab.mjs';
import {LabError} from './src/store.mjs';
import {exactRecord} from './vendor/contracts.mjs';
const root=new URL('./',import.meta.url),assets=new Map([['/',['index.html','text/html']],['/app.mjs',['app.mjs','text/javascript']],['/style.css',['style.css','text/css']]]);
export function makeServer(lab){return createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'");
  res.setHeader('Permissions-Policy','camera=(),microphone=(),geolocation=()');
  const origin=`http://127.0.0.1:${res.socket.localPort}`;
  const json=(status,value)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(value));};
  try{
    if(req.headers.host!==origin.slice(7)||req.headers.origin&&req.headers.origin!==origin)throw new LabError('ORIGIN_DENIED',403);
    if(req.method==='GET'){
      if(req.url==='/api/health')return json(200,{...lab.store.health(),releaseHashes:lab.hashes});
      if(req.url==='/api/state')return json(200,{health:{...lab.store.health(),releaseHashes:lab.hashes},jobs:lab.store.list(),events:lab.store.events()});
      const asset=assets.get(req.url);if(!asset)throw new LabError('NOT_FOUND',404);
      res.writeHead(200,{'Content-Type':`${asset[1]}; charset=utf-8`});return res.end(await readFile(new URL(asset[0],root)));
    }
    if(req.method!=='POST'||req.headers.origin!==origin||req.headers['x-open-shed-lab']!=='1'||req.headers['content-type']!=='application/json')throw new LabError('MUTATION_DENIED',403);
    let size=0;const chunks=[];for await(const part of req){size+=part.length;if(size>1024)throw new LabError('BODY_LIMIT',413);chunks.push(part);}
    let body;try{body=JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{throw new LabError('INVALID_JSON',400);}
    if(req.url==='/api/jobs')return json(200,lab.store.submit(body));
    if(req.url==='/api/tick'&&exactRecord(body,[]))return json(200,await lab.tick());
    if(req.url==='/api/recover'&&exactRecord(body,[]))return json(200,{recovered:lab.store.recover()});
    if(req.url==='/api/release'&&exactRecord(body,['target','expected','acknowledged']))return json(200,await lab.release(body));
    if(req.url==='/api/fault'&&exactRecord(body,['fault']))return json(200,lab.store.fault(body.fault));
    throw new LabError('INVALID_OPERATION',400);
  }catch(error){json(error instanceof LabError?error.status:503,{error:error instanceof LabError?error.code:'LOCAL_OPERATION_FAILED',note:'No raw request or exception is logged.'});}
});}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  if(process.versions.node!=='22.14.0')throw new Error('Use prepared Node 22.14.0; no installation required.');
  const port=Number(process.argv[2]??8799);if(!Number.isInteger(port)||port<1024||port>65535)throw new Error('Use a port from 1024 to 65535');
  const folder=new URL('.lab-state/',root);await mkdir(folder,{recursive:true});
  const lab=await createLab(fileURLToPath(new URL('operations.sqlite',folder)));lab.store.recover();
  const server=makeServer(lab);server.listen(port,'127.0.0.1',()=>console.log(`Local staging only: http://127.0.0.1:${port}; scripted provider, no cloud deployment. Ctrl+C stops; SQLite data stays in .lab-state.`));
  process.on('SIGINT',()=>server.close(()=>{lab.close();process.exit(0);}));
}
