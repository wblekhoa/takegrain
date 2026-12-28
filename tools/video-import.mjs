// PH-DATA-001. Read only the ISO BMFF index, never decode media or run user files on the server.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {Transform} from 'node:stream';
import {pipeline} from 'node:stream/promises';
import {draftRecipe,localProjects} from '../workspace.mjs';

export const maxVideoBytes=4*1024**3;
const invalid=()=>{throw Error('invalid_mp4');};
function count64(buf,at){
  const value=Number(buf.readBigUInt64BE(at));
  if(!Number.isSafeInteger(value)) invalid();
  return value;
}
function box(buf,at,remaining) {
  let size=buf.readUInt32BE(at),header=8;
  if(size===1){size=count64(buf,at+8);header=16;}
  if(size===0) size=remaining;
  if(size<header || size>remaining) invalid();
  return {type:buf.toString('latin1',at+4,at+8),size,header};
}
function* children(buf,type){
  let n=0;
  for(let i=0;i<buf.length;){
    if(++n>10000) invalid();
    const b=box(buf,i,buf.length-i);
    if(b.type===type) yield buf.subarray(i+b.header,i+b.size);
    i+=b.size;
  }
}
function child(buf,type){return children(buf,type).next().value ?? invalid();}
function gcd(a,b){return b?gcd(b,a%b):a;}
function videoTrack(moov){
  for(const track of children(moov,'trak')){
    const media=child(track,'mdia');
    if(child(media,'hdlr').toString('latin1',8,12)!=='vide') continue;
    const tk=child(track,'tkhd'),at=tk[0]===1?52:40;
    let w=tk.readUInt32BE(at+36)>>>16,h=tk.readUInt32BE(at+40)>>>16;
    if(tk.readInt32BE(at)===0 && tk.readInt32BE(at+4)!==0) [w,h]=[h,w];
    const md=child(media,'mdhd'),scale=md.readUInt32BE(md[0]===1?20:12);
    const table=child(child(media,'minf'),'stbl'), times=child(table,'stts');
    const entries=times.readUInt32BE(4);
    if(!w || !h || !scale || entries>1000000 || times.length!==8+entries*8) invalid();
    let frames=0,ticks=0;
    for(let i=8;i<times.length;i+=8){
      const n=times.readUInt32BE(i);
      frames+=n;ticks+=n*times.readUInt32BE(i+4);
    }
    const duration=ticks/scale, rate=frames/duration;
    if(!Number.isSafeInteger(ticks)||!frames||!ticks||rate>1000||duration>86400) invalid();
    const divisor=gcd(w,h);
    return {format:{w,h,ratio:w/divisor+':'+h/divisor,fps:+rate.toFixed(3)},
      durationSeconds:+duration.toFixed(3),frames,codec:child(table,'stsd').toString('latin1',12,16)};
  }
  invalid();
}

export function probeVideo(file){
  const fd=fs.openSync(file,'r');
  try{
    const length=fs.fstatSync(fd).size;
    const read=(offset,size)=>{
      const bytes=Buffer.alloc(size);
      if(fs.readSync(fd,bytes,0,size,offset)!==size) invalid();
      return bytes;
    };
    let moov,media=false,n=0;
    for(let at=0;at<length;){
      const remaining=length-at;
      if(++n>4096 || remaining<8) invalid();
      const b=box(read(at,Math.min(16,remaining)),0,remaining);
      if(at===0 && b.type!=='ftyp') invalid();
      if(b.type==='mdat' && b.size>b.header) media=true;
      if(b.type==='moov'){
        if(moov || b.size>32*1024**2) invalid();
        moov=read(at+b.header,b.size-b.header);
      }
      at+=b.size;
    }
    if(!media || !moov) invalid();
    return videoTrack(moov);
  } finally {fs.closeSync(fd);}
}

export async function importVideo(root,input,name,size){
  if(!Number.isSafeInteger(size)||size<16||size>maxVideoBytes) throw Error('invalid_size');
  const title=path.basename(name).replace(/\.mp4$/i,'').replace(/[\x00-\x1f]/g,' ').trim().slice(0,160)||'Video';
  const parent=localProjects(root);
  const stage=fs.mkdtempSync(path.join(root,'.takegrain-import-'));
  try {
    for(const dir of ['source','output','footage']) fs.mkdirSync(path.join(stage,dir));
    const candidate='output/video.mp4',file=path.join(stage,candidate);
    let bytes=0;
    const hash=createHash('sha256');
    await pipeline(input,new Transform({transform(chunk,_,done){
      bytes+=chunk.length;
      if(bytes>size) return done(Error('invalid_size'));
      hash.update(chunk);done(null,chunk);
    }}),fs.createWriteStream(file,{flags:'wx',mode:0o600}));
    if(bytes!==size) throw Error('invalid_size');
    let info;
    try {info=probeVideo(file);} catch {invalid();}
    const sha256=hash.digest('hex'),slug='video-'+sha256.slice(0,24);
    const dir=path.join(parent,slug),ownerPath='projects/local/'+slug;
    const existing=fs.lstatSync(dir,{throwIfNoEntry:false});
    if(existing){
      try {
        const output=path.join(dir,candidate),manifest=path.join(dir,'video.json');
        if(!existing.isDirectory() || !fs.lstatSync(manifest).isFile() ||
          !fs.lstatSync(path.join(dir,'output')).isDirectory() || !fs.lstatSync(output).isFile() ||
          fs.statSync(output).size!==size) throw Error();
        const prior=JSON.parse(fs.readFileSync(manifest,'utf8'));
        if(prior.imported?.sha256!==sha256) throw Error();
        const current=createHash('sha256');
        for await (const chunk of fs.createReadStream(output)) current.update(chunk);
        if(current.digest('hex')!==sha256) throw Error();
        return {ownerPath,title:prior.title,...info,duplicate:true};
      } catch {throw Error('project_conflict');}
    }
    const write=(rel,value)=>fs.writeFileSync(path.join(stage,rel),JSON.stringify(value,null,2)+'\n',{flag:'wx',mode:0o600});
    write('source/brief.json',{idea:title,durationSeconds:info.durationSeconds,format:info.format.ratio,mix:[]});
    write('video.json',{schemaVersion:2,slug,title,engine:'external',status:'draft',...draftRecipe(root),
      format:info.format,briefRef:'source/brief.json',candidate,imported:{sha256,bytes,frames:info.frames,codec:info.codec,durationSeconds:info.durationSeconds}});
    fs.renameSync(stage,dir);
    return {ownerPath,title,...info,duplicate:false};
  } finally {
    // Only this request's private staging directory. Never touch a committed project.
    if(fs.existsSync(stage)) fs.rmSync(stage,{recursive:true,force:true});
  }
}
