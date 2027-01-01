import os from 'node:os';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import {workspace} from '../workspace.mjs';
process.env.PH_DATA_DIR=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'ph-test-')),'studio');
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createProductionHouseServer} from '../tooling/production-house/server/server.mjs';

import {launch,outdated,stop,workspaceId} from '../tooling/production-house/open.mjs';

// PH-DATA-002
test('A second shortcut opens the matching workspace and does not start another server',async t=>{
  const workspaceRoot=workspace();
  const server=createProductionHouseServer({workspaceRoot});
  const {port}=await server.listen(); t.after(()=>server.close());
  const options={workspace:workspaceRoot,preferred:port};
  const address='http://127.0.0.1:'+port;
  const check=await fetch(address+'/__production-house/instance',{method:'HEAD'});
  assert.equal(check.status,204);
  assert.equal(check.headers.get('x-ph-workspace'),workspaceId(workspaceRoot));
  assert.notEqual(workspaceId(workspaceRoot),workspaceId(process.cwd()));
  assert.deepEqual(await Promise.all([launch(options),launch(options)]),[address+'/takegrain',address+'/takegrain']);
});

test('PH-DATA-002 a slow first catalog load cannot send a second click to a new port',async t=>{
  const {createServer}=await import('node:http');
  const workspaceRoot=workspace();
  const slow=createServer((_req,res)=>setTimeout(()=>{
    res.writeHead(204,{'x-ph-workspace':workspaceId(workspaceRoot)}); res.end();
  },1400));
  await new Promise(resolve=>slow.listen(0,'127.0.0.1',resolve));
  t.after(()=>slow.close());
  const {port}=slow.address();
  assert.equal(await launch({workspace:workspaceRoot,preferred:port}),'http://127.0.0.1:'+port+'/takegrain');
});

test('PH-DATA-001 stop ends the server of this data folder only, and never for a web page',async t=>{
  const mine=workspace(),other=fs.mkdtempSync(path.join(os.tmpdir(),'ph-other-'));
  fs.mkdirSync(path.join(other,'projects'));
  const servers=[createProductionHouseServer({workspaceRoot:mine}),createProductionHouseServer({workspaceRoot:other})];
  t.after(()=>Promise.all(servers.map(s=>s.close())));
  const [a,b]=await Promise.all(servers.map(s=>s.listen()));
  const url=port=>'http://127.0.0.1:'+port+'/__production-house/stop';
  const id=workspaceId(mine);
  for(const [headers,status] of [[{},403],[{'x-ph-workspace':workspaceId(other)},409],[{'x-ph-workspace':id,origin:'http://127.0.0.1:'+a.port},403],[{'x-ph-workspace':id,origin:'https://example.com'},403]])
    assert.equal((await fetch(url(a.port),{method:'POST',headers})).status,status);
  assert.equal(await stop({workspace:mine,preferred:b.port}),0);
  assert.equal(await stop({workspace:mine,preferred:a.port}),1);
  await assert.rejects(fetch('http://127.0.0.1:'+a.port+'/'));
  assert.equal((await fetch('http://127.0.0.1:'+b.port+'/__production-house/instance',{method:'HEAD'})).status,204);
});

test('PH-DATA-001 opening tells when the running server is older than the files',async t=>{
  const workspaceRoot=workspace(),server=createProductionHouseServer({workspaceRoot});
  const {port}=await server.listen(); t.after(()=>server.close());
  const address='http://127.0.0.1:'+port+'/takegrain';
  assert.equal(await outdated(address,Date.now()-60_000),false);
  assert.equal(await outdated(address,Date.now()+60_000),true);
});

test('PH-DATA-001 a server too busy to answer is reported, not denied',async t=>{
  const workspaceRoot=workspace(),slow=http.createServer(()=>{});
  await new Promise(done=>slow.listen(0,'127.0.0.1',done));
  t.after(()=>{slow.closeAllConnections();slow.close();});
  await assert.rejects(stop({workspace:workspaceRoot,preferred:slow.address().port,timeout:200}),/did not answer/);
});
