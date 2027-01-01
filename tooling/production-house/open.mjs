// Double-click entry point. No pid files, background service registration or shell interpolation.
import {spawn, execFileSync} from 'node:child_process';
import {existsSync,readdirSync,statSync} from 'node:fs';
import {homedir} from 'node:os';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {setTimeout as sleep} from 'node:timers/promises';

export {identity as workspaceId} from '../../workspace.mjs';
import {APP as root,identity as workspaceId,workspace as dataRoot} from '../../workspace.mjs';
const url = port => 'http://127.0.0.1:' + port;
async function probe(port, id, timeout = 1200) {
  try {
    const r = await fetch(url(port) + '/__production-house/instance', {
      method:'HEAD', redirect:'manual', signal:AbortSignal.timeout(timeout)
    });
    return r.status === 204 && r.headers.get('x-ph-workspace') === id ? 'ours' : 'busy';
  } catch (err) {
    if (err.cause?.code === 'ECONNREFUSED') return 'free';
    if (err.name === 'TimeoutError') return 'slow';
    return 'busy';
  }
}

const portsOf = (id, preferred) => [preferred, ...Array.from({length:6}, (_,i) => 54000 + (parseInt(id.slice(0,6),16)+i)%9000)];

/** When the app's own files last changed, by a git pull or an unzip. */
function newest(dir) {
  return Math.max(0, ...readdirSync(dir,{withFileTypes:true}).filter(e => e.name !== 'node_modules' && !e.name.startsWith('.')).map(e => {
    const file = join(dir,e.name);
    if (e.isDirectory()) return newest(file);
    const {mtimeMs,ctimeMs} = statSync(file);
    return Math.max(mtimeMs,ctimeMs);
  }));
}
const appChanged = () => Math.max(...['tooling','tools','shared'].map(dir => newest(resolve(root,dir))), ...['ph.mjs','workspace.mjs','studio.mjs'].map(f => statSync(resolve(root,f)).ctimeMs));
// PH-DATA-001. The background server keeps the code it started with.
export async function outdated(address, changed = appChanged()) {
  const r = await fetch(new URL('/__production-house/instance',address), {method:'HEAD', signal:AbortSignal.timeout(5000)});
  return Number(r.headers.get('x-ph-started') ?? 0) < changed;
}

/** Stops the background servers of one data folder. Returns how many. */
export async function stop({workspace, preferred = 52943, timeout = 5000}) {
  const id = workspaceId(workspace);
  let stopped = 0, silent;
  for (const port of portsOf(id,preferred)) {
    const state = await probe(port,id,timeout);
    if (state === 'slow') silent ??= port;
    if (state !== 'ours') continue;
    const r = await fetch(url(port)+'/__production-house/stop', {method:'POST', headers:{'x-ph-workspace':id}, signal:AbortSignal.timeout(5000)});
    if (r.status !== 202) throw Error('The TakeGrain on port '+port+' was started by an older version, which has no stop command. End its "node" process once, or restart the computer.');
    for (let n = 0; await probe(port,id) !== 'free'; n++) {
      if (n > 50) throw Error('TakeGrain on port '+port+' is still finishing its work. Try again later.');
      await sleep(100);
    }
    stopped++;
  }
  if (!stopped && silent) throw Error('The program on port '+silent+' did not answer. It may be a busy TakeGrain. Try again in a moment.');
  return stopped;
}

export async function launch({workspace = dataRoot(), preferred = 52943} = {}) {
  const id = workspaceId(workspace);
  const ports = portsOf(id,preferred);
  const states = await Promise.all(ports.map(port => probe(port, id)));
  // Catalog hydration can block the Node event loop just after the browser opens.
  // A listening port with no response yet may already belong to this workspace.
  if (!states.includes('ours') && states.includes('slow')) {
    await Promise.all(ports.map(async (port,i)=>{
      if (states[i] === 'slow') states[i] = await probe(port,id,15000);
    }));
  }
  const existing = states.indexOf('ours');
  if (existing >= 0) return url(ports[existing]) + '/takegrain';
  if (states.includes('slow')) throw Error('The local server is busy. Try again in a few seconds.');
  for (const [i, port] of ports.entries()) {
    if (states[i] !== 'free') continue;
    const child = spawn(process.execPath, ['tooling/production-house/cli.mjs','serve','--root',workspace,'--port',String(port)], {
      cwd:root, detached:true, stdio:['ignore','ignore','pipe'], windowsHide:true
    });
    let error = '';
    child.stderr.on('data', data => { error = (error + data).slice(-1000); });
    child.once('error', e => { error = e.message; });
    child.unref();
    for (let n = 0; n < 300; n++) {
      await sleep(100);
      const state = await probe(port,id,15000);
      if (state === 'ours') {
        child.stderr.unref();
        return url(port) + '/takegrain';
      }
      if (state === 'busy' || state === 'slow') break;
      if (child.exitCode !== null || child.signalCode) throw Error(error || 'TakeGrain stopped while starting.');
    }
    child.stderr.unref();
    if (child.exitCode === null) throw Error('TakeGrain has not answered yet. Try again later.');
  }
  throw Error('Every local port is busy.');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    if (process.argv.includes('--desktop')) {
      if (process.platform !== 'darwin') throw Error('Use the shortcut in the project folder.');
      const target = resolve(homedir(),'Desktop','TakeGrain.app');
      if (existsSync(target)) throw Error('TakeGrain.app is already on the Desktop. The shortcut was left as it is.');
      const script = resolve(root,'TakeGrain.command');
      const escaped = JSON.stringify(script);
      execFileSync('/usr/bin/osacompile',['-o',target,'-e','do shell script quoted form of '+escaped]);
      // Give the applet the same mark as the browser without modifying its signed contents.
      const logo = resolve(root,'tooling/production-house/projector/production-house.svg');
      try {
        execFileSync('/usr/bin/osascript',['-l','JavaScript','-e',`function run(args) {
          ObjC.import('AppKit');
          const image = $.NSImage.alloc.initWithContentsOfFile(args[0]);
          if (!image || !image.isValid || !$.NSWorkspace.sharedWorkspace.setIconForFileOptions(image,args[1],0))
            throw Error('Icon unavailable');
        }`,logo,target]);
      } catch { console.warn('TakeGrain shortcut created with the default system icon.'); }
      console.log(target);
    } else if (process.argv.includes('--stop')) {
      const workspace = dataRoot({initialize:false});
      console.log(workspace && await stop({workspace}) ? 'TakeGrain has stopped.' : 'No TakeGrain from this app folder is running in the background. One started from another copy stops from that copy, and npm run serve stops with Ctrl+C.');
    } else {
      const address = await launch();
      console.log(address);
      if (await outdated(address).catch(() => false)) console.error('TakeGrain was updated after it started. Run "node ph.mjs stop", then open it again to use the new version.');
      if (!process.argv.includes('--no-browser')) {
        if (process.platform === 'win32') execFileSync('rundll32.exe',['url.dll,FileProtocolHandler',address]);
        else execFileSync(process.platform === 'darwin' ? '/usr/bin/open' : 'xdg-open',[address]);
      }
    }
  } catch (e) { console.error(e.message); process.exitCode = 1; }
}
