// PH-UI-001. The two pages that need no search words: Explore starts from an idea or a picture, What’s inside says what
// each library holds and what the AI does with it.
import { leadIcon } from './ui-states.mjs';
import { dataText, locale, t } from './i18n.mjs';
import { intentLabel } from './style-intent.mjs';
import { LIBRARY_GROUPS, KIND_HOME, routeHash } from './library-groups.mjs';
import { directions, ideaRoutes } from './style-mix.mjs';
import { SHOWCASE_JOBS, SOUND_JOBS } from './library-jobs.mjs';
import { searchShowcase, showcaseEndpoint, showcaseEntries, showcaseMediaUrl, validateShowcase } from './showcase-library.mjs';
import { musicBedsEndpoint, searchSounds, sfxEndpoint, sfxLibraryEndpoint, soundJobCounts, soundSamples } from './extra-libraries.mjs';
import { createSoundPlayer } from './sound-player.mjs';

/** `it` is the picture the visitor chose: it leads the suggestions on arrival. */
export const styleSearch = (q, it) => routeHash({ library: 'knowledge', scope: 'styles', ...(q.trim() ? { q: q.trim() } : {}), ...(it ? { pick: it.kind + ':' + it.id } : {}) });

// Pictures chosen by eye for labels whose top match reads as something else, best first; a missing one falls back to the matcher's order.
const PICTURE_FOR = {
  nostalgic: '1920s Silent Film', serious: 'Data Storytelling', calm: 'Colour Field soak-stain',
  dreamy: 'Pulsed woodland illumination', product: ['Product colourway lineup', 'Glass Product Render'], people: 'Umber glazes',
  bold: '60s Spy Title Sequence', work: 'Isometric Infographic', energetic: '80s Cel Anime',
  science: 'Microscope Story', minimal: 'One-line Drawing',
};
const pictureFor = label => [PICTURE_FOR[Object.keys(PICTURE_FOR).find(id => intentLabel(id) === label)] ?? []].flat();
const drawn = src => src.includes('/thumbnail.svg?');
/** Moods then subjects, each with a style the label really leads to. No picture appears twice; a source picture beats a drawing. */
export function pictureRoutes(items, sourcesOf, each = 6) {
  const used = new Set();
  return ideaRoutes(items, each).map(labels => labels.flatMap(label => {
    const fits = directions(items, label, 48).map(r => r.it).filter(it => !used.has(it) && sourcesOf(it).length);
    const it = pictureFor(label).map(title => fits.find(x => x.title === title)).find(Boolean) ?? fits.find(x => !drawn(sourcesOf(x)[0])) ?? fits[0];
    if (!it) return [];
    used.add(it);
    return [{ label, it }];
  }));
}

/** What is inside, then what the AI does with it. */
export const LIBRARY_ABOUT = {
  styles: t('Looks to choose from, from film to hand-drawn. AI builds the video in the look you pick.'),
  references: t('Videos and links that show how others do it. AI learns layout, pacing and motion here.'),
  showcase: t('Ways to show a product interface. AI uses them when a video needs an app on screen.'),
  sound: t('Music and sound effects. AI picks them to fit the scene and the pace.'),
  craft: t('Transitions, camera, text, color and short edit templates. Each one is a direction for AI to follow.'),
  lessons: t('Tools worth using for video. AI checks them when it chooses how to work.'),
};

