import {workspace,toolRoot} from '../../workspace.mjs';
import {assess,techniquePrompts} from '../../tools/resource-quality.mjs';
import {catalog} from '../../tools/catalog.mjs';
import path from 'node:path';
const root=workspace();
import fs from 'node:fs';
import {searchKnowledge,styleItems} from '../production-house/projector/knowledge-library.mjs';
import {readLearned} from './learn-style.mjs';
const args=process.argv.slice(2);
const flags={}, words=[];
while(args.length){
  const arg=args.shift();
  if(arg==='--json') continue;
  if(arg==='--with-prompt'){flags.prompt=true;continue;}
  if(arg.startsWith('--')) flags[arg.slice(2)]=args.shift();
  else words.push(arg);
}
const read=name=>JSON.parse(fs.readFileSync(path.join(toolRoot(root),'shared/video/'+name+'.json')));
const data=catalog(root,readLearned(root));
data.items.push(...styleItems(read('art-styles'),read('style-registry')));
function integer(name,fallback,min,max) {
  if(!Object.hasOwn(flags,name)) return fallback;
  const n=Number(flags[name]);
  if(!Number.isSafeInteger(n)||n<min||n>max) throw Error('Invalid --'+name);
  return n;
}
const offset=integer('offset',0,0,Number.MAX_SAFE_INTEGER);
const limit=integer('limit',10,1,Number.MAX_SAFE_INTEGER);
const minimum=integer('min-level',1,1,5);
const prompts=techniquePrompts(root), assets=toolRoot(root);
const query=words.join(' ');
const hits=searchKnowledge(data,query,flags.need?.split(','),'',flags.tag?.split(','));
const result=[];
let skipped=0;
for(const it of hits) {
  if(flags.kind && !flags.kind.split(',').includes(it.kind) || flags.job && flags.job!==it.job) continue;
  const quality=assess(it,root,prompts,assets);
  if(quality.level<minimum || (flags.prompt && !quality.prompt)) continue;
  if(skipped++<offset) continue;
  result.push({...it,quality,...(quality.prompt==='local'?{promptText:prompts.get(it.id)}:{})});
  if(result.length>=limit) break;
}
console.log(JSON.stringify(result,null,2));
