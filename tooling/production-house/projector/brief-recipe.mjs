// PH-DATA-002. Pure local selection for the CLI and the style mixer.
// Only use real cards from this workspace. A named film takes precedence over a genre default.
import {fold,readIdea} from './style-intent.mjs';
import {directions} from './style-mix.mjs';
import {lang} from './i18n.mjs';

export function briefRecipe(items,brief,{styles,language=lang,pick}={}) {
  const say=(vi,en)=>language==='vi'?vi:en;
  const text=fold(brief),idea=readIdea(brief);
  const wanted=new Set(idea.wanted.map(w=>w.id));
  const has=(...ids)=>ids.some(id=>wanted.has(id));
  const match=re=>re.test(text);
  const excludes=words=>new RegExp('\\b(?:no|without|avoid|exclude|not|khong|tranh|bo)(?: (?:dung|co|su dung|them|any|using))? (?:'+words+')\\b').test(text);
  const silent=excludes('sound|audio|am thanh|tieng') || match(/\b(muted|mute|silent|tat tieng)\b/);
  const noText=excludes('text|on screen text|chu|typography|tieu de');
  const captions=!noText && !excludes('captions|subtitles|phu de');
  const flat=excludes('3d|cgi');
  const locked=excludes('camera motion|camera movement|camera moves|di chuyen may|chuyen dong may|lia may') || match(/\b(static camera|locked camera|may co dinh|may dung yen|khung hinh co dinh)\b/);
  const quiet=has('calm','cozy','minimal','luxury') || match(/\b(cham|slow|gentle)\b/);
  const portrait=match(/\b(9 16|vertical|portrait video|doc|shorts|reels|tiktok)\b/);
  const time=brief.match(/\b(\d{1,4})\s*(?:[-\u2010\u2011]\s*)?(s|sec|seconds?|giay|giây|phut|phút|min|minutes?)\b/iu);
  const seconds=time?Number(time[1])*(/^(ph|m)/i.test(time[2])?60:1):null;
  const constraints={silent,noText,captionsAllowed:captions,flat,locked,portrait,seconds};
  const usable=it=>it.kind==='style' && (it.sample?.prompt || it.promptText) &&
    !(flat && (it.sample || /^(brick-toy|glass-product|lowpoly-island|white-model|data-physical|hd-2d|iso-infographic)$/.test(it.id) || /\b3d\b/.test(fold(it.title)))) &&
    !(noText && /^(swiss-motion|caption-news|dataviz|briefing-board|whiteboard|silent-film|news-package|archive-lighttable|countdown|satellite-briefing|dark-keynote|silkscreen-poster)$/.test(it.id)) &&
    !(locked && /^(lowpoly-island|archive-lighttable|white-model|satellite-briefing|living-screencast|hd-2d)$/.test(it.id)) &&
    !idea.avoided.some(id=>it.fit?.moods?.includes(id)) &&
    !excludes(fold(it.id));
  const pool=(styles??items).filter(usable);
  const byId=new Map(pool.map(i=>[i.id,i]));
  const tech=new Map(items.filter(i=>i.kind==='technique' && (i.promptText || !i.sourceOnly && i.summary)).map(i=>[i.id,i]));
  const rows=[];
  const none=()=>({status:'needs-detail',constraints,rows,question:say('Bạn muốn quay chủ thể nào, để làm gì và tạo cảm giác gì?','What should the video show, for whom, and how should it feel?')});
  if(!text || !pool.length) return none();
  const ranked=directions(pool,brief,10);
  const named=pool.find(i=>i.kind+':'+i.id===pick) ??
    pool.find(i=>(' '+text+' ').includes(' '+fold(i.id)+' ') || (i.sample && (' '+text+' ').includes(' '+fold(i.title.split(' · ')[0])+' '))) ??
    ranked.find(r=>r.direct)?.it;
  const chart=has('data') || match(/\b(chart|graph|bieu do|so lieu)\b/);
  const demo=has('app','screen') || match(/\b(saas|screencast|ui demo)\b/);
  const toy=match(/\b(toys?|do choi|lego|brick|robot)\b/);
  const interview=has('talk') || match(/\b(interview|phong van|talking head)\b/);
  const doc=match(/\b(phong su|documentary|lang nghe|tai lieu)\b/);
  const product=has('beauty','product') || match(/\b(perfume|nuoc hoa|packaging|bao bi)\b/);
  const food=has('food') || match(/\b(cafe|coffee|ca phe)\b/);
  const explain=has('explain','school','howto','science');
  const profile=demo?'demo':chart?'chart':interview?'talk':doc?'doc':toy?'toy':food?'food':product?'product':explain?'explain':'other';
  const preferred={
    demo:['living-screencast','dark-keynote'],chart:['dataviz','data-physical','pictogram-motion'],
    talk:['news-package','caption-news'],doc:['archive-lighttable','news-package','urban-sketch'],
    toy:['brick-toy','rubber-hose'],food:quiet?['watercolor','urban-sketch']:['rubber-hose','urban-sketch'],
    product:match(/\b(glass|perfume|nuoc hoa|thuy tinh)\b/)||has('luxury','beauty')?['glass-product','dark-keynote']:['dark-keynote','teardown'],
    explain:['whiteboard','pictogram-motion'],other:[]
  }[profile];
  const primary=named ?? preferred.map(id=>byId.get(id)).find(Boolean) ?? ranked.find(r=>r.score>0)?.it;
  if(!primary) return none();
  function add(it,role,why) {
    if(!it || rows.some(r=>r.it===it || r.role===role)) return;
    rows.push({it,role,why});
  }
  const detail=language==='vi'?primary.vi:primary.en;
  const cues=idea.wanted.filter(w=>!w.implied).map(w=>w.term);
  const evidence=[...new Set(cues)].slice(0,3).join(', ');
  const lead=named?say('Theo lựa chọn của bạn','Your selected look'):evidence||primary.title.split(' · ')[0];
  add(primary,'Phong cách chính',lead+' · '+(detail||primary.sample?.keep||primary.summary));
  const accent=(id,role,vi,en)=>add(byId.get(id),role,say(vi,en));
  const use=(id,role,vi,en)=>add(tech.get(id),role,say(vi,en));
  const move=(id,vi,en)=>use(id,'Chuyển động',vi,en);
  const camera=(id,vi,en)=>use(id,'Camera',vi,en);
  if(locked) camera('camera-static-shot','Khóa máy theo yêu cầu, để chuyển động nằm trong khung.','Lock the camera and keep action inside the frame.');
  if(profile==='chart'){
    if(!noText) move('motion-animated-bar-chart','So sánh các giá trị từ cùng gốc để người xem đọc đúng độ chênh.','Use a shared baseline to make differences comparable.');
    else move('animation-staging','Tách các nhóm bằng khoảng trống khi không có nhãn.','Separate groups spatially when labels are excluded.');
  } else if(profile==='demo'){
    move('motion-active-nav-underline','Giữ mắt người xem ở đúng tab khi giao diện đổi trạng thái.','Keep attention on the active tab as the UI changes.');
    if(!locked) camera('camera-reframing','Theo thao tác từ điều khiển đến kết quả.','Follow the action from control to result.');
  } else if(interview || doc){
    camera('camera-static-shot','Giữ góc ổn định để tập trung vào người nói hoặc bàn tay làm việc.','Hold a steady view of the speaker or craft at work.');
    move('edit-broll-overlay','Chèn chi tiết thật đúng lúc lời kể nhắc tới.','Cut to a concrete detail when the speaker mentions it.');
  } else if(toy || primary.id==='brick-toy'){
    if(!flat) move('motion-3d-assembly-animation','Cho từng khối vào đúng khớp để thấy quá trình lắp.','Seat parts in order so the assembly is readable.');
    else move('animation-anticipation','Báo trước cú nảy bằng một nhịp lấy đà.','Make the bounce readable with a short countermove.');
  } else if(food){
    camera('camera-static-shot','Giữ khung yên để thấy hơi nước và động tác rót.','Hold on the steam and pouring gesture.');
    move('transition-match-cut','Nối hình tròn từ miệng tách sang chi tiết kế tiếp.','Match the cup rim to a round detail in the next shot.');
  } else if(product || primary.id==='glass-product'){
    if(!flat && !locked) camera('motion-3d-camera-orbit','Cho ánh sáng lướt qua cạnh mà vẫn đọc được nhãn.','Reveal changing reflections while keeping the label readable.');
    move('editorial-cut-in','Từ toàn sản phẩm vào một chi tiết chứng minh lợi ích.','Cut closer to show a feature that supports the claim.');
  } else if(explain) {
    move('story-visual-metaphor','Dùng một vật đổi trạng thái để minh họa quan hệ nhân quả.','Show cause and effect with one changing object.');
  } else if(has('energetic','musicvideo') && !silent && !excludes('music|nhac')){
    move('transition-cut-on-beat','Đồng bộ thay đổi hình với nhịp nhấn.','Land visual changes on rhythmic accents.');
  } else move('animation-staging','Tách hành động chính để hình vẫn rõ khi thu nhỏ.','Isolate the main gesture so it reads at small size.');
  if(primary.id==='toy-mix-35-20261221' && !flat) accent('brick-toy','Tạo hình','Mượn lưới khớp gạch cho vật được lắp.','Borrow the stud grid for the assembled object.');
  if(!noText){
    if(captions && (interview||doc||match(/\b(captions?|subtitles?|phu de)\b/))) use('caption-clean-subtitle','Chữ','Chia lời nói theo cụm nghĩa để đọc kịp.','Break speech into readable phrases.');
    else if(!interview && !doc && !excludes('titles|tieu de')) accent('swiss-motion','Chữ','Chỉ mượn lưới căn chữ để tiêu đề không tranh chỗ với chủ thể.','Use only the alignment grid to keep titles clear of the subject.');
  }
  if(!silent && !excludes('sfx|hieu ung am thanh')){
    if(interview||doc||has('talk')) use('audio-dialogue-editing','Âm thanh','Giữ nhịp thở và nối tiếng phòng giữa các câu.','Preserve breath and room tone between phrases.');
    else if(toy||product||food) use('audio-foley','Âm thanh','Đặt tiếng vật liệu vào đúng khung tiếp xúc.','Sync material sounds to contact frames.');
    else if(match(/\b(voiceover|voice over|loi dan|thuyet minh)\b/)) use('audio-dialogue-editing','Âm thanh','Giữ rõ lời dẫn qua các điểm cắt.','Keep narration intelligible across cuts.');
  }
  if(portrait) use('edit-reframe-vertical','Tham khảo','Kiểm tra chủ thể và mép khung khi dựng dọc.','Check focal points and edges in the portrait crop.');
  if(rows.length<2){rows.length=0;return none();}
  return {status:'suggested',profile,constraints,rows};
}
