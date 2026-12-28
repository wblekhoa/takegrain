// PH-DATA-003. Offline planning uses the same cards and exclusions as the mixer.
import fs from 'node:fs';
import path from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
import {draftRecipe,localProjects} from '../workspace.mjs';
import {fold} from '../tooling/production-house/projector/style-intent.mjs';
import {styleCommand,briefLanguage} from '../tooling/video/learn-style.mjs';

const beats={
  perfume:[
    'Shape the glass bottle with a narrow rim light against a dark background.|Catch the reflection of the cap in the curved glass.|Cut to the atomizer as a backlit mist fans out.|Let the mist clear until only the bottle and its reflection remain.',
    'Dùng một vệt sáng mảnh viền thân chai trên nền tối.|Bắt bóng nắp chai phản chiếu trên mặt kính cong.|Cắt cận đầu xịt khi màn sương bung ra trong ánh sáng ngược.|Để sương tan dần, chỉ còn chai và bóng phản chiếu.'
  ],
  coffee:[
    'Open on the cup rim catching the morning light.|Watch the first drops of coffee gather in the cup.|Match the swirling surface to the round tabletop.|Set the cup down in front of the waiting guest.',
    'Mở bằng vành tách bắt sáng buổi sớm.|Giữ hình ở những giọt cà phê đầu tiên.|Nối xoáy cà phê trong tách với mặt bàn tròn.|Đặt tách trước vị khách đang chờ.'
  ],
  robot:[
    'A sleeping robot sits folded into a compact shape.|One eye lights up as the joints unlock.|The feet touch down and the arms spring open.|The robot settles, looks up and waves.',
    'Robot đang ngủ, hai tay thu gọn sát thân.|Một mắt sáng lên khi khớp vai mở khóa.|Hai chân chạm đất làm cánh tay bật mở.|Robot đứng vững rồi ngẩng đầu vẫy tay.'
  ],
  demo:[
    'Show the task before the shortcut.|Isolate the control that starts it.|Follow one action until the interface responds.|Compare the saved result with the starting state.',
    'Cho thấy thao tác còn mất thời gian.|Làm nổi bật nút bắt đầu.|Theo một thao tác đến khi giao diện phản hồi.|Đối chiếu kết quả đã lưu với trạng thái đầu.'
  ],
  chart:[
    'Show the two quantities being compared.|Establish a shared baseline and units.|Reveal the gap using verified values.|Hold the comparison and name the source in the notes.',
    'Đặt hai đại lượng cần so sánh cạnh nhau.|Xác lập cùng gốc và đơn vị đo.|Cho thấy độ chênh bằng số đã xác minh.|Giữ khung so sánh và ghi nguồn trong ghi chú.'
  ],
  talk:[
    'Open on the speaker at the turning point.|Show the situation behind the story.|Cut to evidence of the change.|Return to the speaker for the takeaway.',
    'Mở bằng biểu cảm của người kể tại bước ngoặt.|Cho thấy hoàn cảnh trước đó.|Cắt sang hình ảnh chứng minh thay đổi.|Trở về người kể ở ý đọng lại.'
  ],
  doc:[
    'Establish the location with one telling detail.|Introduce the person through their routine.|Stay with the decisive gesture.|Return to the location to reveal what changed.',
    'Giới thiệu địa điểm qua một chi tiết đặc trưng.|Cho nhân vật xuất hiện qua công việc thường ngày.|Giữ hình ở động tác quyết định.|Trở về bối cảnh đầu để thấy thay đổi.'
  ],
  toy:[
    'Reveal the toy by its silhouette.|Show the first part moving out of place.|Make contact trigger the transformation.|Let the finished toy settle into its final pose.',
    'Hé lộ đồ chơi qua đường nét bóng đổ.|Cho chi tiết đầu tiên rời vị trí.|Dùng điểm chạm để kích hoạt biến đổi.|Để đồ chơi hoàn chỉnh dừng ở dáng kết.'
  ],
  food:[
    'Open on the texture of the main ingredient.|Frame the hands preparing it.|Hold on the change in texture during preparation.|Present the finished serving in context.',
    'Mở cận chất liệu nguyên liệu chính.|Đưa đôi tay chuẩn bị vào khung.|Giữ hình ở lúc nguyên liệu đổi kết cấu.|Đặt thành phẩm trong không gian thưởng thức.'
  ],
  product:[
    'Trace the silhouette with a strip of light.|Reveal a material detail in close-up.|Show one use that demonstrates the benefit.|Hold a clean product view with room around it.',
    'Dùng dải sáng phác đường viền sản phẩm.|Cận cảnh một chi tiết chất liệu.|Cho thấy một thao tác sử dụng thể hiện lợi ích.|Giữ toàn sản phẩm với khoảng trống xung quanh.'
  ],
  explain:[
    'Show the unexpected result first.|Isolate the starting condition.|Change one variable and follow the effect.|Return to the opening result with the cause visible.',
    'Cho thấy kết quả bất ngờ trước.|Tách riêng điều kiện ban đầu.|Thay một yếu tố và theo dõi hệ quả.|Trở lại kết quả đầu khi nguyên nhân đã rõ.'
  ],
  other:[
    'Introduce the subject through one distinctive detail.|Widen the view to establish context.|Show a single action that changes the situation.|Return to the first detail to reveal the outcome.',
    'Giới thiệu chủ thể qua một chi tiết đặc trưng.|Cho thấy toàn cảnh để xác lập bối cảnh.|Dùng một hành động làm thay đổi tình huống.|Trở lại chi tiết đầu để thấy kết quả.'
  ]
};
const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const validSlug=s=>typeof s==='string' && /^film-[a-f0-9]{16}$/.test(s);
function check(ok,code='invalid_plan'){if(!ok) throw Error(code);}
function line(value,limit){
  check(typeof value==='string' && value.trim() && value.length<=limit && !value.includes('\0'));
  return value.trim();
}
function format(ratio) {
  const sizes={'9:16':[1080,1920],'16:9':[1920,1080],'1:1':[1080,1080],'4:5':[1080,1350]};
  check(typeof ratio==='string' && Object.hasOwn(sizes,ratio));
  const [w,h]=sizes[ratio];
  return {ratio,w,h,fps:30};
}
export async function planProject(root,input){
  const idea=line(input.idea,2000);
  const language=input.language??briefLanguage(idea);
  check(['en','vi'].includes(language));
  const recipe=await styleCommand(root,['recipe',idea],language);
  if(!recipe.ingredients.length)return {status:recipe.status,question:recipe.question};
  const {constraints,ingredients,profile}=recipe;
  const seconds=constraints.seconds??30;
  check(Number.isInteger(seconds)&&seconds>=1&&seconds<=3600,'invalid_duration');
  const ratio=idea.match(/\b(?:9:16|16:9|1:1|4:5)\b/)?.[0]??
    (/\b(square|vuông)\b/iu.test(idea)?'1:1':constraints.portrait?'9:16':'16:9');
  const words=fold(idea);
  const theme=profile==='product' && /\b(perfume|nuoc hoa|fragrance)\b/.test(words)?'perfume':
    profile==='food' && /\b(coffee|ca phe)\b/.test(words)?'coffee':
    profile==='toy' && /\brobot\b/.test(words)?'robot':profile;
  const lines=beats[theme][language==='vi'?1:0].split('|');
  const roles=['Phong cách chính','Camera','Chuyển động','Âm thanh'];
  const indices=seconds===1?[0]:seconds<4?[0,3]:seconds<8?[0,2,3]:[0,1,2,3];
  const scenes=indices.map((n,i)=>{
    const cue=ingredients.find(x=>x.role===roles[n])??ingredients[0];
    return {start:Math.floor(seconds*i/indices.length),end:Math.floor(seconds*(i+1)/indices.length),
      action:lines[n],cue:cue.key};
  });
  const plan={schemaVersion:1,idea,language,title:idea.slice(0,100),seconds,format:format(ratio),
    constraints:{...constraints,seconds,portrait:['9:16','4:5'].includes(ratio)},ingredients,scenes};
  return {...plan,status:'suggested',fingerprint:digest(plan)};
}
function write(file,value){fs.writeFileSync(file,JSON.stringify(value,null,2)+'\n',{flag:'wx',mode:0o600});}
const steps=plan=>['script','assets',...plan.scenes.map((_,i)=>'shot-'+(i+1)),'edit','review'];
function report(plan){
  const tasks=steps(plan);
  return {...plan,tasks,next:tasks.find(id=>!plan.done.includes(id))??null};
}
export async function createProject(root,input,customScenes){
  const plan=await planProject(root,input);
  check(plan.status==='suggested','needs_detail');
  if(input.fingerprint!==undefined)check(input.fingerprint===plan.fingerprint,'stale_plan');
  if(input.actions!==undefined){
    check(Array.isArray(input.actions)&&input.actions.length===plan.scenes.length);
    plan.scenes.forEach((scene,i)=>{scene.action=line(input.actions[i],600);});
  }
  const duration=input.outputSeconds??plan.seconds;
  check(Number.isInteger(duration)&&duration>=(customScenes===undefined?plan.scenes.length:1)&&duration<=3600,'invalid_duration');
  plan.seconds=plan.constraints.seconds=duration;
  plan.format=format(input.outputRatio??plan.format.ratio);
  plan.constraints.portrait=['9:16','4:5'].includes(plan.format.ratio);
  if(!plan.constraints.portrait)plan.ingredients=plan.ingredients.filter(x=>x.key!=='technique:edit-reframe-vertical');
  plan.scenes.forEach((scene,i)=>{
    scene.start=Math.floor(duration*i/plan.scenes.length);
    scene.end=Math.floor(duration*(i+1)/plan.scenes.length);
  });
  // An assistant can supply a shot-by-shot breakdown instead of the short local outline.
  if(customScenes!==undefined){
    check(Array.isArray(customScenes) && customScenes.length>=1 && customScenes.length<=60);
    let start=0;
    plan.scenes=customScenes.map(shot=>{
      check(shot && Number.isInteger(shot.end) && shot.end>start && shot.end<=duration);
      const cue=shot.cue??plan.ingredients[0].key;
      check(plan.ingredients.some(item=>item.key===cue));
      const scene={start,end:shot.end,cue,action:line(shot.action,600)};
      start=shot.end;
      return scene;
    });
    check(start===duration);
  }
  plan.title=line(input.title??plan.title,160);
  const slug='film-'+randomUUID().replaceAll('-','').slice(0,16);
  const parent=localProjects(root),stage=fs.mkdtempSync(path.join(root,'.takegrain-plan-'));
  const {idea,title,seconds,format:videoFormat,ingredients}=plan;
  delete plan.fingerprint;
  delete plan.status;
  Object.assign(plan,{slug,revision:1,done:[]});
  try {
    for(const name of ['source','footage','output']) fs.mkdirSync(path.join(stage,name));
    write(path.join(stage,'source/brief.json'),{idea,durationSeconds:seconds,format:videoFormat.ratio,
      mix:ingredients.map(x=>x.key).filter(k=>k.length<=80)});
    write(path.join(stage,'source/style-recipe.json'),{
      ingredients:ingredients.map(({key,role})=>({key,role})),
      parts:Object.fromEntries(ingredients.map(x=>[x.role,x.why])),prompt:idea
    });
    write(path.join(stage,'source/production-plan.json'),plan);
    write(path.join(stage,'video.json'),{schemaVersion:2,slug,title,engine:'external',status:'draft',
      ...draftRecipe(root),format:videoFormat,briefRef:'source/brief.json'});
    fs.renameSync(stage,path.join(parent,slug));
    return report(plan);
  } finally {if(fs.existsSync(stage))fs.rmSync(stage,{recursive:true,force:true});}
}

