// First run on a fresh clone: suggestions, prompts, tools, project type, counts and local access tell the truth.
import './empty-home.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {APP,createDraft,json,workspace} from '../workspace.mjs';
import {FEEDBACK_KEY,feedbackEntry,feedbackPrompt} from '../tooling/production-house/projector/feedback-basket.mjs';
import {createFeedbackBasket} from '../tooling/production-house/projector/feedback-basket-ui.mjs';
import {promptReady} from '../tooling/production-house/projector/knowledge-library.mjs';
import {catalog} from '../tools/catalog.mjs';
import {createProductionHouseServer} from '../tooling/production-house/server/server.mjs';
import {styleCommand} from '../tooling/video/learn-style.mjs';
import {readIdea} from '../tooling/production-house/projector/style-intent.mjs';
import {directions,roles,storedRole} from '../tooling/production-house/projector/style-mix.mjs';
import {inLanguage,requestLanguage} from '../tools/cli-language.mjs';

const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'ph first run '));
process.env.PH_DATA_DIR=path.join(tmp,'local');
test.after(()=>fs.rmSync(tmp,{recursive:true,force:true}));

const suggest=brief=>styleCommand(workspace(),['suggest',brief]);
const POP='style:toy-pop-35-20261221',BLOOM='style:toy-mix-35-20261221';

test('PH-UI-001 a stray syllable is not a match, a phrase is',async()=>{
  const estate=await suggest('bất động sản cao cấp');
  assert.equal(estate[0].match,'cao cấp');
  assert.ok(estate.some(r=>r.why.includes('Luxurious')),JSON.stringify(estate.map(r=>r.why)));
  assert.ok(estate.every(r=>![POP,BLOOM].includes(r.key)),JSON.stringify(estate.map(r=>[r.key,r.match])));
  const toys=await suggest('đồ chơi 3D nảy theo nhạc');
  assert.equal(toys[0].key,POP);
  assert.equal(toys[0].match,'đồ chơi');
});
test('PH-UI-001 accents separate words when the brief has them',async()=>{
  const keys=async brief=>(await suggest(brief)).filter(r=>r.match).map(r=>r.key);
  assert.ok(!(await keys('kinh doanh quán cà phê')).includes('style:glass-product'));
  assert.ok(!(await keys('lên lịch họp tuần này')).includes('style:knitted-yarn-world'));
  assert.ok((await keys('chai nước hoa bằng kính')).includes('style:glass-product'));
  // Typed without accents, the same cue still answers.
  assert.equal((await suggest('do choi go'))[0].match,'đồ chơi');
});
test('PH-UI-001 a brief with no match says so and still gives starting points',async()=>{
  const rows=await suggest('zxqv blorp');
  assert.equal(rows.length,3);
  for(const row of rows) {
    assert.equal(row.match,null);
    assert.match(row.reason,/No card fits this description yet/);
  }
  assert.ok((await suggest('đồ chơi')).every(r=>!('reason' in r)));
});
test('PH-UI-001 the near-match search keeps a no-match empty instead of listing the library',async()=>{
  const items=[{kind:'style',id:'plain',title:'Plain',summary:'chuyển động của sản phẩm'}];
  assert.deepEqual(directions(items,'bất động sản',items.length),[]);
  assert.equal(directions(items,'sản phẩm mới',items.length)[0].match,'sản phẩm');
});

const post={type:'post',title:'Bloom ra mắt',channel:'youtube:garden',routeId:'yt-1',state:'draft',approval:'draft',when:'2027-01-20T02:00:00.000Z',whenVn:'2027-01-20 09:00',variant:'primary',mode:'manual',url:'',postKey:'demo/bloom',folder:'projects/demo/bloom'};
const film={type:'video',title:'Bloom',ownerPath:'projects/demo/bloom',stage:'Dựng',series:'',episode:null,productionKey:'demo/bloom'};
const notes=[...['move','time','approve','status','other'].map((kind,i)=>({key:'p'+i,type:'post',kind,text:kind==='approve'?'':'Xem lại',subject:post})),
  ...['approve','status','fix','other'].map((kind,i)=>({key:'v'+i,type:'video',kind,text:'Xem lại',subject:film,...(i?{}:{id:'note-1',changed:[{field:'stage',label:'Giai đoạn',from:'Dựng',to:'QA'}]})}))];
