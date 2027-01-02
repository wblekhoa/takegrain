import {workspace,toolRoot} from '../../workspace.mjs';
import {assess,techniquePrompts} from '../../tools/resource-quality.mjs';
import {catalog} from '../../tools/catalog.mjs';
import path from 'node:path';
const root=workspace();
import fs from 'node:fs';
import {searchKnowledge,styleItems} from '../production-house/projector/knowledge-library.mjs';
import {fold,tellingWords} from '../production-house/projector/style-intent.mjs';
import {byMeaning} from '../../tools/library-map.mjs';
import {inLanguage,requestLanguage} from '../../tools/cli-language.mjs';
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
const kinds=flags.kind?.split(',');
const search=q=>searchKnowledge(data,q,flags.need?.split(','),'',flags.tag?.split(','),false,false)
  .filter(it=>(!kinds || kinds.includes(it.kind)) && (!flags.job || flags.job===it.job));
let hits=search(query);
const partial=new Map();
// PH-DATA-002. No card holds the whole phrase: offer the cards that mean it, then those that hold most of its words.
// `matched` says which words led there.
if(!hits.length && query.trim()) {
  const meant=byMeaning(search(''),query),near=new Map(),parts=tellingWords(query);
  if(parts.length>1) for(const word of parts) for(const it of search(word)) near.set(it,[...(near.get(it)??[]),word]);
  const most=Math.max(0,...[...near.values()].map(list=>list.length));
  for(const {it,terms} of meant) partial.set(it,terms);
  for(const [it,list] of near) if(list.length===most && !partial.has(it)) partial.set(it,list);
  hits=[...partial.keys()];
}
// A card named after the word comes before one that only mentions it, and one with its own prompt before a bare link.
const named=it=>(' '+fold(it.title+' '+it.id)+' ').includes(' '+fold(query)+' ')?0:1;
const ready=it=>it.promptText || it.sample || prompts.has(it.id)?0:1;
if(fold(query) && !partial.size) hits=hits.map(it=>[named(it),ready(it),it]).sort((a,b)=>a[0]-b[0] || a[1]-b[1]).map(row=>row[2]);
const result=[];
let skipped=0;
for(const it of hits) {
  const quality=assess(it,root,prompts,assets);
  if(quality.level<minimum || (flags.prompt && !quality.prompt)) continue;
  if(skipped++<offset) continue;
  result.push({...it,...(partial.has(it)?{partial:true,matched:partial.get(it)}:{}),quality,...(quality.prompt==='local'?{promptText:prompts.get(it.id)}:{})});
  if(result.length>=limit) break;
}
console.log(JSON.stringify(inLanguage(result,requestLanguage(query)),null,2));
