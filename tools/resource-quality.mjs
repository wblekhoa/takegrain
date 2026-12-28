// PH-DATA-002. Read-only evidence for AI clients. Never put workspace prompts into the public snapshot.
import {stylePoster} from './style-sources.mjs';
import fs from 'node:fs';
import {toolRoot,json} from '../workspace.mjs';
import {resolveContained} from '../tooling/production-house/lib/paths.mjs';

const key = it => it.kind+':'+it.id;
const text = value => typeof value==='string' && !!value.trim();
const normalize = value => value.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}+#]+/gu,' ').trim();
const present = (root,file) => {
  try {
    const stat=fs.statSync(resolveContained(root,file));
    return stat.isFile() && stat.size>0;
  } catch { return false; }
};

export function techniquePrompts(root) {
  const dir=toolRoot(root), file='shared/video/editatlas/techniques.json';
  if(!present(dir,file)) return new Map();
  const {techniques}=json(resolveContained(dir,file));
  return new Map(techniques.filter(t=>text(t.prompt)).map(t=>[t.slug,t.prompt]));
}

export function assess(it,root,prompts,assets=toolRoot(root)) {
  const sample=it.sample;
  const prompt=text(sample?.prompt)?'sample':text(it.promptText)?'inline':
    it.kind==='technique' && prompts.has(it.id)?'local':null;
  const specific=!!(prompt || text(it.vi) || text(it.en) || (!it.genericExercise && text(it.summary)));
  const film=!!sample && it.open.some(file=>/\.mp4$/i.test(file) && present(root,file));
  const media=it.kind==='technique' && it.demo ? 'editatlas/demos/'+it.id+'.mp4':
    it.kind==='prompt' && it.thumb ? 'motion-prompts/thumbs/'+it.id+'.jpg':
    it.kind==='style' && !sample && !it.sourceOnly ? 'film-styles/posters/'+it.id+'.jpg':null;
  const poster=typeof it.image==='string' && it.image.match(/^\/production-house\/source-poster\?key=([a-f0-9]{40}\.(?:jpg|webp))$/);
  const preview=film?'local-film':poster && stylePoster(poster[1])?'local-image':media && present(assets,'shared/video/'+media)?
    (media.endsWith('.jpg')?'local-image':'local-demo'):it.preview||it.demo?'declared':null;
  const recipe=film && prompt==='sample' && [sample.keep,sample.vary,sample.test].every(text);
  const approved=recipe && !!(sample.learned || it.learnedAlias);
  const level=approved?5:recipe?4:specific && preview?.startsWith('local-')?3:specific?2:1;
  return {level,prompt,preview,
    next:level===1?'inspect-source':recipe?'adapt-and-test':prompt?'test-prompt':'draft-and-test'};
}

export function audit(data,root,prompts) {
  const assets=toolRoot(root);
  const levels={1:0,2:0,3:0,4:0,5:0},byKind={},groups=new Map();
  const add=(reason,identity,it)=>{
    if(!identity) return;
    const id=reason+':'+it.kind+':'+identity;
    if(!groups.has(id)) groups.set(id,{reason,keys:[]});
    groups.get(id).keys.push(key(it));
  };
  for(const it of data.items) {
    const row=byKind[it.kind]??={total:0,indexOnly:0,withPrompt:0,genericExercise:0};
    const {level,prompt}=assess(it,root,prompts,assets);
    levels[level]++;row.total++;
    if(level===1) row.indexOnly++;
    if(prompt) row.withPrompt++;
    if(it.genericExercise) row.genericExercise++;
    add('id',it.id,it);
    add('title',normalize(it.title),it);
    const body=it.sample?.prompt || it.promptText || (it.kind==='technique' && prompts.get(it.id));
    if(text(body)) add('prompt',body.trim().replace(/\s+/gu,' '),it);
    if(it.sample?.sha256) add('filmHash',it.sample.sha256,it);
  }
  const review=[...groups.values()].filter(g=>g.keys.length>1);
  return {total:data.items.length,levels,byKind,skippedByReason:data.skippedByReason??{},
    reviewGroups:review.length,review};
}