const tally = entries => { const n = new Map(); for (const { job } of entries) n.set(job, (n.get(job) ?? 0) + 1); return n; };
/** Showcase and Sound live in their own files. A file that cannot be read gives null, never zero. */
export async function shelfCounts(fetcher = fetch) {
  const read = async url => { try { const r = await fetcher(url, { cache: 'no-store' }); return r.ok ? await r.json() : null; } catch { return null; } };
  const [cases, beds, all, few] = await Promise.all([showcaseEndpoint, musicBedsEndpoint, sfxLibraryEndpoint, sfxEndpoint].map(read));
  let showcase = null, covers = [], stills = null;
  try { const data = stills = validateShowcase(cases); showcase = data.stills.length + data.pending.length; covers = data.stills.map(s => ({ id: s.id, src: showcaseMediaUrl(s.id) })); } catch { /* the page itself reports the error */ }
  const sounds = (all ?? few)?.sounds;
  const known = (beds?.beds?.length ?? 0) + (sounds?.length ?? 0);
  const sound = known || (Array.isArray(beds?.beds) && Array.isArray(sounds)) ? known : null;
  // How many entries of each match the words; null when that library could not be read.
  // Sounds are not filed by need, so a need alone never counts them.
  const find = (q, need = []) => ({ showcase: stills && searchShowcase(stills, { query: q, need }).length, sound: need.length ? 0 : sound === null ? null : searchSounds({ beds, library: all, sfx: few }, q) });
  // Only What’s inside needs these, and the menu reads this shelf at every start, so they are counted on request.
  const groups = () => ({ showcase: stills && tally(showcaseEntries(stills)), sound: sound === null ? null : soundJobCounts({ beds, library: all, sfx: few }) });
  return { showcase, covers, sound, samples: soundSamples(beds, all ?? few), find, groups };
}

/** One row per library, in menu order. `count` is null when its file could not be read. */
export function libraryInventory(items, shelves) {
  return LIBRARY_GROUPS.map(({ id, label, route }) => ({
    id, label: dataText(label), href: routeHash(route),
    about: id === 'lessons' && items.some(it => it.kind === 'practice') ? t('Tools worth using and lessons from past videos. AI checks them when it chooses how to work.') : LIBRARY_ABOUT[id],
    count: id in shelves ? shelves[id] : items.filter(it => KIND_HOME[it.kind] === id).length,
  }));
}

/** The groups inside each library, in the order its own page shows them, with the same counts and an address that opens each one. */
export function libraryGroups(items, shelves, jobs = {}) {
  const own = shelves.groups?.() ?? {}, lists = { ...jobs, showcase: SHOWCASE_JOBS, sound: SOUND_JOBS };
  return LIBRARY_GROUPS.map(({ id, label, route }) => {
    const counts = id in shelves ? own[id] : tally(items.filter(it => KIND_HOME[it.kind] === id));
    return { id, label: dataText(label), groups: (lists[id] ?? []).map(j => ({ label: dataText(j.label), count: counts?.get(j.id) ?? 0, href: routeHash({ ...route, job: j.id }) })).filter(g => g.count) };
  }).filter(l => l.groups.length);
}

export function renderExplore({ assistant, root, el, button, items, sourcesOf, previewImage, onNavigate }) {
  const page = el('div', undefined, 'explore');
  const ask = el('form', undefined, 'explore-ask');
  const title = el('label', t('What video do you want to make?'), 'explore-title');
  const field = el('input'); field.type = 'search'; field.id = title.htmlFor = 'explore-idea'; field.name = 'q'; field.autocomplete = 'off';
  field.placeholder = t('A cozy coffee shop, slow pace');
  const go = leadIcon(el('button', t('Find a style'), 'button primary'), 'search'); go.type = 'submit';
  const line = el('div', undefined, 'explore-line'); line.append(field, go);
  const starter = el('details', undefined, 'explore-starter');
  const sample = t('20-second vertical perfume ad, glass bottle, no text');
  const request = el('textarea');
  request.readOnly = true;
  request.rows = 5;
  request.setAttribute('aria-label', t('Request for your assistant'));
  const status = el('span', '', 'muted');
  status.setAttribute('role', 'status');
  function updateRequest() {
    request.value = t('Read docs/AI.md and run node ph.mjs doctor --check. Keep my workspace. If it is ready, use style recipe for this brief: {0}. Explain the choices and suggest one test shot. Do not install, render, sync or publish.', JSON.stringify(field.value.trim() || sample));
    status.textContent = '';
  }
  field.addEventListener('input', updateRequest);
  updateRequest();
  const copy = button(t('Copy for AI'), async () => {
    const text = request.value;
    try {
      await navigator.clipboard.writeText(text);
      if (text === request.value) status.textContent = t('Copied.');
    } catch {
      request.select();
      status.textContent = t('Select and copy the request manually.');
    }
  });
  const actions = el('div', undefined, 'button-row');
  actions.append(copy, button(t('Try the sample brief'), () => onNavigate(styleSearch(sample))), status);
  starter.append(el('summary', t('Start with AI')), el('p', t('Open the TakeGrain folder in your AI assistant and paste this request.'), 'muted'), request, actions);
  ask.append(title, line, starter);
  ask.addEventListener('submit', event => { event.preventDefault(); onNavigate(styleSearch(field.value)); });
  page.append(ask);
  if(assistant){
    const {trigger,panel}=assistant(field);
    line.append(trigger);
    page.append(panel);
  }
  for (const [i, routes] of pictureRoutes(items, sourcesOf).entries()) {
    if (!routes.length) continue;
    const group = el('section', undefined, 'explore-group'), grid = el('div', undefined, 'explore-routes');
    for (const { label, it } of routes) {
      const link = el('a', undefined, 'explore-route'); link.href = styleSearch(label, it);
      const box = el('span', undefined, 'knowledge-media explore-picture');
      link.append(box, el('span', label, 'explore-label'));
      previewImage(box, [...sourcesOf(it)], { item: it, keepBox: true });
      grid.append(link);
    }
    group.append(el('h2', [t('By mood'), t('By subject')][i]), grid);
    page.append(group);
  }
  page.append(leadIcon(button(t('See what’s inside'), () => onNavigate(routeHash({ library: 'knowledge' })), 'button explore-more'), 'stock'));
  root.append(page);
}

