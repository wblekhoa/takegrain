// PH-UI-001. Keep the preview separate from the persisted draft.
import {lang,t,dataText} from './i18n.mjs';

function el(tag,text,cls){
  const item=document.createElement(tag);
  if(text)item.textContent=text;
  if(cls)item.className=cls;
  return item;
}
function button(label,fn,primary=false){
  const b=el('button',label,primary?'button primary':'button');
  b.type='button';b.onclick=fn;
  return b;
}
function message(){
  const p=el('p','','muted');p.setAttribute('role','status');return p;
}
function errorText(e){
  if(e.code==='stale_plan')return t('This plan changed. Refresh before editing again.');
  if(e.code==='invalid_duration')return t('Use a duration between 1 and 3600 seconds.');
  return t('Could not save or load the plan. Check your workspace and try again.');
}
function recipe(plan){
  const details=el('details',null,'project-recipe');
  details.append(el('summary',t('Recipe · {0} cards',plan.ingredients.length)));
  for(const item of plan.ingredients){
    const row=el('div');
    row.append(el('strong',dataText(item.role)+' · '+item.title.split(' · ')[0]),el('p',item.why,'muted'));
    details.append(row);
  }
  return details;
}
function stamp(n){return Math.floor(n/60)+':'+String(n%60).padStart(2,'0');}
function cue(plan,scene){
  const card=plan.ingredients.find(x=>x.key===scene.cue);
  return stamp(scene.start)+' - '+stamp(scene.end)+' · '+(card?.title.split(' · ')[0]||scene.cue);
}
function caption(label,control){
  const row=el('label',label);row.append(control);return row;
}
function shotEditor(scene){
  const text=el('textarea');text.rows=3;text.required=true;text.maxLength=600;text.value=scene.action;
  return text;
}

export function projectPreview(field,request,open){
  const panel=el('section',null,'ph-card project-preview');
  panel.hidden=true;
  let version=0;
  const trigger=button(t('Plan video'),preview);
  field.addEventListener('input',()=>{version++;panel.hidden=true;});
  async function preview(){
    const idea=field.value.trim(),id=++version;
    const note=message();
    panel.replaceChildren(note);panel.hidden=false;
    if(!idea || idea.length>2000){
      note.textContent=t('Describe your subject and mood in 1 to 2000 characters.');field.focus();return;
    }
    trigger.disabled=true;
    note.textContent=t('Matching your idea to local resources…');
    try{
      const plan=await request({op:'plan',idea,language:lang});
      if(id!==version)return;
      if(plan.status!=='suggested'){note.textContent=plan.question;return;}
      const form=el('form'),title=el('input'),ratio=el('select'),seconds=el('input');
      title.value=plan.title;title.required=true;title.maxLength=160;
      for(const value of ['16:9','9:16','1:1','4:5'])ratio.add(new Option(value,value));
      ratio.value=plan.format.ratio;
      seconds.type='number';seconds.min=plan.scenes.length;seconds.max=3600;seconds.required=true;seconds.value=plan.seconds;
      const settings=el('div',null,'project-settings');
      settings.append(caption(t('Project title'),title),caption(t('Aspect ratio'),ratio),caption(t('Seconds'),seconds));
      const cards=recipe(plan);
      const story=el('div',null,'project-shots');
      const edits=plan.scenes.map((scene,i)=>{
        const text=shotEditor(scene);
        const label=caption(cue(plan,scene),text);
        story.append(label);
        return {label,text};
      });
      seconds.oninput=()=>{
        if(!seconds.checkValidity())return;
        edits.forEach(({label},i)=>{
          const cut=n=>Math.floor(Number(seconds.value)*n/edits.length);
          label.firstChild.textContent=cue(plan,{...plan.scenes[i],start:cut(i),end:cut(i+1)});
        });
      };
      const save=el('button',t('Create project'),'button primary');save.type='submit';
      const actions=el('div',null,'button-row');
      actions.append(save,button(t('Cancel'),()=>{panel.hidden=true;field.focus();}));
      form.append(el('h2',t('AI Project Assistant')),el('p',t('Local draft · Edit the scenes before creating a project.'),'muted'),
        settings,cards,el('h3',t('Storyboard')),story,actions,note);
      form.onsubmit=async e=>{
        e.preventDefault();
        if(save.disabled||id!==version)return;
        if(!title.value.trim()||edits.some(x=>!x.text.value.trim())){note.textContent=t('Enter a title and an action for each shot.');return;}
        save.disabled=trigger.disabled=field.disabled=true;
        form.inert=true;
        let created;
        try {
          created=await request({op:'create',idea,language:lang,fingerprint:plan.fingerprint,title:title.value,
            outputSeconds:Number(seconds.value),outputRatio:ratio.value,actions:edits.map(x=>x.text.value)});
          await open(created.slug);
        } catch(err){
          note.textContent=created?t('Project saved. Open All videos to find it.'):errorText(err);
        } finally {form.inert=false;trigger.disabled=field.disabled=false;save.disabled=!!created;}
      };
      note.textContent='';
      panel.replaceChildren(form);
      panel.scrollIntoView({block:'nearest'});
    }catch(e){note.textContent=errorText(e);}
    finally {trigger.disabled=false;}
  }
  return {trigger,panel};
}

