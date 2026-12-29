import {runtime, spec, build, mcp} from './lib/runtime.mjs';
import {applyVersion,generate,listAll,examples,projectInput,getVersion} from './lib/assets.mjs';
import {inspect} from './lib/inspect.mjs';
import {createHash} from 'node:crypto';

const string={type:'string',minLength:1};
const name={...string,pattern:'^[a-z0-9][a-z0-9_-]{0,63}$',description:'Stable asset ID, e.g. treasure-chest'};
const revision={...string,description:'Revision ID from list or generate'};
const budget={type:'integer',minimum:1,description:'Optional triangle budget'};
const file={...string,description:'Project-relative source file'};
const schema=(properties,required=[])=>({type:'object',properties,required,additionalProperties:false});
const entry=(name,summary,input,run,opts={})=>({name,summary,input,run,scope:'project',risk:'read',...opts});
const result=(data,text)=>({data,text});
async function create(input,host){
  const item=await generate(host,input);
  return result(item,'Preview '+item.dir+'/preview.png · '+item.stats.triangles+' triangles'+(item.overBudget?' (over budget)':'')+'. Review before importing.');
}
export default [
  entry('status','Check Sculta CLI and MCP. Built-in WASM works offline.',schema({}),async(_,host)=>{
    const rt=await runtime(host);
    const server=await mcp(host,rt).catch(e=>({kind:'unavailable',error:e.message}));
    return result({kind:rt.kind,version:rt.version,mcp:server},rt.version+' · '+rt.kind+' · MCP '+server.kind);
  },{scope:'global',examples:[{input:{}}]}),
  entry('spec','Read Sculta-Pipe syntax or an advanced topic via MCP or CLI.',schema({topic:{type:'string',enum:['patterns','deform','curves','uv','remesh','scene','stdlib','limits']}}),
    async({topic},host)=>({text:await spec(host,topic)}),{scope:'global'}),
  entry('generate','Build an editable candidate from complete Sculta-Pipe code or a bundled sample. Returns GLB, PNG and revision.',schema({name,code:{...string,description:'Complete self-contained Sculta-Pipe. Required with name unless using sample. Use distinct exported node names for parts and inst() copies.'},sample:{type:'string',enum:examples},budget}),
    create,{risk:'write',examples:[{input:{name:'gem',code:'gem = icosphere(0.25) | move(0,0,0.25)',budget:500}}]}),
  entry('export','Rebuild a project .sculta as a new candidate. Review then import with update to replace the pair.',schema({file,name,budget},['file']),create,{risk:'write',positional:['file'],examples:[{input:{file:'models/chest.sculta'}}]}),
  entry('render','Render a complete project .sculta in a chosen view.',schema({file,view:{type:'string',enum:['quad','iso','front','back','left','right','top']}},['file']),
    async({file,view='quad'},host)=>{
      file=projectInput(file);
      if(!file.endsWith('.sculta'))throw Error('Expected .sculta');
      const {png}=await build(host,Buffer.from(await host.read(file)).toString(),{view});
      const preview=await host.save('renders/'+Date.now()+'-'+view+'.png',png);
      return result({preview},preview);
    },{risk:'write',positional:['file']}),
  entry('inspect','Inspect a project GLB by file or a generated name and revision. Returns triangle count, materials and dimensions in meters.',schema({file,name,revision}),
    async(input,host)=>{
      if(input.file){
        const file=projectInput(input.file);
        if(!file.toLowerCase().endsWith('.glb'))throw Error('Expected GLB');
        const stats=inspect(await host.read(file),{lenient:true});
        return result(stats,JSON.stringify(stats));
      }
      const {stats,meta}=await getVersion(host,input);
      return result({...meta.stats,...stats,budget:meta.budget,exportBase:meta.exportBase},JSON.stringify({...meta.stats,...stats}));
    }),
  entry('list','List generated Sculta candidates, version IDs, and existing project .glb / .sculta 3D models.',schema({}),async(_,host)=>{
    const {items,files}=await listAll(host);
    const project=createHash('sha256').update(host.project).digest('hex').slice(0,16);
    const lines=[];
    for(const i of items) lines.push(i.name+' '+i.revision+' '+i.dir);
    for(const f of files) lines.push((f.model||f.source)+(f.source&&f.model?' (+'+f.source+')':'')+(f.stats?.triangles?' · '+f.stats.triangles+' tris':''));
    return result({items,files,project},lines.join('\n')||'No 3D models found in this project yet.');
  },{examples:[{input:{}}]}),
  entry('import','Import an approved revision as .sculta and .glb. Set update only after the user confirms replacement.',schema({name,revision,folder:{...string,description:'Optional project-relative directory, default assets/models'},update:{type:'boolean',default:false}},['name','revision']),
    async(input,host)=>{
      const pair=await applyVersion(host,input);
      return result(pair,'Imported '+pair.model+' and '+pair.source);
    },{risk:'write',examples:[{input:{name:'chest',revision:'1234567890000-abcd1234'}}]}),
];