const now=new Date('2027-01-10T00:00:00Z');
/** Every command a text tells its reader to run must exist in this repository. */
function assertCommandsExist(text) {
  const scripts=json(path.join(APP,'package.json')).scripts;
  for(const [,name] of text.matchAll(/npm run ([\w:-]+)/g)) assert.ok(scripts[name],'npm run '+name);
  for(const [,file] of text.matchAll(/((?:tooling|tools|shared)\/[\w./-]+\.(?:mjs|json))/g)) assert.ok(fs.existsSync(path.join(APP,file)),file);
  assert.doesNotMatch(text,/(^|[^/\w])production-house (?:run|runs|verify|list|feedback)\b/);
}
test('PH-UI-001 the feedback prompt names only what a clone has, and leaves approval to the owner',()=>{
  const text=feedbackPrompt(notes,{now});
  assertCommandsExist(text);
  assert.doesNotMatch(text,/media-forge|publish:|Buffer|cli\.mjs/);
  // Only posts of a video's plan can carry a note. The channel store does not hold them.
  assert.doesNotMatch(text,/ph\.mjs channels/);
  assert.match(text,/edit `schedule` in the `routeId: yt-1` entry in `projects\/demo\/bloom\/publish\/publish-plan\.json`/);
  assert.match(text,/already approved or sent, stop and ask the owner/);
  assert.match(text,/without editing `approval`/);
  assert.doesNotMatch(text,/posting rules|change the status/);
  assert.match(text,/node ph\.mjs verify --production projects\/demo\/bloom/);
  assert.match(text,/node ph\.mjs feedback --done/);
});
test('PH-UI-001 in Vietnamese, a connected studio keeps the feedback prompt of 848d854 except for the brand',()=>{
  // The language is read once at import, so Vietnamese needs a process of its own.
  const text=execFileSync(process.execPath,['--input-type=module','-e',`
    Object.defineProperty(globalThis,'localStorage',{value:{getItem:()=>'vi'}});
    const {feedbackPrompt}=await import('./tooling/production-house/projector/feedback-basket.mjs');
    process.stdout.write(feedbackPrompt(${JSON.stringify(notes)},{now:new Date(${now.getTime()}),studio:true}));`],{cwd:APP,encoding:'utf8'});
  assert.match(text, /Khóa video trong TakeGrain \(production key\)/);
  const legacy=text.replaceAll('Khóa video trong TakeGrain (production key)', 'Khóa video trong PH (production key)');
  assert.equal(createHash('sha256').update(legacy).digest('hex'),'001dd6107cf31eb63ac656c1db6261141852be71c15f5c3c345c7069ad12d34b');
});
/** Run a script as a user with their own home, on local data or on a connected studio. */
function asUser(home,script,...args) {
  const env={...process.env,HOME:home,USERPROFILE:home};delete env.PH_DATA_DIR;
  return execFileSync(process.execPath,args.length?[path.join(APP,'ph.mjs'),...args]:['--input-type=module','-e',script],{cwd:APP,env,encoding:'utf8'});
}
function studioHome(name,files={}) {
  const home=path.join(tmp,name),studio=path.join(tmp,name+' studio');
  fs.mkdirSync(home);
  for(const [file,body] of Object.entries({'projects/.keep':'','shared/video/knowledge.json':'{}',...files})) {
    fs.mkdirSync(path.dirname(path.join(studio,file)),{recursive:true});fs.writeFileSync(path.join(studio,file),body);
  }
  asUser(home,'','connect-studio',studio,'--trust-code');
  return {home,studio:fs.realpathSync(studio)};
}
const toolsOf=root=>`
  import {buildWorkspace} from './tooling/production-house/workspace/model.mjs';
  import {createDraft} from './workspace.mjs';
  createDraft(${JSON.stringify(root)},'tools','Tools');
  const w=buildWorkspace({workspaceRoot:${JSON.stringify(root)},production:{ownerPath:'projects/local/tools',findings:[]}});
  console.log(JSON.stringify({recipe:w.recipe.title,sources:w.capabilities.map(c=>c.source)}));`;