// The pictures of each row, chosen by eye. A missing one falls back to a spread over the shelf, where neighbours look alike.
const WINDOWS = {
  styles: ['ukiyoe', 'cel-anime-80s', 'crayon-book', 'toy-mix-35-20261221'], references: ['aichrislee-922082', 'lalulu-create-091362', 'andriyfernandes-807308', 'niegramotny-197521'],
  showcase: ['nixtio-peptide-therapy', 'zajno-open-source-ai-tool', 'phenomenon-aquacrop-agri-app'],
  craft: ['parcel-idle', 'grid-bars', 'slider-retarget', 'caption-active-word-color'], lessons: ['cpp-3d-styles', 'asc', 'remotion'],
};
/** Four entries of `[{ id, sources }]` for one library's row. */
export function rowPictures(library, own) {
  const picked = (WINDOWS[library] ?? []).flatMap(id => own.find(x => x.id === id) ?? []);
  const rest = own.filter(x => !picked.includes(x)), step = Math.max(1, Math.floor(rest.length / 4));
  return [...picked, ...rest.filter((_, i) => i % step === 0)].slice(0, 4);
}

// PH-DATA-002. Counts come from the same snapshot as the cards. Additional shelves are separate.
function qualityPanel({el,button,openDetail,items,quality}) {
  const section=el('section',undefined,'resource-quality');
  const number=n=>n.toLocaleString(locale);
  const header=el('div',undefined,'quality-header');
  header.append(el('h2',t('Resource quality')),el('span',t('{0} catalog entries',number(quality.total)),'muted'));
  const body=el('div',undefined,'quality-body');
  const coverage=el('div',undefined,'quality-coverage');
  coverage.append(el('h3',t('Available prompts')));
  for(const [kind,scope,label] of [['technique','craft',t('Techniques')],['style','styles',t('Styles')]]) {
    const counts=quality.byKind[kind];
    if(!counts?.total) continue;
    const link=el(counts.withPrompt?'a':'div',undefined,'quality-link');
    if(counts.withPrompt) link.href=routeHash({library:'knowledge',scope,kind,ready:'prompt'});
    const bar=el('span',undefined,'quality-track'),fill=el('span');
    fill.style.width=100*counts.withPrompt/counts.total+'%';
    bar.append(fill);
    link.append(el('span',label),el('strong',number(counts.withPrompt)+' / '+number(counts.total)),bar);
    coverage.append(link);
  }
  const levels=el('div',undefined,'quality-levels');
  levels.append(el('h3',t('Evidence on this device')));
  const labels=[t('Index only'),t('Individual guidance'),t('Local preview'),t('Film and recipe'),t('Rated and saved')];
  labels.forEach((label,i)=>{
    const cell=el('div',undefined,'quality-level');
    cell.append(el('span','L'+(i+1),'muted'),el('span',label),el('strong',number(quality.levels[i+1])));
    levels.append(cell);
  });
  body.append(coverage,levels);
  section.append(header,body);
  const footer=el('div',undefined,'quality-footer');
  const skipped=Object.values(quality.skippedByReason).reduce((sum,n)=>sum+n,0);
  footer.append(el('span',t('{0} matches skipped during import',number(skipped)),'muted'));
  if(quality.reviewGroups) {
    const review=el('details',undefined,'quality-review');
    review.append(el('summary',t('Review possible duplicates ({0})',number(quality.reviewGroups))));
    const lookup=new Map(items.map(it=>[it.kind+':'+it.id,it]));
    const reason={title:t('Same title'),prompt:t('Same prompt'),filmHash:t('Same film'),id:t('Same ID')};
    for(const group of quality.review) {
      const line=el('div',undefined,'quality-pair');
      line.append(el('span',reason[group.reason],'muted'));
      for(const key of group.keys) {
        const it=lookup.get(key);
        if(it) line.append(button(it.title+' · '+it.id,()=>openDetail(it),'quality-option'));
      }
      review.append(line);
    }
    footer.append(review);
  } else footer.append(el('span',t('No matches to review')));
  section.append(footer);
  return section;
}

