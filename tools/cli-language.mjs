// PH-DATA-002. The library keeps roles, summaries and tool notes in Vietnamese. A command answers in the language of the
// request, with the same wording tables as the page. Stored files and fingerprints keep the stored names.
import {briefLanguage} from '../tooling/video/learn-style.mjs';
import {bothWays,dataText} from '../tooling/production-house/projector/i18n.mjs';
import {itemLine,itemText} from '../tooling/production-house/projector/library-groups.mjs';
import {facetOf,intentLabel,intents} from '../tooling/production-house/projector/style-intent.mjs';

const first=(value,test)=>bothWays(value).find(test) ?? value;
const vietnamese=text=>first(text,x=>briefLanguage(x)==='vi');
const label=name=>{const id=Object.keys(facetOf).find(x=>intentLabel(x)===name);return id?intents[facetOf[id]][id]:name;};
const bare={en:'Name and link only. Open the source to read the method.',vi:'Chỉ có tên và liên kết. Mở nguồn để đọc cách làm.'};
/** A bare entry shares one exercise with its whole group. Printed as its summary, that text passed for a description. */
function card(it,language) {
  const out=printed(it,language);
  if(!it.genericExercise) return out;
  const {summary,...rest}=out;
  return {...rest,summary:bare[language==='vi'?'vi':'en'],exercise:summary,card:[out.title,it.open[0]].join(' ')};
}
function printed(it,language) {
  if(language==='vi') {const {en:_,...rest}=it;return {...rest,...(it.vi?{summary:it.vi}:{})};}
  const {vi:_,...rest}=it,line=itemLine(it),out={...rest,title:itemText(it.title),summary:line};
  for(const key of ['extra','meta','useWhen','avoidWhen','status']) if(it[key]) out[key]=itemText(it[key]);
  if(it.sample) out.sample=sample(it.sample);
  // The card text of a listed work repeats its name, its line and its link.
  if(it.sourceOnly && it.card) out.card=[itemText(it.title),line].join(' · ')+' '+it.open[0];
  else if(it.card) out.card=it.card.split('\n').map(itemText).join('\n');
  return out;
}
/** A finished film's recipe. Its search words and card keys are not for reading. */
function sample(value,key) {
  if(typeof value==='string') return itemText(value);
  if(!value || typeof value!=='object' || ['keywords','mix'].includes(key)) return value;
  if(Array.isArray(value)) return value.map(v=>sample(v));
  return Object.fromEntries(Object.entries(value).map(([k,v])=>[key==='parts'?dataText(k):k,sample(v,k)]));
}
/** What `style` and `project` print: roles, reasons and cards in one language. */
export function inLanguage(value,language) {
  const say=language==='vi'?vietnamese:dataText;
  if(Array.isArray(value)) return value.map(v=>inLanguage(v,language));
  if(!value || typeof value!=='object') return value;
  const out=value.kind && value.open?card(value,language):{...value};
  if(typeof out.role==='string') {out.role=say(out.role);if(language!=='vi') out.title=itemText(out.title);}
  if(out.ingredients) out.ingredients=inLanguage(out.ingredients,language);
  if(Array.isArray(out.why)) out.why=out.why.map(language==='vi'?label:say);
  if(out.about) {if(language==='vi') out.note=out.about;delete out.about;}
  return out;
}
export const requestLanguage=words=>briefLanguage([words].flat().join(' '));
