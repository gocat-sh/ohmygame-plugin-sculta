import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
import {build} from './runtime.mjs';
import {inspect} from './inspect.mjs';

const root='.ohmygame/media/plugins/ohmygame-plugin-sculta';
const mediaRoots=[
  root,
  '.ohmygame/media/plugins/sculta-3d',
  '.ohmygame/media/plugins/sculta',
];
const skipDirs=new Set(['node_modules','vendor','dist','build','out','target','coverage','__pycache__']);
const hash=b=>createHash('sha256').update(b).digest('hex');
const idPattern=/^[a-z0-9][a-z0-9_-]{0,63}$/;
const revPattern=/^\d{13}-[a-f0-9]{8}$/;
export const examples=['chest','robot','lamp','barrel','arch','crystal','wall'];
const sampleFile=(name,ext)=>new URL('../templates/three/models/'+name+'.'+ext,import.meta.url);

function relative(file) {
  if(typeof file!=='string'||!file||file.split('/').some(s=>!s||s.startsWith('.')||s.trim()!==s||/[\\:\0*?"<>|]/.test(s))) throw Error('Use a relative project path, e.g. assets/models');
  return file;
}

// Staged sources and generated previews are readable inputs, never import targets.
const stagingRoot='.ohmygame/';
export function projectInput(file) {
  if(typeof file!=='string') throw Error('Expected a project-relative file');
  const input=file.replace(/^\.\//,'');
  if(!input.startsWith(stagingRoot)) return relative(input);
  const staged=relative(input.slice(stagingRoot.length));
  if(/^chats\//i.test(staged)) throw Error('Use a model file outside the chats directory');
  return input;
}
function validate(name,revision,baseRoot=root){
  if(!idPattern.test(name)||!revPattern.test(revision)) throw Error('Invalid asset or revision');
  return baseRoot+'/'+name+'/'+revision;
}
async function readJSON(host,file){
  return JSON.parse(Buffer.from(await host.read(file)).toString('utf8'));
}
async function optional(host,file){
  try{return Buffer.from(await host.read(file));}catch(e){
    // Never interpret an unreadable file as an empty destination.
    try{await fs.lstat(path.join(host.project,file));}catch(err){if(err.code==='ENOENT')return null;}
    throw e;
  }
}
async function binding(host,name,baseRoot=root){
  const raw=await optional(host,baseRoot+'/'+name+'/import.json');
  if(!raw)return null;
  const link=JSON.parse(raw.toString());
  relative(link.base);
  return link;
}
async function anyBinding(host,name){
  for(const baseRoot of mediaRoots){
    const link=await binding(host,name,baseRoot);
    if(link) return link;
  }
  return null;
}
async function resolveRevisionDir(host,name,revision){
  for(const baseRoot of mediaRoots){
    const dir=validate(name,revision,baseRoot);
    if(await optional(host,dir+'/metadata.json')) return dir;
  }
  return validate(name,revision,root);
}

async function scanProjectFiles(host,linkedBases){
  const pairs=new Map();
  let scannedFiles=0;
  const maxFiles=60;
  const maxDepth=6;

  async function walk(folder,depth){
    if(depth>maxDepth||scannedFiles>=maxFiles) return;
    let entries=[];
    try{entries=await host.list(folder);}catch{return;}
    // Skip plugin package folders (e.g. Plugin Studio's own plugin/ source tree).
    if(folder!=='.'&&entries.includes('omg-plugin.json')) return;
    for(const entry of entries){
      if(scannedFiles>=maxFiles) break;
      if(entry.startsWith('.')) continue;
      if(entry.endsWith('/')){
        const dirName=entry.slice(0,-1);
        if(skipDirs.has(dirName)) continue;
        const next=folder==='.'?dirName:folder+'/'+dirName;
        await walk(next,depth+1);
        continue;
      }
      const lower=entry.toLowerCase();
      const isGlb=lower.endsWith('.glb');
      const isSculta=lower.endsWith('.sculta');
      if(!isGlb&&!isSculta) continue;
      const rel=folder==='.'?entry:folder+'/'+entry;
      const base=rel.slice(0,isGlb?-4:-7);
      let pair=pairs.get(base);
      if(!pair){
        pair={base,name:path.posix.basename(base),model:null,source:null};
        pairs.set(base,pair);
        scannedFiles++;
      }
      if(isGlb) pair.model=rel;
      if(isSculta) pair.source=rel;
    }
  }

  await walk('.',0);

  const files=[];
  for(const pair of pairs.values()){
    if(linkedBases.has(pair.base)) continue;
    let stats=null;
    if(pair.model){
      try{
        const bytes=await host.read(pair.model);
        stats=inspect(bytes,{lenient:true});
      }catch{
        try{
          const st=await fs.stat(path.join(host.project,pair.model));
          stats={triangles:0,parts:0,meshes:0,materials:0,bytes:st.size,size:[0,0,0],base:0};
        }catch{continue;}
      }
    }else if(pair.source){
      try{
        const st=await fs.stat(path.join(host.project,pair.source));
        stats={triangles:0,parts:0,meshes:0,materials:0,bytes:st.size,size:[0,0,0],base:0};
      }catch{continue;}
    }
    files.push({
      id:'file:'+pair.base,
      name:pair.name,
      base:pair.base,
      model:pair.model,
      source:pair.source,
      external:!pair.source,
      stats,
    });
  }
  return files.sort((a,b)=>a.base.localeCompare(b.base));
}

export async function list(host) {
  const items=[];
  const seen=new Set();
  for(const baseRoot of mediaRoots){
    let folders=[];
    try{folders=await host.list(baseRoot);}catch(e){
      try{await fs.stat(path.join(host.project,baseRoot));}catch(err){if(err.code==='ENOENT')continue;}
      throw e;
    }
    for(const folder of folders){
      const name=folder.slice(0,-1);
      if(!folder.endsWith('/')||!idPattern.test(name)) continue;
      const linked=await anyBinding(host,name);
      for(const sub of await host.list(baseRoot+'/'+name)){
        if(!sub.endsWith('/')||!revPattern.test(sub.slice(0,-1)))continue;
        const revision=sub.slice(0,-1);
        const key=name+'@'+revision;
        if(seen.has(key)) continue;
        seen.add(key);
        const dir=validate(name,revision,baseRoot);
        let meta;
        try{meta=await readJSON(host,dir+'/metadata.json');}catch{continue;}
        const {findings,notes,...stats}=meta.stats;
        items.push({name,revision,dir,stats,issues:(findings?.length||0)+(notes?.length||0),budget:meta.budget,linked});
      }
    }
  }
  return items.sort((a,b)=>b.revision.localeCompare(a.revision));
}

export async function listAll(host) {
  const items=await list(host);
  const linkedBases=new Set(items.map(i=>i.linked?.base).filter(Boolean));
  const files=await scanProjectFiles(host,linkedBases);
  return {items,files};
}

export async function generate(host,input){
  let {code,name,file,sample,budget}=input;
  if([code,file,sample].filter(Boolean).length!==1) throw Error('Specify exactly one source: code, file or sample');
  if(file){
    file=projectInput(file);
    if(!file.endsWith('.sculta')) throw Error('Expected .sculta');
    code=Buffer.from(await host.read(file)).toString('utf8');
    name??=path.posix.basename(file,'.sculta');
  }
  if(sample){
    if(!examples.includes(sample))throw Error('Unknown example');
    code=await fs.readFile(sampleFile(sample,'sculta'),'utf8');
    name??=sample;
  }
  if(!name||!idPattern.test(name))throw Error('Use an asset ID like treasure-chest');
  const {stats,png,glb}=await build(host,code);
  const revision=Date.now()+'-'+randomUUID().slice(0,8);
  const dir=validate(name,revision);
  const meta={stats,budget,sourceHash:hash(code),modelHash:hash(glb)};
  if(file && !file.startsWith(stagingRoot) && path.posix.basename(file,'.sculta')===name){
    const base=file.slice(0,-7), existing=await optional(host,base+'.glb');
    meta.exportBase=base;
    meta.previous=existing?hash(existing):null;
  }
  host.progress('Saving revision',0.87);
  for (const [suffix,data] of [['model.sculta',code],['model.glb',glb],['preview.png',png],['metadata.json',JSON.stringify(meta)]]){
    host.signal?.throwIfAborted();
    await host.save(name+'/'+revision+'/'+suffix,data);
  }
  return {name,revision,dir,stats,budget,overBudget:!!budget&&stats.triangles>budget};
}
export async function getVersion(host,{name,revision}){
  const dir=await resolveRevisionDir(host,name,revision);
  const meta=await readJSON(host,dir+'/metadata.json');
  const glb=Buffer.from(await host.read(dir+'/model.glb'));
  const code=Buffer.from(await host.read(dir+'/model.sculta'));
  if(hash(code)!==meta.sourceHash||hash(glb)!==meta.modelHash)throw Error('Revision changed on disk. Regenerate before importing.');
  const stats=inspect(glb);
  return {dir,meta,glb,code,stats};
}

const importing=new Set();
export async function applyVersion(host,input){
  const {name,revision,folder,update}=input;
  const {meta,glb,code}=await getVersion(host,input);
  const key=host.project+'/'+name;
  if(importing.has(key))throw Error('An import is already in progress');
  importing.add(key);
  try{
    const link=await anyBinding(host,name);
    const base=relative(folder?relative(folder)+'/'+name:link?.base??meta.exportBase??'assets/models/'+name);
    if(path.posix.basename(base)!==name)throw Error('Mismatched asset name');
    const source=base+'.sculta', model=base+'.glb';
    const oldCode=await optional(host,source), oldModel=await optional(host,model);
    if(oldCode||oldModel){
      if(!update)throw Error('Confirm update to replace the existing asset pair.');
      const sameExport=meta.exportBase===base && oldCode && hash(oldCode)===meta.sourceHash &&
        (oldModel?hash(oldModel):null)===meta.previous;
      const managed=link?.base===base&&oldCode&&oldModel&&hash(oldCode)===link.sourceHash&&hash(oldModel)===link.modelHash;
      if(!managed&&!sameExport)throw Error('Unrelated or externally changed files. Re-export the source or choose another folder.');
    }
    const record={base,revision,sourceHash:meta.sourceHash,modelHash:meta.modelHash};
    const written=[];
    try{
      for(const [file,data,old] of [[source,code,oldCode],[model,glb,oldModel]]){
        host.signal?.throwIfAborted();
        await host.write(file,data);
        written.push({file,old,data});
      }
      await host.write(root+'/'+name+'/import.json',JSON.stringify(record));
    }catch(err){
      for(const {file,old,data} of written.reverse()){
        if(old)await host.write(file,old);
        else if(hash(await host.read(file))===hash(data))await fs.unlink(path.join(host.project,file));
      }
      throw err;
    }
    return {source,model,name,revision};
  }finally{importing.delete(key);}
}