export function productionProgress(workspace,request,phCard){
  let plan=workspace.productionPlan;
  const section=phCard(t('Production progress'),plan.seconds+' s · '+plan.format.ratio+' · '+plan.format.fps+' fps','project-progress');
  const labels={script:t('Script'),assets:t('Gather assets'),edit:t('Edit'),review:t('Check the export')};
  const label=key=>labels[key]??t('Shot {0}',key.split('-')[1]);
  const count=el('strong'),meter=el('progress'),note=message(),next=el('p');
  const list=el('div',null,'project-tasks');
  meter.max=plan.tasks.length;meter.setAttribute('aria-label',t('Production progress'));
  function refresh(){
    count.textContent=plan.done.length+' / '+plan.tasks.length;
    meter.value=plan.done.length;
    next.textContent=plan.next?t('Next · {0}',label(plan.next)):t('Checklist finished. Approval and posting are separate.');
  }
  refresh();
  section.actions.append(count);
  let saving=false;
  async function update(change){
    if(saving)return false;
    saving=true;
    list.inert=true;
    note.textContent='';
    try{
      const result=await request({op:'update',slug:plan.slug,revision:plan.revision,...change});
      workspace.productionPlan=plan=result;
      refresh();
      return true;
    }catch(e){note.textContent=errorText(e);return false;}
    finally{
      for(const item of list.querySelectorAll('input'))item.checked=plan.done.includes(item.value);
      saving=false;
      list.inert=false;
    }
  }
  for(const key of plan.tasks){
    const scene=key.startsWith('shot-')?plan.scenes[Number(key.slice(5))-1]:null;
    const row=el('label'),box=el('input'),text=el('span');
    box.type='checkbox';box.checked=plan.done.includes(key);
    text.append(el('strong',label(key)));
    box.value=key;
    box.onchange=()=>update({step:key,done:box.checked});
    row.append(box,text);
    const task=el('div',null,'project-task');
    task.append(row);
    if(scene){
      const description=el('span',scene.action);
      text.append(el('small',cue(plan,scene),'muted'),description);
      const edit=button(t('Edit shot'),()=>{
        const editor=shotEditor(scene);
        editor.setAttribute('aria-label',label(key));
        const controls=el('div',null,'button-row');
        const close=()=>{task.replaceChildren(row,edit);edit.focus();};
        controls.append(button(t('Save shot'),async()=>{
          if(!editor.value.trim()){editor.focus();return;}
          if(editor.value.trim()!==scene.action){
            if(!await update({step:key,action:editor.value}))return;
            scene.action=editor.value.trim();
            description.textContent=scene.action;
          }
          close();
        },true),button(t('Cancel'),close));
        const content=el('div',null,'project-edit');
        content.append(el('strong',label(key)),editor,el('small',t('Changes reopen this shot, editing and export checks.'),'muted'),controls);
        task.replaceChildren(content);editor.focus();
      });
      task.append(edit);
    }
    list.append(task);
  }
  const copy=button(t('Copy for AI'),async()=>{
    const prompt=t('Read docs/AI.md. Run node ph.mjs project show {0}. Refine the next incomplete task from the storyboard. Ask before spending, approving or publishing.',plan.slug);
    try {await navigator.clipboard.writeText(prompt);note.textContent=t('Copied.');}
    catch {note.textContent=prompt;}
  });
  section.body.append(el('p',plan.idea),recipe(plan),meter,next,list,copy,note);
  return section.card;
}