function sourceDir(root,slug){
  check(validSlug(slug));
  let dir=fs.realpathSync(root);
  for(const name of ['projects','local',slug,'source']){
    dir=path.join(dir,name);
    check(fs.lstatSync(dir).isDirectory());
  }
  return dir;
}
export function readPlan(root,slug){
  const file=path.join(sourceDir(root,slug),'production-plan.json');
  const stat=fs.lstatSync(file);
  check(stat.isFile() && stat.size<=512*1024);
  const plan=JSON.parse(fs.readFileSync(file,'utf8'));
  check(plan.schemaVersion===1 && plan.slug===slug && Number.isSafeInteger(plan.revision) &&
    Array.isArray(plan.scenes) && plan.scenes.length && plan.scenes.length<=60 &&
    Array.isArray(plan.ingredients) && plan.ingredients.length && Array.isArray(plan.done));
  check(plan.ingredients.every(x=>x && typeof x.title==='string' && typeof x.key==='string' && typeof x.why==='string') &&
    plan.scenes.every(x=>x && typeof x.action==='string' && Number.isInteger(x.start) && Number.isInteger(x.end)) &&
    plan.format && typeof plan.format.ratio==='string');
  check(plan.done.every(id=>steps(plan).includes(id)) && new Set(plan.done).size===plan.done.length);
  return report(plan);
}
export function updatePlan(root,{slug,revision,step,done,action}){
  const dir=sourceDir(root,slug),lock=path.join(dir,'.production-plan.lock');
  const handle=fs.openSync(lock,'wx',0o600);
  try {
    const {tasks,next,...plan}=readPlan(root,slug);
    check(plan.revision===revision,'stale_plan');
    check(tasks.includes(step));
    if(action!==undefined){
      check(step.startsWith('shot-'));
      plan.scenes[Number(step.slice(5))-1].action=line(action,600);
      plan.done=plan.done.filter(id=>![step,'edit','review'].includes(id));
    } else {
      check(typeof done==='boolean');
      plan.done=plan.done.filter(id=>id!==step);
      if(done)plan.done.push(step);
    }
    plan.revision++;
    const tmp=path.join(dir,'.plan-'+randomUUID());
    write(tmp,plan);
    fs.renameSync(tmp,path.join(dir,'production-plan.json'));
    return report(plan);
  } finally {fs.closeSync(handle);fs.unlinkSync(lock);}
}
