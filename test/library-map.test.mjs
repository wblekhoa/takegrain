// PH-DATA-004. The map an assistant reads before it recommends anything.
import './empty-home.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {APP,init} from '../workspace.mjs';
import {styleCommand} from '../tooling/video/learn-style.mjs';
import {mapFiles,mapText} from '../tools/library-map.mjs';

const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'ph map '));
test.after(()=>fs.rmSync(tmp,{recursive:true,force:true}));
const cardIds=text=>[...text.matchAll(/^- ([a-z0-9][\w.-]*) · /gm)].map(m=>m[1]);

test('PH-DATA-004 the map files are current, short and lead only to cards that open',async()=>{
  const files=mapFiles();
  for(const [name,text] of Object.entries(files)) assert.equal(fs.readFileSync(path.join(APP,name),'utf8'),text,name+' is stale. Run npm run map');
  const map=files['docs/LIBRARY-MAP.md'],cards=files['docs/LIBRARY-CARDS.md'];
  assert.ok(Buffer.byteLength(map)<=8192,'map '+Buffer.byteLength(map));
  for(const code of ['M-CUTE','T-FOOD','U-AD','C-VFX','C-SOUND']) assert.match(map,new RegExp('^\\| '+code+' \\|','m'));
  // Every code on a card has a row on the map, and the other way round.
  const on=text=>new Set(text.match(/\b[MTUC]-[A-Z]+\b/g));
  assert.deepEqual([...on(cards)].sort(),[...on(map)].sort());
  const root=init(path.join(tmp,'data')),ids=cardIds(cards);
  assert.ok(ids.length>200);
  for(const id of ids) assert.equal((await styleCommand(root,['show',id])).id,id);
});
test('PH-DATA-004 codes, everyday words and a card id lead to the same cards',()=>{
  const cute=mapText(null,['M-CUTE','T-KIDS']);
  assert.ok(cardIds(cute).slice(0,4).includes('crayon-book'),cute);
  assert.match(mapText(null,['video dễ thương cho bé']),/M-CUTE.*T-KIDS/);
  assert.match(mapText(null,['video dễ thương cho bé']),/- crayon-book · .*[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/);
  for(const q of ['sound effects for a cooking video','side effect']) assert.doesNotMatch(mapText(null,[q]),/U-EXPLAIN \(/,q);
  assert.equal(mapText(null,['M-CUTE T-KIDS']),cute);
  // A wedding film is about the wedding, so a pet clip that is also a story stays out.
  const wedding=mapText(null,['wedding film with smooth transitions']);
  assert.doesNotMatch(wedding,/halftone-dossier/);
  assert.ok(cardIds(wedding.slice(wedding.indexOf('Looks ('))).slice(0,3).includes('impasto'),wedding);
  for(const q of ['cute but not for kids','dễ thương nhưng không dành cho trẻ em']) {
    const grown=mapText(null,[q]);
    assert.match(grown,/Left out: T-KIDS/,q);
    assert.doesNotMatch(grown,/crayon-book/,q);
  }
  assert.match(mapText(null,['sound effect']),/C-SOUND[\s\S]*- audio-foley · /);
  assert.match(mapText(null,['hiệu ứng hình']),/C-VFX[\s\S]*- vfx-speed-ramp · /);
  assert.match(mapText(null,['smooth transition techniques']),/C-TRANSITION[\s\S]*- transition-match-cut · /);
  const card=mapText(null,['glass-product']);
  assert.match(card,/May go with[\s\S]*- motion-3d-camera-orbit · /);
});
test('PH-DATA-004 refusals, adults and words without a code are read too',()=>{
  for(const q of ['calm video without transitions','calm video, no smooth transitions','video nhẹ nhàng, không dùng chuyển cảnh']) {
    const out=mapText(null,[q]);
    assert.match(out,/Left out: .*C-TRANSITION/,q);
    assert.doesNotMatch(out,/transition-match-cut/,q);
  }
  assert.match(mapText(null,['video du lịch dùng hiệu ứng hình']),/vfx-speed-ramp/);
  assert.match(mapText(null,['cute video for adults']),/Left out: T-KIDS/);
  for(const q of ['text behind subject','chữ nổi sau lưng người']) assert.ok(cardIds(mapText(null,[q])).includes('compositing-text-behind-object'),mapText(null,[q]));
  // A card that misses part of the goal says which part.
  assert.match(mapText(null,['M-SCARY','T-FOOD']),/- backrooms · .* · lacks T-FOOD/);
  // What was asked for first comes first.
  const sound=mapText(null,['C-SOUND','T-FOOD']);
  assert.ok(sound.indexOf('audio-foley')<sound.indexOf('rubber-hose'));
});
test('PH-DATA-004 refusals across "or", "not only", codes beside words, and text effects',()=>{
  for(const q of ['calm video without sound effects or transitions','calm video without transitions or sound effects','video nhẹ nhàng, không hiệu ứng âm thanh hay chuyển cảnh']) assert.match(mapText(null,[q]),/Left out: (?=.*C-SOUND).*C-TRANSITION/,q);
  const both=mapText(null,['not only sound effects but also transitions']);
  assert.match(both,/audio-foley/);assert.match(both,/transition-match-cut/);
  assert.match(mapText(null,['cute video for my bakery','U-BRAND']),/M-CUTE.*T-FOOD.*U-BRAND/);
  for(const q of ['hiệu ứng chữ chạy theo lời hát','text effects']) assert.doesNotMatch(mapText(null,[q]),/C-VFX/,q);
  assert.doesNotMatch(mapText(null,['product ad, no camera movement']),/Left out: .*T-PRODUCT/);
});
test('PH-DATA-004 a refused list of three is read whole',()=>{
  const out=mapText(null,['calm film, no music, captions or transitions']);
  assert.match(out,/Left out: (?=.*T-MUSIC)(?=.*C-TEXT).*C-TRANSITION/);
  assert.doesNotMatch(out,/caption-clean-subtitle|transition-match-cut/);
});
test('PH-DATA-004 several card ids open at once with their prompts, and an empty argument is no argument',()=>{
  const out=mapText(null,['audio-foley','risograph']);
  assert.match(out,/- audio-foley · [\s\S]*Prompt: Record an appropriate surface tap[\s\S]*- risograph · [\s\S]*Prompt: /);
  assert.equal(mapText(null,['']),mapText(null));
});
test('PH-DATA-004 the map admits a gap instead of stretching a card',()=>{
  const none=mapText(null,['M-SCARY','T-FOOD']);
  assert.match(none,/No card carries every code/);
  assert.match(mapText(null,['zxqv blorp']),/Nothing on the map matches/);
  assert.throws(()=>mapText(null,['M-NOPE']),/Unknown code M-NOPE/);
  assert.throws(()=>mapText(null,['M-CUTE','no-such-card']),/Unknown/);
});
test('PH-DATA-004 reading the map creates nothing',()=>{
  const data=path.join(tmp,'never');
  const out=execFileSync(process.execPath,[path.join(APP,'ph.mjs'),'map','M-CUTE'],{encoding:'utf8',env:{...process.env,PH_DATA_DIR:data}});
  assert.match(out,/crayon-book/);
  assert.equal(fs.existsSync(data),false);
});
