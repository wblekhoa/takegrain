// PH-DATA-004. A short, coded map of the library for an assistant to read before it recommends anything.
// The facts stay where they are (style-index.json, technique-guides.json, the catalog). This file only folds them.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {APP,init,json} from '../workspace.mjs';
import {catalog} from './catalog.mjs';
import {techniquePrompts} from './resource-quality.mjs';
import {asks,english,facetOf,fold,intents,plain,readIdea,tellingWords,toneKey} from '../tooling/production-house/projector/style-intent.mjs';
import {isAccented} from '../tooling/production-house/projector/library-groups.mjs';

const letters={moods:'M',topics:'T',uses:'U'};
const crafts={
  camera:['Camera and light','camera|camera move|shot|framing|lighting|goc may|may quay|chuyen dong may|anh sang|khung hinh'],
  transition:['Transitions','transition|transitions|transition effect|transition effects|chuyen canh|hieu ung chuyen canh'],
  vfx:['Visual effects, 3D, compositing','visual effect|visual effects|effect|effects|vfx|side effect|side effects|hieu ung|hieu ung hinh|hieu ung hinh anh|ky xao'],
  graphics:['Animation, charts, UI motion','animation|motion graphics|easing|chart|charts|do hoa|bieu do|chuyen dong'],
  text:['Captions and type','caption|captions|subtitle|subtitles|typography|title|titles|text effect|text effects|phu de|chu chay|kieu chu|hieu ung chu'],
  sound:['Sound effects, voice, mixing','sound effect|sound effects|sound|sfx|side effect|side effects|audio|foley|voiceover|voice over|hieu ung am thanh|am thanh|tieng dong|loi doc|thuyet minh'],
  color:['Color and film look','color|colour|color grade|color grading|lut|mau sac|chinh mau|mau phim'],
  pacing:['Editing and pacing','editing|pacing|cut|cuts|rhythm|b roll|nhip dung|nhip cat|cat dung|dung phim'],
  recipe:['Story and structure','hook|script|storyboard|story structure|shot list|kich ban|phan canh|mo dau|cau truc'],
  delivery:['Export, formats, thumbnails','export|thumbnail|aspect ratio|bitrate|reframe|xuat ban|xuat file|anh bia|kho hinh'],
};
const codeOf=id=>facetOf[id]?letters[facetOf[id]]+'-'+id.toUpperCase():'C-'+id.toUpperCase();
const known=new Map([...Object.keys(facetOf),...Object.keys(crafts)].map(id=>[codeOf(id),id]));
// The first label in a list is the strongest one.
const strength=[1,.8,.6];
const codesFor=it=>new Map(Object.values(it.fit).flatMap(ids=>ids.map((id,i)=>[id,strength[i]??.5])));

function cardsOf(root,keep=()=>true) {
  const guides=json(path.join(APP,'shared/video/technique-guides.json'));
  const counts={},cards=[],sampled=techniquePrompts(root??APP);
  for(const it of catalog(root??APP,[]).items) {
    if(!keep(it)) continue;
    if(['template','resource'].includes(it.kind) || it.job==='shots') counts[it.kind==='technique'?'shots':it.kind]=(counts[it.kind==='technique'?'shots':it.kind]??0)+1;
    const craft=it.kind==='technique' && Object.hasOwn(crafts,it.job)?it.job:null;
    if(it.kind==='technique' && !Object.hasOwn(guides,it.id)) { if(craft && !sampled.has(it.id)) counts[craft]=(counts[craft]??0)+1; continue; }
    if(craft) { cards.push({it,kind:'technique',prompt:true,codes:new Map([[craft,1]])}); continue; }
    if(!['style','editstyle'].includes(it.kind) || !it.fit || !it.en) continue;
    cards.push({it,kind:it.kind==='editstyle'?'edit':'look',prompt:Boolean(it.promptText||it.sample),codes:codesFor(it)});
  }
  return {cards,counts};
}
/** A card with every code comes first. Then a shared subject or mood counts for more than a shared job, and a rare code for more than a common one. */
function rank(cards,ids) {
  const weight=new Map(ids.map(id=>[id,(facetOf[id]==='uses'?.4:1)*Math.log(1+cards.length/(1+cards.filter(c=>c.codes.has(id)).length))]));
  const whole=c=>ids.every(id=>c.codes.has(id)),score=c=>ids.reduce((sum,id)=>sum+(c.codes.get(id)??0)*weight.get(id),0);
  // When a subject or a mood was asked for, sharing only the job is not a match.
  const main=ids.filter(id=>facetOf[id]!=='uses');
  return cards.filter(c=>(main.length?main:ids).some(id=>c.codes.has(id))).map(c=>({c,w:whole(c),s:score(c)}))
    .sort((a,b)=>b.w-a.w || b.s-a.s || b.c.prompt-a.c.prompt || a.c.codes.size-b.c.codes.size || (a.c.it.id<b.c.it.id?-1:1)).map(x=>x.c);
}
const codesOf=ids=>[...ids].map(codeOf).join(' ');
const line=(card,{vi,bare,wanted=[]}={})=>'- '+card.it.id+' · '+(card.it.sample?'(finished sample film) ':'')+(vi?card.it.vi:card.it.en).replace(/\s*\.$/,'.')
  +(card.kind==='look' && !card.prompt?' (no prompt yet)':'')+(bare?'':' · '+codesOf(card.codes.keys()))
  +(wanted.some(id=>!card.codes.has(id))?' · lacks '+codesOf(wanted.filter(id=>!card.codes.has(id))):'');

