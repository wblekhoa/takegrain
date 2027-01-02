// PH-DATA-002. Pure local selection for the CLI and the style mixer.
// Only use real cards from this workspace. A named film takes precedence over a genre default.
import {facetOf,fold,hasVoice,plain as spelled,readIdea,refusesTo} from './style-intent.mjs';
import {directions} from './style-mix.mjs';
import {lang} from './i18n.mjs';

// PH-DATA-002. These looks tell one kind of story. Without a word of it in the brief they only share a broad label
// ("wedding" and Lunar New Year are both festive), so they are not offered. Naming the style still picks it.
const themes = {
  'papercut-red': /\b(tet|lunar|new year|nam moi|trung thu|mid autumn|folk|dan gian|festival|le hoi|paper ?cut|cat giay|xuan ve|mua xuan|du xuan|don xuan)\b/,
  'shadow-puppet': /\b(puppets?|ghosts?|horror|halloween|truyen ma|ma quai|kinh di|mua roi|roi bong|myths?|legends?|folk|dan gian|truyen thuyet|co tich|festival|le hoi)\b/,
  'stained-glass': /\b(church|nha tho|christmas|giang sinh|noel|legends?|truyen thuyet|stained glass|kinh mau)\b/,
  'telestrator': ({text,has}) => (has('sport') && /\b(analysis|analyse|analyze|breakdown|phan tich)\b/.test(text)) || /\b(match|matches|tactics?|tactical|coach|coaching|football|soccer|basketball|volleyball|tennis|tran dau|chung ket|chien thuat|bong da|bong ro|bong chuyen|hlv|huan luyen)\b/.test(text),
  'midcentury-toon': /\b(cartoon|retro|vintage|1950s|appliances?|washing machine|fridge|hoat hinh|co dien|gia dung|may giat|tu lanh)\b/,
  'news-package': /\b(news|bulletin|roundup|headlines?|stock market|ban tin|tin tuc|thoi su|diem tin|thi truong)\b/,
  'backrooms': /\b(backrooms?|liminal|found footage|horror|scary|creepy|eerie|haunted|kinh di|rung ron|dang so|hanh lang vang)\b/,
  'game-show': /\b(game ?shows?|quiz|trivia|year in review|recap|award show|do vui|tong ket|tro choi truyen hinh)\b/,
  'kino-montage': /\b(constructivis[mt]|montage|collage|milestones?|histor(?:y|ical)|archives?|revolution|cot moc|lich su|tu lieu|cat dan)\b/,
  'lidar-survey': /\b(lidar|point clouds?|3d scans?|land survey|site survey|surveying|terrain|heritage sites?|quet 3d|khao sat|do dac|dia hinh)\b/,
  'microgame': /\b(mini ?games?|micro ?games?|comedy|funny|arcade|hai huoc|tro choi nho)\b/,
  'scifi-toon': /\b(sci ?fi|science fiction|portals?|aliens?|multiverse|cartoon|vien tuong|nguoi ngoai hanh tinh|hoat hinh)\b/,
  'spy-titles': /\b(sp(?:y|ies)|secret agents?|heist|detectives?|title sequence|1960s|60s|diep vien|gian diep|trinh tham)\b/,
  'visual-investigation': /\b(investigat\w*|evidence|timeline of|fact check\w*|verif\w+|reconstruct\w*|dieu tra|xac minh|kiem chung|bang chung)\b/,
  'woodcut': /\b(wood ?cuts?|folk|handicrafts?|artisans?|villages?|fairy tales?|khac go|thu cong|lang nghe|lang que|co tich|dan gian)\b/,
  // Anything small and polished that is sold for beauty. Clothes, shoes and bags are fashion too, but glass light does not suit them.
  'glass-product': ({text,has,raw}) => (has('beauty') && !/\b(shoes?|sneakers?|boots?|heels|sandals?|cloth(?:es|ing)|apparel|fashion|dress(?:es)?|shirts?|t shirts?|jeans|jackets?|coats?|outfits?|lookbook|tailors?|sewing|silk|textiles?|tiem may|tho may|(?:hand)?bags?|backpacks?|quan ao|thoi trang|tui xach|ao dai|ao thun|giay dep|giay chay|giay the thao|vay cuoi|trang phuc)\b/.test(text) && !/(?<!\p{L})(?:giày|dép|áo|váy|đầm|túi|quần)(?!\p{L})/u.test(raw)) || /\b(glass(?! (?:house|building|door|wall|window))|bottles?|perfume|fragrance|serum|skincare|cosmetics?|lotion|(?:face|hand|body|eye) cream|lip balm|makeup|lipstick|jewell?ery|thuy tinh|chai|nuoc hoa|my pham|duong da|cham soc da|son moi|trang suc)\b/.test(text),
};
// Uses that describe the picture itself. "Ad" or "story" fit almost any look, so they prove nothing.
const telling = new Set(['data','screen','howto','explain','musicvideo','bulletin','memory']);