export function renderInventory({ root, el, items, shelves, jobs, sourcesOf, previewImage, button, openDetail, quality }) {
  if(quality) root.append(qualityPanel({el,button,openDetail,items,quality}));
  const rows = libraryInventory(items, shelves), list = el('div', undefined, 'inventory');
  for (const row of rows.filter(r => r.count !== 0)) {
    const line = el('section', undefined, 'inventory-row'), text = el('div', undefined, 'inventory-text'), view = el('div', undefined, 'inventory-pictures');
    if (row.id === 'sound') {
      for (const s of shelves.samples ?? []) {
        const tile = el('div', undefined, 'inventory-sound'); tile.append(el('span', s.title, 'inventory-sound-name'), createSoundPlayer(document, { src: s.src, label: s.title, seconds: s.seconds }));
        view.append(tile);
      }
    } else {
      view.setAttribute('aria-hidden', 'true');
      // Tools have no picture of their own, so their drawings explain them better than a project's banner does.
      const own = row.id === 'showcase' ? (shelves.covers ?? []).map(c => ({ id: c.id, sources: [c.src] }))
        : items.filter(it => KIND_HOME[it.kind] === row.id).map(it => { const all = sourcesOf(it); return { id: it.id, sources: row.id === 'lessons' ? all.filter(drawn) : all.filter(s => !drawn(s)) }; }).filter(x => x.sources.length);
      for (const { sources } of rowPictures(row.id, own)) {
        const box = el('span', undefined, 'knowledge-media'); view.append(box);
        previewImage(box, [...sources]);
      }
    }
    const link = el('a', undefined, 'inventory-link'); link.href = row.href;
    const name = el('strong', row.label);
    if (row.count) name.append(el('span', row.count.toLocaleString(locale), 'inventory-count'));
    link.append(name); text.append(link, el('p', row.about)); line.append(text);
    if (view.childElementCount) line.append(view);
    list.append(line);
  }
  root.append(list);
  const parts = libraryGroups(items, shelves, jobs);
  if (parts.length) {
    const index = el('section', undefined, 'inventory-groups');
    for (const { label, groups } of parts) {
      const part = el('section', undefined, 'inventory-group'), links = el('ul', undefined, 'ds-chip-group');
      for (const g of groups) {
        const item = el('li'), link = el('a', undefined, 'ds-chip'); link.href = g.href;
        link.append(el('span', g.label, 'ds-chip__label'), el('span', g.count.toLocaleString(locale), 'ds-chip__count')); item.append(link); links.append(item);
      }
      part.append(el('h3', label), links); index.append(part);
    }
    index.prepend(el('h2', t('By group'))); root.append(index);
  }
  const empty = rows.filter(r => r.count === 0);
  if (empty.length) {
    const line = el('p', t('Nothing here yet:') + ' ', 'muted inventory-empty');
    empty.forEach((r, i) => { const a = el('a', r.label); a.href = r.href; line.append(i ? ', ' : '', a); });
    root.append(line);
  }
}