const notes=[
  'Codes: M mood, T topic, U use, C craft (technique). A card id is what you pass to `style show` and `style mix`.',
  'A technique carries only its craft code, so choose it by its line. Looks carry a ready prompt unless marked. Short edits are a described idea without a prompt.',
];
export function routerText({cards,counts}) {
  const of=kind=>cards.filter(c=>c.kind===kind),looks=of('look'),edits=of('edit');
  const ids=list=>list.map(c=>c.it.id).join(', ');
  const rows=facet=>Object.keys(intents[facet]).flatMap(id=>{
    const a=rank(looks,[id]),b=rank(edits,[id]);
    return a.length+b.length?['| '+codeOf(id)+' | '+english[id]+' | '+a.length+' + '+b.length+' | '+ids([...a.slice(0,b.length?3:4),...b.slice(0,a.length?1:4)])+' |']:[];
  });
  const head=label=>'| Code | '+label+' | Looks + edits | Examples |\n|---|---|---|---|';
  return [
    'Cards you can use now: '+looks.length+' looks, '+edits.length+' short edits, '+of('technique').length+' techniques with a prompt.',
    '',...notes,'',
    '## Moods','',head('Feeling'),...rows('moods'),'',
    '## Topics','',head('Subject'),...rows('topics'),'',
    '## Uses','',head('Job of the video'),...rows('uses'),'',
    '## Crafts','','| Code | Technique | With a prompt | Name and link only |','|---|---|---|---|',
    ...Object.entries(crafts).map(([id,[en]])=>'| '+codeOf(id)+' | '+en+' | '+of('technique').filter(c=>c.it.job===id).length+' | '+(counts[id]??0)+' |'),'',
    'Not on the map: '+(counts.shots??0)+' shot and b-roll ideas (name and link only), '+(counts.template??0)+' short templates and '+(counts.resource??0)+' tools. Sound cards describe how to make a sound: no sound effect files are included. Reach them with `node ph.mjs find "<word>" --kind technique`, `--kind template` or `--kind resource`.',
  ].join('\n');
}