export function briefRecipe(items,brief,{styles,language=lang,pick}={}) {
  const say=(vi,en)=>language==='vi'?vi:en;
  const text=fold(brief),idea=readIdea(brief);
  const wanted=new Set(idea.wanted.map(w=>w.id));
  const has=(...ids)=>ids.some(id=>wanted.has(id));
  const match=re=>re.test(text);
  const excludes=words=>refusesTo(brief,words);
  const silent=excludes('sound|audio|am thanh|tieng') || match(/\b(muted|mute|silent|tat tieng)\b/);
  const noText=excludes('text|on screen text|chu|typography|tieu de');
  const voice=!silent && hasVoice(brief);
  const captions=!noText && !excludes('captions|subtitles|phu de');
  const flat=excludes('3d|cgi');
  const locked=excludes('camera motion|camera movement|camera moves|di chuyen may|chuyen dong may|lia may') || match(/\b(static camera|locked camera|may co dinh|may dung yen|khung hinh co dinh)\b/);
  const stated=(...ids)=>ids.some(id=>idea.wanted.some(w=>w.id===id && !w.implied));
  const quiet=stated('calm','cozy','minimal','luxury') || match(/\b(cham|slow|gentle)\b/);
  const portrait=match(/\b(9 16|vertical|portrait video|doc|shorts|reels|tiktok)\b/);
  const time=brief.match(/\b(\d{1,4})\s*(?:[-\u2010\u2011]\s*)?(s|sec|seconds?|giay|giây|phut|phút|min|minutes?)\b/iu);
  const seconds=time?Number(time[1])*(/^(ph|m)/i.test(time[2])?60:1):null;
  const constraints={silent,noText,captionsAllowed:captions,flat,locked,portrait,seconds};
  const usable=it=>it.kind==='style' && (it.sample?.prompt || it.promptText) &&
    !(flat && (it.sample || /^(brick-toy|glass-product|lowpoly-island|white-model|data-physical|hd-2d|iso-infographic)$/.test(it.id) || /\b3d\b/.test(fold(it.title)))) &&
    !(noText && /^(swiss-motion|caption-news|dataviz|briefing-board|whiteboard|silent-film|news-package|archive-lighttable|countdown|satellite-briefing|dark-keynote|silkscreen-poster)$/.test(it.id)) &&
    !(locked && /^(lowpoly-island|archive-lighttable|white-model|satellite-briefing|living-screencast|hd-2d)$/.test(it.id)) &&
    !idea.avoided.some(id=>it.fit?.moods?.includes(id) || it.fit?.topics?.includes(id)) &&
    !(voice && it.id==='silent-film') &&
    !excludes(fold(it.id));
  const pool=(styles??items).filter(usable);
  const byId=new Map(pool.map(i=>[i.id,i]));
  const tech=new Map(items.filter(i=>i.kind==='technique' && (i.promptText || !i.sourceOnly && i.summary)).map(i=>[i.id,i]));
  const rows=[];
  const none=()=>({status:'needs-detail',constraints,rows,question:say('Bạn muốn quay chủ thể nào, để làm gì và tạo cảm giác gì?','What should the video show, for whom, and how should it feel?')});
  if(!text || !pool.length) return none();
  const themed=it=>{const theme=Object.hasOwn(themes,it.id) && themes[it.id];return !theme || (theme instanceof RegExp?theme.test(text):theme({text,has,raw:spelled(brief)}));};
  // A themed look that does not fit must not take the place of the next one that does.
  const ranked=[...directions(pool,brief,20).filter(r=>r.direct),...directions(pool.filter(themed),brief,20).filter(r=>!r.direct)];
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
    toy:['brick-toy','rubber-hose'],food:quiet?['watercolor','urban-sketch']:has('playful','cute')?['rubber-hose','risograph']:['risograph','urban-sketch'],
    product:['glass-product',...(has('tech','vehicle') || match(/\b(headphones?|earbuds|laptop|phone|camera|gadget|device|tai nghe|may tinh|dien thoai|may anh|thiet bi)\b/)?['teardown','dark-keynote']:[]),'swiss-motion'],
    explain:[...(has('sport')?['telestrator']:[]),...(themes['midcentury-toon'].test(text)?['midcentury-toon']:[]),'whiteboard','pictogram-motion'],other:[]
  }[profile];
  // Only the kind of video matched ("ad", "short"): a plain layout carries any subject better than a borrowed story.
  // A finished sample film brings its own story, so sharing a mood is not enough to offer it.
  const close=ranked.find(r=>r.score>0 && !r.partial && (!r.it.sample || r.fits.some(w=>!w.implied && facetOf[w.id]==='topics')))?.it, plain=has('ad','launch','brand','event','short')?byId.get('swiss-motion'):undefined;
  const primary=named ?? preferred.map(id=>byId.get(id)).find(it=>it && themed(it)) ?? close ?? plain ?? ranked.find(r=>r.score>0)?.it;
  if(!primary) return none();
  function add(it,role,why) {
    if(!it || rows.some(r=>r.it===it || r.role===role)) return;
    rows.push({it,role,why});
  }
  const detail=language==='vi'?primary.vi:primary.en;
  // The reason may only name words this card is filed under, never the whole brief.
  const filed=new Set(Object.values(primary.fit??{}).flat());
  const shared=idea.wanted.filter(w=>!w.implied && filed.has(w.id));
  const proof=shared.filter(w=>facetOf[w.id]!=='uses' || telling.has(w.id));
  const calm=quiet && filed.has('calm');
  const fit=named?'named':proof.length || calm?'close':'general';
  const lead=named?say('Theo lựa chọn của bạn','Your selected look'):
    proof.length?[...new Set(proof.map(w=>w.term))].slice(0,3).join(', '):
    calm?say('Hợp không khí nhẹ nhàng','Suits a calm mood'):
    say('Phong cách chung, không dành riêng cho chủ đề này','General look, not made for this subject');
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
    const cup=match(/\b(cafe|coffee|ca phe|tea|tra sua)\b/);
    if(cup) camera('camera-static-shot','Giữ khung yên để thấy hơi nước và động tác rót.','Hold on the steam and pouring gesture.');
    else camera('camera-static-shot','Giữ khung yên để thấy chất món ăn và đôi tay làm việc.','Hold on the texture of the food and the hands at work.');
    if(cup) move('transition-match-cut','Nối hình tròn từ miệng tách sang chi tiết kế tiếp.','Match the cup rim to a round detail in the next shot.');
    else move('transition-match-cut','Nối hình dáng của món này sang món kế tiếp.','Match the shape of one dish to the next.');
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
    if(interview||doc||voice) use('audio-dialogue-editing','Âm thanh','Giữ nhịp thở và nối tiếng phòng giữa các câu.','Preserve breath and room tone between phrases.');
    else if(toy||product||food) use('audio-foley','Âm thanh','Đặt tiếng vật liệu vào đúng khung tiếp xúc.','Sync material sounds to contact frames.');
  }
  if(portrait) use('edit-reframe-vertical','Tham khảo','Kiểm tra chủ thể và mép khung khi dựng dọc.','Check focal points and edges in the portrait crop.');
  if(rows.length<2){rows.length=0;return none();}
  // What the brief asked for and this look does not carry, in the user's own words.
  const missing=named?[]:[...new Set(idea.wanted.filter(w=>!w.implied && !w.viewer && facetOf[w.id]!=='uses' && !filed.has(w.id)).map(w=>w.term))].filter(term=>!/^(?:not|no|không|khong) /.test(term) && !shared.some(w=>w.term===term));
  return {status:'suggested',profile,fit,missing,constraints,rows};
}
