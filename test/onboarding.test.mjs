// PH-DATA-001 · Exercise the same CLI a first-time user hands to an AI.
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {APP} from '../workspace.mjs';

function sandbox(t) {
  const home=fs.mkdtempSync(path.join(os.tmpdir(),'ph first run '));
  t.after(()=>fs.rmSync(home,{recursive:true,force:true}));
  const data=path.join(home,'Kho cá nhân','Data');
  const env={...process.env,HOME:home,USERPROFILE:home,PH_DATA_DIR:data};
  const run=(...args)=>spawnSync(process.execPath,[path.join(APP,'ph.mjs'),...args],
    {cwd:home,env,encoding:'utf8',timeout:20000});
  function ok(...args) {
    const result=run(...args);
    assert.equal(result.status,0,result.stderr);
    return JSON.parse(result.stdout);
  }
  return {home,data,run,ok};
}

test('Read-only preflight leaves the user free to choose an empty workspace',t=>{
  const {home,data,ok}=sandbox(t);
  const before=ok('doctor','--check');
  assert.deepEqual(fs.readdirSync(home),[]);
  assert.equal(before.state,'uninitialized');
  assert.equal(before.library,null);
  assert.equal(before.sampleProjects,null);
  assert.equal(before.preview.optional,true);
  assert.equal(before.web.routes.videos,'#catalog');
  assert.equal(before.data,path.join(fs.realpathSync(home),'Kho cá nhân','Data'));
  ok('init','--empty');
  const after=ok('doctor','--check');
  assert.equal(after.state,'ready');
  assert.ok(after.library>0);
  assert.equal(after.learned,0);
  assert.deepEqual(after.sampleProjects,[]);
  assert.deepEqual(fs.readdirSync(path.join(data,'projects')),[]);
});

test('A mistyped flag or unrelated folder cannot silently seed a workspace',t=>{
  const {data,run}=sandbox(t);
  for (const args of [['doctro','--check'],['list','--summry']]) {
    assert.equal(run(...args).status,2);
    assert.equal(fs.existsSync(data),false);
  }
  for (const args of [['doctor','--chek'],['init','--empt'],['doctor','--check','--extra']]) {
    assert.equal(run(...args).status,1);
    assert.equal(fs.existsSync(data),false);
  }
  fs.mkdirSync(data,{recursive:true});
  fs.writeFileSync(path.join(data,'keep.txt'),'owner');
  const check=run('doctor','--check');
  assert.equal(check.status,1);
  assert.match(JSON.parse(check.stderr).error,/Unrecognized/);
  assert.deepEqual(fs.readdirSync(data),['keep.txt']);
});

test('Default first run still seeds both films and restores the README mix',t=>{
  const {data,ok}=sandbox(t);
  const first=ok('doctor');
  assert.equal(first.state,'ready');
  assert.equal(first.mode,'local');
  assert.deepEqual(first.sampleProjects,['pop','bloom']);
  assert.deepEqual(fs.readdirSync(path.join(data,'projects','demo')).sort(),['bloom','pop']);
  const mix=ok('style','mix','Quán cà phê','POP.=Camera','BLOOM.=Chất liệu');
  assert.deepEqual(mix.ingredients.map(i=>i.role),['Camera','Chất liệu']);
  assert.match(mix.text,/Camera · POP\./);
  assert.match(mix.text,/Material · BLOOM\./);
  assert.equal(ok('doctor','--check').library,first.library);
});

test('PH-DATA-003 assistant plans offline and preserves project progress across AI sessions',t=>{
  const {data,ok,run}=sandbox(t);
  ok('init','--empty');
  const idea='20-second vertical perfume ad, glass bottle, no text';
  assert.equal(ok('project','plan','zxqv blorp').status,'needs-detail');
  const preview=ok('project','plan',idea);
  assert.equal(preview.language,'en');
  assert.match(preview.scenes[0].action,/bottle/);
  assert.deepEqual(preview.scenes.map(s=>[s.start,s.end]),[[0,5],[5,10],[10,15],[15,20]]);
  assert.equal(preview.ingredients[0].key,'style:glass-product');
  assert.ok(preview.ingredients.every(x=>x.why && x.role!=='Chữ'));
  assert.ok(preview.scenes.every(s=>preview.ingredients.some(x=>x.key===s.cue)));
  assert.deepEqual(fs.readdirSync(path.join(data,'projects')),[]);
  const plan=ok('project','create','Robot đồ chơi 12 giây, khổ dọc, không âm thanh');
  assert.equal(plan.language,'vi');
  assert.equal(plan.format.ratio,'9:16');
  assert.match(plan.scenes[0].action,/Robot/);
  assert.ok(!plan.ingredients.some(x=>x.role==='Âm thanh'));
  const slug=plan.slug,dir=path.join(data,'projects/local',slug);
  const file=name=>JSON.parse(fs.readFileSync(path.join(dir,name)));
  assert.equal(file('source/brief.json').durationSeconds,12);
  assert.equal(file('source/style-recipe.json').ingredients[0].key,plan.ingredients[0].key);
  assert.equal(plan.next,'script');
  const saved=ok('project','step',slug,'1','script','done');
  assert.equal(saved.next,'assets');
  assert.match(run('project','step',slug,'1','assets','done').stderr,/stale_plan/);
  assert.equal(run('project','show','../demo').status,1);
  ok('project','step',slug,'2','shot-1','done');
  ok('project','step',slug,'3','edit','done');
  ok('project','revise',slug,'4','shot-1','Robot khẽ mở mắt.');
  const revised=ok('project','show',slug);
  assert.equal(revised.scenes[0].action,'Robot khẽ mở mắt.');
  assert.deepEqual(revised.done,['script']);
  assert.equal(file('video.json').status,'draft');
  assert.equal(fs.existsSync(path.join(dir,'publish')),false);
});

test('PH-DATA-003 assistant can write a custom timed storyboard only against the selected recipe',t=>{
  const {data,ok,home}=sandbox(t);
  ok('init','--empty');
  const idea='15s vertical coffee ad';
  const {fingerprint,ingredients}=ok('project','plan',idea);
  function create(scenes){
    return spawnSync(process.execPath,[path.join(APP,'ph.mjs'),'project','create','--json'],{
      cwd:home,env:{...process.env,HOME:home,USERPROFILE:home,PH_DATA_DIR:data},encoding:'utf8',timeout:10000,
      input:JSON.stringify({idea,title:'Morning light',fingerprint,scenes})
    });
  }
  const shots=[{end:3,action:'Steam crosses the window.'},{end:15,action:'Reveal the cup.',cue:ingredients[0].key}];
  assert.equal(create(shots.slice(0,1)).status,1);
  assert.equal(create([...shots].reverse()).status,1);
  assert.equal(create([{end:15,action:'Hold.',cue:'style:missing'}]).status,1);
  assert.deepEqual(fs.readdirSync(path.join(data,'projects')),[]);
  const result=create(shots);
  assert.equal(result.status,0,result.stderr);
  const plan=JSON.parse(result.stdout);
  assert.equal(plan.title,'Morning light');
  assert.equal(plan.scenes[1].start,3);
  assert.equal(plan.tasks.length,6);
});