function readWords(text) {
  const padded=' '+fold(text)+' ',found=new Map(),idea=readIdea(text);
  // A look that suits ads also suits other jobs, so only a refused subject or mood rules a card out.
  const avoided=new Set(idea.avoided.filter(id=>facetOf[id]!=='uses'));
  const spans=Object.entries(crafts).flatMap(([id,[,terms]])=>terms.split('|').map(term=>({id,term}))).filter(({term})=>padded.includes(' '+term+' '));
  // "visual effect" must not also read as the sound kind of effect.
  const longest=spans.filter(({id,term})=>!spans.some(o=>o.id!==id && o.term.length>term.length && (' '+o.term+' ').includes(' '+term+' ')));
  for(const {id,term} of longest) if(asks(text,term)) { if(!found.has(id)) found.set(id,term); } else avoided.add(id);
  // The "effects" in "sound effects" are not the effects of a cause.
  const taken=term=>longest.some(({term:own})=>(' '+own+' ').includes(' '+fold(term)+' ') || (' '+fold(own)+' ').includes(' '+fold(term)+' '));
  for(const {id,implied,term} of idea.wanted) if(!implied && !taken(term) && !found.has(id)) found.set(id,term);
  if(!found.has('kids') && /\b(?:adults?|grown ?ups?|nguoi lon(?! tuoi))\b/.test(fold(text))) avoided.add('kids');
  return {found,avoided};
}
/** Cards whose own words answer a goal that no code covers ("text behind a person"). Rare words count for more. */
function byWords(cards,text,avoided) {
  const words=tellingWords(text),accented=isAccented(text),key=accented?toneKey:w=>w;
  const own=cards.filter(c=>![...avoided].some(id=>c.codes.has(id) || c.it.job===id))
    .map(c=>({c,set:new Set((accented?plain(c.it.title+' '+c.it.vi):fold(c.it.title+' '+c.it.en)).split(' ').map(key))}));
  const weight=new Map(words.map(w=>[w,Math.log(1+own.length/(1+own.filter(o=>o.set.has(key(w))).length))]));
  return own.map(({c,set})=>({c,hit:words.filter(w=>set.has(key(w)))})).filter(({hit})=>hit.length>=Math.min(2,words.length) && hit.length)
    .map(x=>({...x,s:x.hit.reduce((sum,w)=>sum+weight.get(w),0)})).sort((a,b)=>b.s-a.s || b.c.prompt-a.c.prompt).slice(0,5);
}
function partners(card,cards) {
  const tags=new Set(card.it.tags),needs=new Set(card.it.needs);
  // One shared material is a coincidence. Two links, one of them a material, is a pair worth trying.
  // A technique goes with almost any look, so only looks and edits get a list.
  if(card.kind==='technique') return [];
  const near=cards.filter(c=>c.kind==='technique')
    .map(c=>({c,tags:c.it.tags.filter(t=>tags.has(t)).length,needs:c.it.needs.filter(n=>needs.has(n)).length}))
    .filter(x=>x.tags && x.tags+x.needs>1).sort((a,b)=>2*b.tags+b.needs-2*a.tags-a.needs);
  const crowd={};
  return near.filter(({c})=>(crowd[c.it.job]=(crowd[c.it.job]??0)+1)<=1).slice(0,5).map(x=>x.c);
}
/** The looks and short edits that fit an idea by meaning, with the words that led there. For `find`, when no card holds the words. */
export function byMeaning(items,text) {
  const {found,avoided}=readWords(text),ids=[...found.keys()].filter(id=>facetOf[id]);
  const cards=items.filter(it=>it.fit && ['style','editstyle'].includes(it.kind)).map(it=>({it,prompt:Boolean(it.promptText||it.sample),codes:codesFor(it)}));
  return rank(cards.filter(c=>![...avoided].some(id=>c.codes.has(id))),ids).map(c=>({it:c.it,terms:[...new Set(ids.filter(id=>c.codes.has(id)).map(id=>found.get(id)))]}));
}

