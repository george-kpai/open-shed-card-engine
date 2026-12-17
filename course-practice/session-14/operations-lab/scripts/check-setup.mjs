import {DatabaseSync} from 'node:sqlite';import {verifyReleases} from '../src/lab.mjs';
if(process.versions.node!=='22.14.0')throw new Error('Prepared Node 22.14.0 required. Ask your trainer; do not install dependencies.');
const db=new DatabaseSync(':memory:');db.exec('CREATE TABLE probe(id INTEGER)');db.close();
console.log(JSON.stringify({ready:true,node:process.version,dependencies:'none',releaseHashes:await verifyReleases(),mode:'local SQLite and scripted provider; not cloud or AI evidence'}));
