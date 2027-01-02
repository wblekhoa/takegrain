#!/usr/bin/env node
import {spawnSync} from 'node:child_process';
import path from 'node:path';
import {createRequire} from 'node:module';
import fs from 'node:fs';
import {APP,connect,createDraft,init,profile,trusted,workspace} from './workspace.mjs';
import {styleCommand,readLearned} from './tooling/video/learn-style.mjs';
import {syncStyles} from './tools/style-sources.mjs';
import {catalog} from './tools/catalog.mjs';
import {audit,techniquePrompts} from './tools/resource-quality.mjs';
import {duplicates} from './tools/data-audit.mjs';
import {planProject,createProject,readPlan,updatePlan} from './tools/project-assistant.mjs';
import {inLanguage,requestLanguage} from './tools/cli-language.mjs';
import {channels} from './tools/channels.mjs';
import {runCli} from './tooling/production-house/cli.mjs';

const [action='help',...args]=process.argv.slice(2);
function print(value){console.log(JSON.stringify(value,null,2));}
const printPlan=plan=>print(inLanguage(plan,plan.language ?? requestLanguage(plan.idea ?? '')));
function run(file,flags) {
  const result=spawnSync(process.execPath,[path.join(APP,file),...flags],{cwd:APP,stdio:'inherit'});
  process.exitCode=result.status??1;
}
try {
  switch(action){
    case 'help': case '--help': console.log('TakeGrain · README.md · docs/AI.md\nopen [--no-browser] | stop | map [codes|words|card id] | doctor [--check] | init [--empty] | use <absolute folder> | list --summary | project plan|create|show|step|revise | new <slug> <title> | sources status|enable|sync|disable | style list|suggest|recipe|show|mix|learn | resources audit | find <text> [--with-prompt] [--min-level 1-5] [--offset n] [--limit n] | duplicates [--deep] | channels overview|example|review|list|profile|draft|import|track|sync|cancel|approve|schedule|reconcile | guide | serve');break;
    case 'guide': console.log(fs.readFileSync(path.join(APP,'docs',args[0]==='channels'?'COMMUNICATIONS.md':'AI.md'),'utf8'));break;
    case 'init': {
      if(args.length && (args.length!==1 || args[0]!=='--empty')) throw Error('init [--empty]');
      const p=profile();
      if (p.studio) throw Error('Already connected to an existing studio.');
      print({root:init(p.root,{demo:!args.includes('--empty')})});break;
    }
    case 'use': {
      if(args.length!==1) throw Error('use <new or existing TakeGrain folder>');
      print(connect(args[0])); break;
    }
    case 'connect-studio': {
      if(args.length!==2||args[1]!=='--trust-code') throw Error('Connect only your own trusted installation with --trust-code.');
      print(connect(args[0],true)); break;
    }
    case 'doctor': {
      if(args.length && (args.length!==1 || args[0]!=='--check')) throw Error('doctor [--check]');
      const root=workspace({initialize:args.length===0});
      const learned=root ? readLearned(root) : null;
      const tools=Object.fromEntries(['ffmpeg','ffprobe','python3'].map(cmd=>[cmd,spawnSync(cmd,[cmd==='python3'?'--version':'-version'],{stdio:'ignore',timeout:5000}).status===0]));
      // Match the optional renderer's module lookup without loading scene or package code.
      const previewRequire=createRequire(new URL('./tools/preview.mjs',import.meta.url));
      const missingPackages=['three','esbuild','playwright'].filter(name=>{
        try { previewRequire.resolve(name); return false; } catch { return true; }
      });
      print({
        app:APP,data:root??profile().root,mode:root&&trusted(root)?'connected-studio':'local',
        state:root?'ready':'uninitialized',node:process.versions.node,tools,
        preview:{optional:true,missingPackages,requiresDesktopChrome:true},
        sampleProjects:root?['pop','bloom'].filter(id=>fs.existsSync(path.join(root,'projects','demo',id,'video.json'))):null,
        web:{open:'npm start',addressOnly:'node ph.mjs open --no-browser',routes:{
          videos:'#catalog',resources:'#library=knowledge',styles:'#library=knowledge&scope=styles',schedule:'#library=schedule'
        }},
        library:root?catalog(root,learned).items.length:null,learned:learned?.length??null,
        next:root?['node ph.mjs list --summary','npm start']:['node ph.mjs init','node ph.mjs init --empty'],
        guide:'docs/AI.md',channels:'docs/COMMUNICATIONS.md'
      });break;
    }
    case 'project': {
      const [op,slug,rev,step,...rest]=args;
      const root=workspace({initialize:false});
      if(!root)throw Error('Run node ph.mjs init first.');
      if(op==='create' && slug==='--json' && args.length===2){
        if(process.stdin.isTTY)throw Error('Pipe a JSON plan to standard input.');
        const chunks=[];let bytes=0;
        for await(const chunk of process.stdin){
          if((bytes+=chunk.length)>256*1024)throw Error('Plan too large.');
          chunks.push(chunk);
        }
        const {idea,title,language,fingerprint,outputSeconds,outputRatio,scenes}=JSON.parse(Buffer.concat(chunks).toString());
        if(!Array.isArray(scenes)||!fingerprint)throw Error('Use the fingerprint from project plan and include scenes.');
        printPlan(await createProject(root,{idea,title,language,fingerprint,outputSeconds,outputRatio},scenes));
      } else if(['plan','create'].includes(op)&&args.length===2){
        printPlan(await (op==='plan'?planProject:createProject)(root,{idea:slug}));
      } else if(op==='show' && args.length===2)printPlan(readPlan(root,slug));
      else if(rest.length===1 && (op==='revise'||(op==='step'&&['done','open'].includes(rest[0])))){
        printPlan(updatePlan(root,{slug,revision:Number(rev),step,...(op==='revise'?{action:rest[0]}:{done:rest[0]==='done'})}));
      } else throw Error('project plan|create "<idea>" | show <slug> | step <slug> <revision> <task> done|open | revise <slug> <revision> <shot> "<action>"');
      break;
    }
    case 'new': print(createDraft(workspace(),args[0]??'',args.slice(1).join(' ')));break;
    case 'sources': {
      if(args.length>1) throw Error('sources status | enable | sync | disable');
      const result=await syncStyles(args[0]??'status');
      print(result);
      if(result.errors?.length) process.exitCode=1;
      break;
    }
    case 'style': print(inLanguage(await styleCommand(workspace(),args),requestLanguage(args.slice(1,args[0]==='mix'?2:undefined))));break;
    case 'resources': {
      if(args.length!==1 || args[0]!=='audit') throw Error('resources audit');
      const root=workspace({initialize:false});
      if(!root) throw Error('Run node ph.mjs init first.');
      print(audit(catalog(root,readLearned(root)),root,techniquePrompts(root)));
      break;
    }
    case 'find':run('tooling/video/find.mjs',args);break;
    case 'open':run('tooling/production-house/open.mjs',args);break;
    case 'map': {
      const {mapText}=await import('./tools/library-map.mjs');
      // Reading the map must not create the data folder.
      console.log(mapText(workspace({initialize:false}),args));break;
    }
    case 'stop': {
      if(args.length) throw Error('stop');
      run('tooling/production-house/open.mjs',['--stop']);break;
    }
    case 'channels':print(await channels(workspace(),args));break;
    case 'duplicates':print(await duplicates(workspace(),{deep:args.includes('--deep'),maxBytes:args.includes('--all-bytes')?Infinity:2e9}));break;
    default: process.exitCode=await runCli({argv:[action,...args]});
  }
} catch (e) { console.error(JSON.stringify({error:e.message}));process.exitCode=1; }