/** `args`: nothing for the whole map, codes, card ids, or a goal in plain words. */
export function mapText(root,args=[]) {
  const all=args.includes('--all'),asked=args.filter(a=>a.trim() && a!=='--all'),data=cardsOf(root),{cards,counts}=data;
  if(!asked.length) return routerText(data)+'\n\nNext: node ph.mjs map <codes>, for example: node ph.mjs map M-CUTE T-KIDS C-SOUND';
  // Codes may arrive as one quoted argument, or beside plain words.
  const parts=asked.join(' ').split(/[\s,]+/).filter(Boolean),shaped=p=>known.has(p.toUpperCase()) || /^[MTUC]-[A-Z]+$/.test(p),coded=parts.filter(shaped);
  const opened=coded.length?[]:parts.map(p=>cards.find(c=>c.it.id===p.replace(/^(?:style|editstyle|technique):/,'')));
  if(opened.length && opened.every(Boolean)) return [...opened.flatMap(card=>{
    const more=partners(card,cards),prompt=card.it.promptText??card.it.sample?.prompt;
    return [line(card),...(prompt?['Prompt: '+prompt]:[]),...(more.length?['May go with (shared labels, check the fit):',...more.map(c=>line(c))]:[]),''];
  }),'Next: node ph.mjs style show <card id> for the source and the evidence level.'].join('\n');
  const given=coded.map(code=>{const id=known.get(code.toUpperCase());if(!id) throw Error('Unknown code '+code+'. Run node ph.mjs map for the list.');return id;});
  const text=coded.length?asked.join(' ').split(/\s+/).filter(p=>!shaped(p.replace(/,$/,''))).join(' '):asked.join(' ');
  const vi=isAccented(text),{found,avoided}=readWords(text),ids=[...new Set([...found.keys(),...given])],left=avoided.size?'Left out: '+codesOf(avoided):'';
  if(coded.length && tellingWords(text).length && !found.size && !avoided.size) throw Error('Unknown words "'+text+'". Use codes from node ph.mjs map, or a goal in plain words.');
  if(!ids.length) {
    const near=byWords(cards,text,avoided);
    return [...(left?[left,'']:[]),...(near.length?['No code covers this goal. These cards use the same words:',...near.map(({c,hit})=>line(c,{vi})+' · words: '+hit.join(', ')),'','Next: node ph.mjs map <card id> for its prompt.']
      :['Nothing on the map matches these words. Try one plain word with node ph.mjs find, or ask the user what the video shows, who it is for and how it should feel.'])].join('\n');
  }
  const read=text?'Read as: '+[...[...found].map(([id,term])=>codeOf(id)+' ('+term+')'),...given.filter(id=>!found.has(id)).map(codeOf)].join(', ')+(left?'. '+left:''):'';
  const wanted=ids.filter(id=>facetOf[id]),craft=ids.filter(id=>!facetOf[id]),out=read?[read,'']:[];
  for(const id of craft) {
    const found=cards.filter(c=>c.kind==='technique' && c.it.job===id);
    out.push(codeOf(id)+' '+crafts[id][0]+' ('+found.length+' with a prompt, '+(counts[id]??0)+' more by name: node ph.mjs find "<word>" --kind technique)',...found.map(c=>line(c,{vi,bare:true})),'');
  }
  if(wanted.length) {
    const open=cards.filter(c=>c.kind!=='technique' && ![...avoided].some(id=>c.codes.has(id)));
    if(wanted.length>1 && !open.some(c=>wanted.every(id=>c.codes.has(id)))) out.push('No card carries every code. These come closest. Tell the user what each one lacks.','');
    for(const [kind,title,limit] of [['look','Looks',6],['edit','Short edits',4]]) {
      const found=rank(open.filter(c=>c.kind===kind),wanted);
      if(!found.length) continue;
      const shown=all?found:found.slice(0,limit);
      out.push(title+' ('+shown.length+' of '+found.length+(shown.length<found.length?', add --all for the rest':'')+')',...shown.map(c=>line(c,{vi,wanted})),'');
    }
  }
  out.push('Next: node ph.mjs map <card id> [more ids] for the prompt and what goes with it.');
  return out.join('\n');
}

const front=(id,title,summary)=>['---','id: '+id,'type: guide','product: production-house','title: "'+title+'"','status: active','summary: "'+summary+'"','tags: [area/video]','export: []','---','','<!-- Generated by npm run map from shared/video. Do not edit by hand. -->','','# '+title,''].join('\n');
/** The two files in Git describe a fresh install, without anyone's own cards. */
export function mapFiles() {
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'ph-map-'));
  try {
    const bundled=new Set(json(path.join(APP,'shared/video/knowledge.json')).items.map(i=>i.kind+':'+i.id));
    const data=cardsOf(init(path.join(tmp,'data')),it=>it.kind==='resource' || bundled.has(it.kind+':'+it.id));
    const section=(title,list)=>['## '+title,'',...list.map(c=>line(c)),''];
    const by=kind=>data.cards.filter(c=>c.kind===kind);
    return {
      'docs/LIBRARY-MAP.md':front('production-house-library-map','Library map','Every mood, topic, use and craft in the library, with a short code and example cards.')
        +'Read this before you recommend a look, an effect or a technique. Turn the goal into codes, then open only those cards: `node ph.mjs map M-CUTE T-KIDS`, or plain words, `node ph.mjs map "cute video for kids"`. Without a terminal, search [all cards](LIBRARY-CARDS.md) for the codes.\n\n'
        +routerText(data)+'\n',
      'docs/LIBRARY-CARDS.md':front('production-house-library-cards','Library cards','One line for each card that can be used now, with its codes.')
        +'One line for each card: id, what it is, codes. Search for a code such as M-CUTE. The [library map](LIBRARY-MAP.md) explains the codes.\n\n'
        +[...section('Looks',by('look')),...section('Short edits (no prompt)',by('edit')),...section('Techniques',by('technique'))].join('\n').trimEnd()+'\n',
    };
  } finally {fs.rmSync(tmp,{recursive:true,force:true});}
}
if(process.argv[1] && path.resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  for(const [name,text] of Object.entries(mapFiles())) {fs.writeFileSync(path.join(APP,name),text);console.log(name+' '+Buffer.byteLength(text)+' bytes');}
}