test('PH-DATA-001 the tool list shows what the clone has, and all of it in a connected studio',()=>{
  const home=path.join(tmp,'local home');fs.mkdirSync(home);
  const root=JSON.parse(asUser(home,'','init','--empty')).root;
  const local=JSON.parse(asUser(home,toolsOf(root)));
  assert.ok(local.sources.length>=4);
  for(const source of local.sources) assert.ok(fs.existsSync(path.join(APP,source)),source);
  assert.ok(!local.sources.includes('tooling/narrate.mjs'));
  const studioTools=['tooling/narrate.mjs','tooling/build-voice-track.mjs','tooling/video/generated-video/import.mjs','tooling/video/render.mjs','tooling/video/orchestration/route.mjs'];
  const full=studioHome('full',Object.fromEntries(studioTools.map(f=>[f,''])));
  assert.equal(JSON.parse(asUser(full.home,toolsOf(full.studio))).sources.length,10);
});
test('PH-DATA-001 a new draft is a short film, blocked by its missing render and not by a voice nobody asked for',()=>{
  const root=workspace();createDraft(root,'quiet','Quiet');
  const verify=()=>{
    try { return JSON.parse(execFileSync(process.execPath,['ph.mjs','verify','--production','quiet','--dry-run','--compact'],{cwd:APP,encoding:'utf8'})); }
    catch(e) { return JSON.parse(e.stdout); }
  };
  const first=verify();
  assert.equal(first.recipe,'short-film');
  assert.equal(first.nextBest.id,'candidate-render');
  assert.ok(!first.gaps.some(g=>g.id==='voice-recorded'));
  const passport=path.join(root,'projects/local/quiet/video.json');
  fs.writeFileSync(passport,JSON.stringify({...json(passport),voiceStatus:'estimate'}));
  assert.ok(verify().gaps.some(g=>g.id==='voice-recorded'),'A declared voice is still checked');
});
test('PH-DATA-001 a studio whose contract has no short film keeps its own default for new drafts',()=>{
  const contract=json(path.join(APP,'shared/video/audit-contract.json'));delete contract.recipes['short-film'];
  const old=studioHome('old',{'shared/video/audit-contract.json':JSON.stringify(contract)});
  assert.equal(JSON.parse(asUser(old.home,toolsOf(old.studio))).recipe,'Theory explainer');
  assert.equal(json(path.join(old.studio,'projects/local/tools/video.json')).productionRecipe,undefined);
});
test('PH-UI-001 the prompt filter counts the same before and after the prompts are read',()=>{
  const count=(items,read)=>items.filter(it=>promptReady(it,read)).length;
  const index=(items,prompts)=>items.map(it=>it.kind==='technique'&&prompts.has(it.id)?{...it,promptIndex:'x'}:it);
  const {items}=catalog(workspace(),[]);
  const prompts=new Set(json(path.join(APP,'shared/video/editatlas/techniques.json')).techniques.filter(t=>t.prompt?.trim()).map(t=>t.slug));
  assert.ok(items.filter(it=>it.kind==='technique').length>1000);
  assert.equal(count(items,false),235); // 117 technique guides, 59 looks, 56 short edits, one original exercise, two films
  assert.equal(count(items,false),count(index(items,prompts),true));
  // A studio with the full snapshot: every technique has a prompt, and says so before it is read.
  const full=Array.from({length:5},(_,i)=>({kind:'technique',id:'t'+i}));
  assert.equal(count(full,false),5);
  assert.equal(count(index(full,new Set(full.map(it=>it.id))),true),5);
});
test('PH-DATA-001 every route refuses a foreign Host, and the page opened on localhost moves to 127.0.0.1',async t=>{
  const server=createProductionHouseServer({workspaceRoot:workspace(),autoSync:false});
  const {port}=await server.listen();t.after(()=>server.close());
  const ask=(url,host,method='GET')=>new Promise((resolve,reject)=>{
    http.request({host:'127.0.0.1',port,path:url,method,headers:{host}},res=>{
      let body='';res.on('data',d=>body+=d).on('end',()=>resolve({status:res.statusCode,location:res.headers.location,body}));
    }).on('error',reject).end();
  });
  const routes=['/takegrain','/production-house','/__production-house/catalog','/__production-house/schedule','/__production-house/workspace-session','/production-house/guides/video-knowledge.json','/production-house/assets/styles.css'];
  for(const host of ['evil.example','evil.example:'+port,'127.0.0.1:1','localhost.evil.example:'+port]) for(const url of routes) {
    const res=await ask(url,host);
    assert.equal(res.status,403,host+' '+url);
    assert.equal(JSON.parse(res.body).code,'forbidden_host');
  }
  assert.equal((await ask('/__production-house/instance','evil.example','HEAD')).status,403);
  for(const url of routes) assert.equal((await ask(url,'127.0.0.1:'+port)).status,200,url);
  const page=await ask('/production-house','localhost:'+port);
  assert.deepEqual([page.status,page.location],[302,'http://127.0.0.1:'+port+'/takegrain']);
  assert.equal((await ask('/__production-house/catalog','localhost:'+port)).status,403);
});
test('PH-UI-001 screens and CLI messages name a command or file only if it exists, or only in a connected studio',()=>{
  const dir=path.join(APP,'tooling/production-house');
  // feedback-basket.mjs holds both prompts. The tests above read what it prints. The vi tables only repeat sentences checked here.
  const files=[...fs.readdirSync(path.join(dir,'projector')).filter(f=>f.endsWith('.mjs')&&f!=='feedback-basket.mjs'&&!/^vi(-|\.)/.test(f)).map(f=>'projector/'+f),'server/server.mjs','cli.mjs'];
  const scripts=json(path.join(APP,'package.json')).scripts;
  const missing=[];
  for(const file of files) fs.readFileSync(path.join(dir,file),'utf8').split('\n').forEach((line,i)=>{
    if(/^\s*(?:\/\/|\/?\*)/.test(line)) return;
    const absent=[...[...line.matchAll(/npm run ([\w:-]+)/g)].filter(m=>!scripts[m[1]]),
      ...[...line.matchAll(/(?<![\w/.-])((?:tooling|tools|docs)\/[\w./-]+\.(?:mjs|md))/g)].filter(m=>!fs.existsSync(path.join(APP,m[1]))),
      ...line.matchAll(/publish:[a-z]|(?<![/\w-])production-house (?:audit|migrate|serve|list|verify|context|propose|runs?|cancel|feedback)\b/g)];
    // Allowed only in the branch that a connected studio takes: `studio ? '…here…' : …` or `trusted(root) && …`.
    for(const m of absent) if(!/(?<![!\w])(?:\w*studio|trusted\(\w+\)) (?:\? (?:t\()?(['"`])(?:(?!\1).)*|&&.*)$/i.test(line.slice(0,m.index))) missing.push(file+':'+(i+1)+' '+m[0]);
  });
  assert.deepEqual(missing,[]);
});
test('PH-UI-001 the basket copies the prompt of the mode it runs in',async()=>{
  const el=()=>{
    const n={dataset:{},style:{},children:[],append(...c){n.children.push(...c);},replaceChildren(...c){n.children=c;},setAttribute(){},addEventListener(type,fn){n[type]=fn;}};
    return n;
  };
  const document={createElement:el,body:el(),querySelectorAll:()=>[]};
  const {when,whenVn,...rest}=post;
  const subject={...rest,when,whenVn,key:'post:demo/bloom:yt-1'};
  const entry=feedbackEntry(subject,'approve','',now);
  for(const studio of [false,true]) {
    let copied='';
    const basket=createFeedbackBasket({document,studio,now:()=>now,clipboard:{writeText:async text=>{copied=text;}},
      storage:{getItem:key=>key===FEEDBACK_KEY?JSON.stringify([entry]):null,setItem(){}}});
    await basket.bar.children.find(b=>b.textContent==='Copy for AI').click();
    assert.equal(/media-forge repo/.test(copied),studio);
    assert.equal(/TakeGrain on this computer/.test(copied),!studio);
  }
  // The page passes the mode to its two consumers.
  const app=fs.readFileSync(path.join(APP,'tooling/production-house/projector/workspace-app.mjs'),'utf8');
  assert.match(app,/connectedStudio = document\.documentElement\.dataset\.studio === 'connected';/);
  for(const maker of ['createFeedbackBasket','createSoundLibrary']) assert.match(app,new RegExp(maker+'\\(\\{[^\\n]*studio: connectedStudio'));
});
test('PH-UI-001 the CLI and the page follow the mode of the folder they read',()=>{
  const id='11111111-1111-4111-8111-111111111111';
  const note={v:1,id,op:'note',at:now.toISOString(),by:'owner',key:'video:x',type:'video',kind:'fix',text:'Sửa chữ',production:{ownerPath:'projects/x'},subject:{...film,key:'video:x'}};
  const queue='shared/production-house/feedback-queue.jsonl';
  const page=root=>`
    import {createProductionHouseServer} from './tooling/production-house/server/server.mjs';
    const server=createProductionHouseServer({workspaceRoot:${JSON.stringify(root)},autoSync:false});
    const {port}=await server.listen();
    console.log(await (await fetch('http://127.0.0.1:'+port+'/production-house')).text());
    await server.close();`;
  const linked=studioHome('mode',{[queue]:JSON.stringify(note)+'\n'});
  assert.match(asUser(linked.home,'','feedback'),/media-forge repo/);
  assert.match(asUser(linked.home,page(linked.studio)),/<html[^>]* data-studio="connected"/);
  const home=path.join(tmp,'mode local');fs.mkdirSync(home);
  const {root}=JSON.parse(asUser(home,'','init','--empty'));
  fs.mkdirSync(path.dirname(path.join(root,queue)),{recursive:true});
  fs.writeFileSync(path.join(root,queue),JSON.stringify(note)+'\n');
  assert.match(asUser(home,'','feedback'),/TakeGrain on this computer/);
  assert.match(asUser(home,page(root)),/<html[^>]* data-studio="local"/);
});

test('PH-DATA-002 offline quality, specific prompts and paging agree with the AI lookup',()=>{
  const home=path.join(tmp,'audit-home');
  fs.mkdirSync(home);
  const run=(...args)=>JSON.parse(asUser(home,'',...args));
  run('init');
  const report=run('resources','audit');
  assert.equal(Object.values(report.levels).reduce((a,b)=>a+b),report.total);
  const ready=run('find','--with-prompt','--kind','technique','--limit','200');
  assert.equal(ready.length,report.byKind.technique.withPrompt);
  assert.ok(ready.every(i=>i.promptText && i.quality.prompt));
  assert.equal(report.levels[4],2);
  assert.equal(report.levels[5],0);
  assert.ok(report.byKind.technique.indexOnly>0);
  const guides=json(path.join(APP,'shared/video/technique-guides.json'));
  const cards=run('find','--kind','technique','--min-level','2','--limit','200');
  for(const [id,[vi,en,prompt]] of Object.entries(guides)){
    const card=cards.find(i=>i.id===id);
    assert.equal(card.summary,en);
    assert.ok(!('vi' in card) && vi!==en,id);
    assert.equal(card.promptText,prompt);
    assert.equal(card.quality.next,'test-prompt');
  }
  assert.equal(new Set(Object.values(guides).map(row=>row[2])).size,Object.keys(guides).length);
  const page=run('find','--kind','technique','--min-level','2','--offset','1','--limit','2');
  assert.deepEqual(page,cards.slice(1,3));
  assert.equal(run('style','show','transition-blur-dissolve').quality.level,2);
  assert.equal(run('style','show','POP.').quality.level,4);
  assert.ok(run('find','--min-level','4').every(i=>i.quality.preview==='local-film'));
});

test('PH-DATA-002 offline prompt coverage, unique style guidance and role-aware mixing',async()=>{
  const root=workspace(),{items}=catalog(root,[]);
  const styles=json(path.join(APP,'shared/video/style-guides.json'));
  const techniques=json(path.join(APP,'shared/video/technique-guides.json'));
  assert.equal(Object.keys(techniques).length,117);
  assert.equal(new Set(Object.values(styles)).size,115);
  assert.equal(Object.keys(styles).length,115);
  for(const [id,prompt] of Object.entries(styles)){
    const matches=items.filter(i=>['style','editstyle'].includes(i.kind) && i.id===id);
    assert.equal(matches.length,1,id);
    assert.equal(matches[0].promptText,prompt);
    assert.ok(prompt.length>=90 && matches[0].vi && matches[0].en,id);
  }
  const {text,ingredients}=await styleCommand(root,['mix','Perfume','glass-product','motion-3d-camera-orbit','audio-foley','caption-clean-subtitle']);
  assert.deepEqual(ingredients.map(i=>i.role),['Chất liệu','Camera','Âm thanh','Chữ']);
  for(const prompt of [styles['glass-product'],techniques['motion-3d-camera-orbit'][2],techniques['audio-foley'][2],techniques['caption-clean-subtitle'][2]]) {
    assert.equal(text.split(prompt).length,2);
  }
  const server=createProductionHouseServer({workspaceRoot:root,autoSync:false});
  try {
    const {port}=await server.listen();
    const response=await fetch('http://127.0.0.1:'+port+'/production-house/guides/video-knowledge.json?quality=1');
    const {quality}=await response.json();
    assert.equal(quality.byKind.technique.withPrompt,118);
    assert.equal(quality.byKind.style.withPrompt,61);
    assert.equal(quality.byKind.editstyle.withPrompt,56);
    assert.equal(quality.total,items.length);
  } finally {await server.close();}
});

test('PH-DATA-002 a voice-over is sound, not a person talking, so the subject still picks the look',async()=>{
  const plan=q=>styleCommand(workspace(),['recipe',q]);
  const main=r=>r.ingredients[0].key;
  for(const [q,profile] of [['restaurant menu promo with voiceover','food'],['20s square video about a bakery with Vietnamese voiceover','food'],['product ad for headphones with voice-over','product'],['quảng cáo tai nghe có lời đọc thuyết minh','product']]){
    const r=await plan(q);
    assert.equal(r.profile,profile,q);
    assert.ok(!['style:news-package','style:caption-news','style:silent-film'].includes(main(r)),q+' '+main(r));
    assert.ok(r.ingredients.some(i=>i.key==='technique:audio-dialogue-editing'),q);
  }
  assert.equal((await plan('interview with a chef')).profile,'talk');
  assert.equal(main(await plan('weekly news roundup interview')),'style:news-package');
});
test('PH-DATA-002 a look made for one theme needs that theme in the brief',async()=>{
  const plan=q=>styleCommand(workspace(),['recipe',q]);
  const main=r=>r.ingredients[0].key;
  for(const [q,wrong] of [['wedding highlight film','papercut-red'],['quảng cáo giày chạy bộ 15 giây','glass-product'],['15 second ad for running shoes, fast cuts, big text','glass-product'],['fashion lookbook, minimal, vertical','glass-product'],['gym promo, energetic, 15s reels','telestrator'],['real estate house tour 45s vertical','midcentury-toon']])
    assert.notEqual(main(await plan(q)),'style:'+wrong,q);
  for(const [q,right] of [['video chúc Tết cho gia đình','papercut-red'],['football match analysis with tactics','telestrator'],['how to clean a washing machine, retro cartoon','midcentury-toon'],['skincare serum ad, clean, 20s','glass-product']])
    assert.equal(main(await plan(q)),'style:'+right,q);
});
test('PH-DATA-002 the reason names only what the card was filed for, and a general look says so',async()=>{
  const plan=q=>styleCommand(workspace(),['recipe',q]);
  const music=await plan('music video neon city night');
  assert.equal(music.fit,'close');
  assert.match(music.ingredients[0].why,/^music video/);
  const shoes=await plan('15 second ad for running shoes');
  assert.equal(shoes.fit,'general');
  assert.match(shoes.ingredients[0].why,/^General look, not made for this subject/);
  const bigText=await plan('15 second ad for running shoes, fast cuts, big text');
  assert.match(bigText.ingredients[0].why,/^big text · /);
  assert.doesNotMatch(bigText.ingredients[0].why,/running|shoes/);
  assert.match((await plan('quảng cáo giày chạy bộ 15 giây')).ingredients[0].why,/^Phong cách chung, không dành riêng cho chủ đề này/);
});
test('PH-DATA-002 food cards speak of coffee only when the brief does',async()=>{
  const plan=q=>styleCommand(workspace(),['recipe',q]);
  const whys=r=>r.ingredients.map(i=>i.why).join(' ');
  assert.match(whys(await plan('a cozy coffee shop')),/steam/);
  assert.doesNotMatch(whys(await plan('a bakery opening')),/cup|steam|pouring/);
});

test('PH-DATA-002 find answers everyday words, keeps accents apart and says when only part of a phrase fits',()=>{
  const find=(...args)=>JSON.parse(execFileSync(process.execPath,[path.join(APP,'ph.mjs'),'find',...args],{encoding:'utf8',maxBuffer:32*1024*1024}));
  assert.ok(find('wedding').some(r=>r.id==='film-light-leak'));
  const vi=find('cưới');
  assert.ok(vi.length && vi.every(r=>/cưới/i.test([r.title,r.summary,r.vi,r.card].join(' '))),JSON.stringify(vi.map(r=>r.id)));
  const shop=find('coffee shop');
  assert.ok(shop.length);
  assert.ok(shop.every(r=>r.partial && r.matched.length));
  assert.ok(find('coffee','--with-prompt').some(r=>r.id==='rubber-hose'));
  assert.ok(find('coffee').every(r=>!r.partial));
  assert.deepEqual(find('zzzzqq wwwxx'),[]);
  assert.match(find('transition','--kind','technique','--min-level','2')[0].id,/^transition-/);
});
test('PH-DATA-002 find keeps whole accented words, both tone spellings, short words, and falls back to labels',()=>{
  const find=(...args)=>JSON.parse(execFileSync(process.execPath,[path.join(APP,'ph.mjs'),'find',...args,'--limit','50'],{encoding:'utf8',maxBuffer:32*1024*1024}));
  const text=r=>[r.title,r.summary,r.vi,r.card].join(' ').toLowerCase();
  // "chó" (dog) is not "chót" (deadline).
  assert.ok(find('chó').every(r=>!/chót/.test(text(r))||/chó(?!\p{L})/u.test(text(r))));
  assert.deepEqual(find('xoá').map(r=>r.id),find('xóa').map(r=>r.id));
  assert.ok(find('xóa').length);
  for(const [q,id] of [['cute','crayon-book'],['dễ thương','crayon-book'],['dog','halftone-dossier'],['scary','backrooms'],['đồ ăn','rubber-hose'],['xe cộ','blueprint'],['bé gái','crayon-book']]) {
    const hits=find(q);
    assert.ok(hits.slice(0,8).some(r=>r.id===id),q+': '+hits.slice(0,8).map(r=>r.id));
  }
  assert.ok(find('the best video for my shop').every(r=>!r.matched?.some(w=>['the','video','for','my'].includes(w))));
  assert.ok(!find('not for kids').some(r=>r.fit?.topics?.includes('kids')));
});
test('PH-DATA-002 a recipe respects a refused subject or voice, and names what is missing',async()=>{
  const root=workspace();
  for(const q of ['toy ad but not for kids','quảng cáo đồ chơi không dành cho trẻ em']) {
    const r=await styleCommand(root,['recipe',q]);
    assert.notEqual(r.ingredients[0].key,'style:brick-toy',q);
  }
  for(const q of ['perfume ad, no English voiceover','perfume ad without any voice-over','quảng cáo nước hoa, không dùng lời đọc']) {
    const r=await styleCommand(root,['recipe',q]);
    assert.ok(!r.ingredients.some(i=>i.key.endsWith(':audio-dialogue-editing')),q);
  }
  assert.ok((await styleCommand(root,['recipe','perfume ad, no text, with a voice-over'])).ingredients.some(i=>i.key.endsWith(':audio-dialogue-editing')));
  assert.equal((await styleCommand(root,['recipe','cafe promo'])).fit,'close');
  // Horror has its own look since the found-footage card got a prompt.
  const horror=await styleCommand(root,['recipe','horror short story']);
  assert.equal(horror.ingredients[0].key,'style:backrooms');
  assert.ok(!horror.missing.includes('horror'));
  assert.ok((await styleCommand(root,['recipe','horror cooking show'])).missing.length);
  assert.deepEqual((await styleCommand(root,['recipe','luxury perfume ad'])).missing,[]);
});
test('PH-DATA-002 camera wording is not a product, and a refusal reaches across "or"',async()=>{
  const root=workspace();
  for(const q of ['perfume ad, no camera movement','lipstick ad, no camera moves','perfume ad without camera shake']) {
    const r=await styleCommand(root,['recipe',q]);
    assert.equal(r.ingredients[0].key,'style:glass-product',q);
  }
  assert.ok(readIdea('review of a new camera').wanted.some(w=>w.id==='product'));
  for(const q of ['ad without sound or music','video không có lời hay âm nhạc']) assert.ok(readIdea(q).avoided.includes('music'),q);
  assert.ok(readIdea('sad or happy music').wanted.some(w=>w.id==='music'));
  assert.deepEqual((await styleCommand(root,['recipe','perfume ad, not boring'])).missing,[]);
});
test('PH-DATA-002 what the brief states outlives a refusal of something else',async()=>{
  const root=workspace(),key=async q=>{const r=await styleCommand(root,['recipe',q]);return [r.ingredients[0].key,r.ingredients.some(i=>i.key.endsWith(':audio-dialogue-editing'))];};
  for(const tail of ['no camera zoom','no camera pans','no camera pan or zoom','no camera or text','no camera movement or text','no music, text or voiceover','no dolly, crane or drone shots','no drone shots','no drone footage','no captions','no people, animals or kids'])
    assert.deepEqual(await key('perfume ad, '+tail),['style:glass-product',false],tail);
  for(const q of ['quảng cáo nước hoa, không nhạc, chữ hay lời đọc','quảng cáo nước hoa, không có nhạc hay chữ hay lời đọc']) assert.deepEqual(await key(q),['style:glass-product',false],q);
  assert.equal((await key('perfume ad, no text, voiceover in Vietnamese'))[1],true);
  const ids=q=>readIdea(q).wanted.map(w=>w.id);
  assert.ok(ids('bold ad, no captions').includes('bold'));
  assert.ok(!ids('product ad, no camera movement').includes('event'));
  for(const id of ['people','animal','kids']) assert.ok(readIdea('calm film, no people, animals or kids').avoided.includes(id),id);
  // The mood itself can still be refused next to a subject that suggests it.
  assert.ok(readIdea('chuyện ma nhưng không rùng rợn').avoided.includes('scary'));
});
test('PH-DATA-002 a themed look stays open to every ordinary wording of its theme',async()=>{
  const root=workspace(),key=async q=>(await styleCommand(root,['recipe',q])).ingredients[0]?.key;
  for(const q of ['jewelry ad','diamond necklace commercial','pearl earrings ad','luxury watch ad','shampoo ad','sunscreen ad','nail polish promo','hair oil ad','lip balm ad','quảng cáo nhẫn kim cương','quảng cáo kem chống nắng','quảng cáo dầu gội 15 giây','quảng cáo đồng hồ cao cấp']) assert.equal(await key(q),'style:glass-product',q);
  for(const q of ['running shoes ad','quảng cáo giày chạy bộ','fashion lookbook','handbag ad','quảng cáo váy cưới','clothing sale']) assert.notEqual(await key(q),'style:glass-product',q);
  for(const q of ['sports analysis video','basketball play breakdown','phân tích trận bóng chuyền','trận chung kết']) assert.equal(await key(q),'style:telestrator',q);
  // "Avoid" refuses when it opens a later part. In advice it names the subject.
  for(const q of ['calm film, avoid music','calm film but avoid music']) assert.ok(readIdea(q).avoided.includes('music'),q);
  for(const [q,id] of [['5 ways to avoid debt','money'],['avoid the flu this winter','health'],['how to avoid back pain at the gym','health']]) assert.deepEqual([readIdea(q).avoided,readIdea(q).wanted.some(w=>w.id===id)],[[],true],q);
  assert.equal(await key('5 ways to avoid debt'),'style:whiteboard');
  assert.equal(await key('quảng cáo kính mát'),'style:glass-product');
  assert.equal(await key('ghost story for halloween'),'style:shadow-puppet');
});
test('PH-DATA-002 local brief recipes explain real cards, respect exclusions and handle missing intent',async()=>{
  const root=workspace();
  const plan=q=>styleCommand(root,['recipe',q]);
  const keys=r=>r.ingredients.map(i=>i.key);
  const perfume=await plan('Quảng cáo nước hoa cao cấp 20 giây, khổ dọc, không chữ');
  assert.equal(perfume.status,'suggested');
  assert.equal(perfume.constraints.seconds,20);
  assert.ok(perfume.constraints.portrait);
  const example=await plan('20-second vertical perfume ad, glass bottle, no text');
  assert.equal(example.constraints.seconds,20);
  assert.ok(example.constraints.portrait && example.constraints.noText);
  assert.equal(keys(example)[0],'style:glass-product');
  assert.equal((await plan('2-minute perfume ad')).constraints.seconds,120);
  assert.equal(keys(perfume)[0],'style:glass-product');
  assert.ok(keys(perfume).includes('technique:motion-3d-camera-orbit'));
  assert.ok(!perfume.ingredients.some(i=>i.role==='Chữ'));
  const catalogKeys=new Set(catalog(root,[]).items.map(i=>i.kind+':'+i.id));
  for(const [q,style] of [['a cozy coffee shop','watercolor'],['giải thích lãi suất bằng biểu đồ','dataviz'],['demo ứng dụng SaaS','living-screencast'],['phóng sự làng nghề','archive-lighttable'],['BLOOM. 35s','toy-mix-35-20261221'],['3D toy launch','brick-toy']]){
    const r=await plan(q);
    assert.equal(keys(r)[0],'style:'+style,q);
    assert.equal(new Set(r.ingredients.map(i=>i.role)).size,r.ingredients.length);
    assert.ok(r.ingredients.every(i=>i.why && i.quality.prompt && catalogKeys.has(i.key) && r.text.includes(i.key)),q);
    assert.deepEqual(keys(await plan(q)),keys(r));
  }
  const still=await plan('silent perfume ad, locked camera, no text');
  assert.ok(keys(still).includes('technique:camera-static-shot'));
  assert.ok(!still.ingredients.some(i=>['Chữ','Âm thanh'].includes(i.role)));
  const flat=await plan('đồ chơi vui nhộn không dùng 3D, không âm thanh');
  assert.ok(!keys(flat).some(k=>/3d|brick-toy|audio-/.test(k)));
  assert.equal((await plan('zxqv blorp')).status,'needs-detail');
  assert.deepEqual(keys(await plan('')),[]);
});
test('PH-DATA-002 a refusal at the start, and a list that ends in "and", cover what they name',()=>{
  const read=q=>{const {wanted,avoided}=readIdea(q);return {wanted:wanted.map(w=>w.id),avoided};};
  for(const [q,out] of [['Avoid kids, cute pet video',['kids']],['a cute video, no kids, pets and food',['kids','animal','food']],
    ['không buồn, rùng rợn và u ám, video du lịch',['sad','scary']],['video du lịch, không có trẻ em, thú cưng và đồ ăn',['kids','animal','food']],['perfume ad, no text or music',['music']],
    ['no kids, pets and shoes, dark and elegant travel film',['kids','animal']],['no text, music and captions, warm and calm film',['music']]]) {
    const r=read(q);
    for(const id of out) assert.ok(r.avoided.includes(id) && !r.wanted.includes(id),q+' '+id);
  }
  // What follows is a wish, or the subject itself.
  for(const [q,kept] of [['perfume ad, no text, dark and elegant','luxury'],['not sad, calm and cozy film','cozy'],['perfume ad, no text, glass bottle and flowers','nature'],
    ['coffee promo, no people, warm and cozy','cozy'],['Avoid scams, a guide for parents','explain'],['ways to avoid debt','money'],['no kids and cute pets','animal']])
    assert.ok(read(q).wanted.includes(kept),q);
});
test('PH-DATA-002 a recipe leaves out every layer named in a refusal list',async()=>{
  const root=workspace();
  for(const q of ['20s perfume ad without music, text or captions','20s perfume ad, no captions, music and text','quảng cáo nước hoa 20 giây, không lời đọc, chữ và phụ đề']) {
    const r=await styleCommand(root,['recipe',q]);
    assert.ok(r.constraints.noText && !r.constraints.captionsAllowed,q);
    assert.ok(!r.ingredients.some(i=>i.role==='Chữ'),q);
  }
  assert.equal((await styleCommand(root,['recipe','perfume ad, no text on 3d bottle'])).constraints.flat,false);
});
test('PH-DATA-002 a command answers in the language of the request',async()=>{
  const accented=/[ăđơưạảấầẩậắằặẻẽếềểệỉịọốồổộớờởợụủứừửữựỳỷỹ]/i,root=workspace(),say=async args=>inLanguage(await styleCommand(root,args),requestLanguage(args.slice(1)));
  for(const args of [['recipe','20s vertical perfume ad'],['suggest','a cozy coffee shop'],['show','checklist-ticks'],['show','three-js']])
    assert.doesNotMatch(JSON.stringify(await say(args)),accented,args.join(' '));
  const local=await say(['recipe','quảng cáo nước hoa 20 giây']);
  assert.equal(local.ingredients[0].role,'Phong cách chính');
  assert.match((await say(['suggest','quán cà phê ấm cúng']))[0].note,accented);
  const link=await say(['show','transition-liquid-wipe']);
  assert.match(link.summary,/^Name and link only/);
  assert.ok(link.genericExercise && link.exercise);
  // Every role is still accepted back by `style mix`.
  for(const role of roles) assert.equal(storedRole(inLanguage({role},'en').role),role);
});
