import {fileURLToPath} from 'node:url';
import path from 'node:path';
import fs from 'node:fs/promises';
import {inspect} from './inspect.mjs';

const bundled = name => fileURLToPath(new URL('../vendor/sculta/bin/'+name+'.mjs', import.meta.url));
const logLimit=1500;
async function invoke(host, program, args){
  const result=await host.run(program,args,{timeoutMs:120000,progress:false});
  host.signal?.throwIfAborted();
  if(result.exitCode!==0) throw Error((result.stderr||result.stdout||result.output||'Sculta failed').trim().slice(-logLimit));
  return result.stdout.trim();
}
export async function runtime(host,forceWasm=false) {
  if(!forceWasm && await host.which('sculta')){
    try{
      const version=await invoke(host,'sculta',['version']);
      if(/\b0\.6\.\d+\b/.test(version)) return {kind:'native',version,program:'sculta',prefix:[]};
    }catch{ host.signal?.throwIfAborted(); }
  }
  const prefix=[bundled('sculta')];
  return {kind:'wasm',version:await invoke(host,'node',[...prefix,'version']),program:'node',prefix};
}
export async function mcp(host,rt,topic) {
  const native=rt.kind==='native' && await host.which('sculta-mcp');
  const root=path.join(host.data,'reference');
  await fs.mkdir(root,{recursive:true});
  const server={program:native?'sculta-mcp':'node',args:[...(native?[]:[bundled('sculta-mcp')]),'--root',root],timeoutMs:12000};
  if(!topic) {
    const list=await host.mcp(server,'tools/list');
    return {kind:native?'native':'wasm',tools:list.tools.map(t=>t.name)};
  }
  const r=await host.mcp(server,'tools/call',{name:'inspect',arguments:{topic}});
  if(r.isError||!r.content?.[0]?.text) throw Error('MCP reference unavailable');
  return r.content[0].text;
}
export async function spec(host,topic) {
  const rt=await runtime(host);
  if(topic) try { return await mcp(host,rt,topic); } catch {host.signal?.throwIfAborted();}
  return invoke(host,rt.program,[...rt.prefix,'spec',...(topic?['--topic',topic]:[])]);
}
export async function build(host,code,{view='quad',forceWasm=false}={}) {
  if(!code.trim()||Buffer.byteLength(code)>250000) throw Error('Expected 1–250000 bytes of Sculta-Pipe');
  // The upstream WASM CLI preloads literal file references even inside comments.
  if(/\b(load|import|load_scene|load_solid|include)\s*\(/i.test(code)) throw Error('Use self-contained source without file imports.');
  const rt=await runtime(host,forceWasm);
  const dir=await fs.mkdtemp(path.join(host.data,'build-'));
  const file=name=>path.join(dir,'model.'+name);
  try{
    await fs.writeFile(file('sculta'),code);
    host.progress('Sculta · '+rt.kind+' · GLB + PNG',0.25);
    const raw=await invoke(host,rt.program,[...rt.prefix,'eval',...(rt.kind==='native'?['--no-fs']:[]),
      '--strict','--scene','--json','--critique','--profile','visual','--out',file('glb'),'--render',file('png'),'--size','1024','--view',view,file('sculta')]);
    const glb=await fs.readFile(file('glb')), png=await fs.readFile(file('png'));
    const stats=inspect(glb);
    let report;
    try{report=JSON.parse(raw);}catch{
      // host.run retains only the last 40k characters. Strict evaluation still ran.
      if(raw.length<39000) throw Error('Invalid Sculta report');
    }
    if(report && (!report.ok || report.boolean_approximate || Object.values(report.parts).some(p=>
      !p.watertight||p.non_manifold_edges||p.non_manifold_verts||p.boundary_edges||p.nan_verts))) throw Error('Strict geometry check failed');
    stats.runtime=rt.kind;
    stats.version=rt.version;
    stats.findings=report?.lint?.findings?.filter(x=>String(x.severity).toLowerCase()!=='info').slice(0,30)??[];
    stats.notes=report?.warnings??['Detailed lint output truncated by host'];
    return {glb,png,stats};
  }finally{await fs.rm(dir,{recursive:true,force:true});}
}
