import * as T from '../templates/three/vendor/three.js';

export function guardOrbitPointers(canvas) {
  // OrbitControls stores positions only for touches. Mixing a mouse/pen drag
  // with a second pointer makes its pinch and cancel handlers read a missing position.
  const active=new Set();
  let device;
  canvas.addEventListener('pointerdown',event=>{
    if(active.size && (device!=='touch' || event.pointerType!=='touch')){
      event.stopImmediatePropagation();
      return;
    }
    device=event.pointerType;
    active.add(event.pointerId);
  });
  for(const type of ['pointermove','pointerup','pointercancel']){
    canvas.addEventListener(type,event=>{
      if(!active.size && type==='pointermove')return;
      if(!active.has(event.pointerId))event.stopImmediatePropagation();
      else if(type!=='pointermove')active.delete(event.pointerId);
    });
  }
  function cancel(pointerId){
    if(active.has(pointerId)){
      canvas.dispatchEvent(new PointerEvent('pointercancel',{pointerId,pointerType:device}));
    }
  }
  canvas.addEventListener('lostpointercapture',event=>cancel(event.pointerId));
  window.addEventListener('blur',()=>active.forEach(cancel));
  // OrbitControls can receive a pointer that WebKit has already cancelled.
  // Let its handlers finish so they can still clean up their drag state.
  for(const method of ['setPointerCapture','releasePointerCapture']){
    const original=canvas[method].bind(canvas);
    canvas[method]=pointerId=>{
      try{original(pointerId);}
      catch(error){
        if(error.name!=='NotFoundError')throw error;
        if(method==='setPointerCapture')queueMicrotask(()=>cancel(pointerId));
      }
    };
  }
}

export function createViewer(container) {
  const canvas=document.createElement('canvas');
  guardOrbitPointers(canvas);
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,preserveDrawingBuffer:true});
  if(!gl)throw Error('WebGL 2');
  const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true,preserveDrawingBuffer:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  container.append(canvas);
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(32,1,.01,70);
  const controls=new T.OrbitControls(camera,canvas);
  controls.enablePan=false;
  controls.minDistance=1.25;
  controls.maxDistance=10;
  controls.maxPolarAngle=Math.PI*.85;
  const dark=document.documentElement.dataset.appearance==='dark';
  const room=new T.RoomEnvironment(), env=new T.PMREMGenerator(renderer);
  scene.environment=env.fromScene(room,.04).texture;
  scene.environmentIntensity=.72;
  room.dispose();env.dispose();
  scene.add(new T.HemisphereLight(0xfff5e4,0x9ab6c1,1.12));
  const key=new T.DirectionalLight(0xfff1d6,2.02),rim=new T.DirectionalLight(0xb8edff,2.6);
  key.position.set(-4,7,4);rim.position.set(4,4,-4);scene.add(key,rim);
  const grid=new T.GridHelper(24,96,dark?0xc4fff1:0x295a57,dark?0xc4fff1:0x295a57);
  grid.material.transparent=true;grid.material.opacity=dark?.085:.12;
  grid.material.depthWrite=false;
  const pad=document.createElement('canvas');pad.width=pad.height=256;
  const c=pad.getContext('2d'), g=c.createRadialGradient(128,128,0,128,128,128);
  g.addColorStop(0,'rgba(9,20,22,0.62)');g.addColorStop(.55,'rgba(9,20,22,.32)');g.addColorStop(1,'rgba(9,20,22,0)');
  c.fillStyle=g;c.fillRect(0,0,256,256);
  const shadow=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:new T.CanvasTexture(pad),transparent:true,depthWrite:false}));
  shadow.rotation.x=-Math.PI/2;scene.add(grid,shadow);
  const draw=()=>renderer.render(scene,camera);
  let model,wire=false,serial=0,dist=4;
  function reset(){
    controls.target.set(0,0,0);
    camera.position.set(.68,.48,1).normalize().multiplyScalar(dist);
    controls.update();draw();
  }
  const resize=new ResizeObserver(()=>{
    const w=container.clientWidth,h=container.clientHeight;
    if(!w||!h)return;
    camera.aspect=w/h;camera.updateProjectionMatrix();
    renderer.setSize(w,h,false);draw();
  });
  resize.observe(container);controls.addEventListener('change',draw);
  function dispose(obj){
    obj?.traverse(n=>{
      if(!n.isMesh)return;
      n.geometry?.dispose();
      const mats=Array.isArray(n.material)?n.material:[n.material];
      for(const m of mats){
        if(!m)continue;
        for(const v of Object.values(m)){
          if(v&&v.isTexture)v.dispose();
        }
        m.dispose();
      }
    });
  }
  function setWire(value){
    wire=value;
    model?.traverse(n=>{
      if(!n.isMesh)return;
      const mats=Array.isArray(n.material)?n.material:[n.material];
      for(const m of mats) if(m) m.wireframe=value;
    });
    shadow.visible=!wire;draw();
  }
  function clear(){
    ++serial;
    if(model){scene.remove(model);dispose(model);model=null;}
    shadow.visible=false;draw();
  }
  function snapshot(){
    draw();
    return canvas.toDataURL('image/png');
  }
  let thumb=null,thumbTimer=null;
  function disposeThumb(){
    if(!thumb)return;
    thumb.envTex?.dispose();
    thumb.shadowGeo?.dispose();
    thumb.shadowMat?.map?.dispose();
    thumb.shadowMat?.dispose();
    thumb.renderer.dispose();
    thumb=null;
  }
  function getThumb(){
    clearTimeout(thumbTimer);
    if(!thumb){
      const tc=document.createElement('canvas');tc.width=tc.height=240;
      const tgl=tc.getContext('webgl2',{alpha:true,antialias:true,preserveDrawingBuffer:true});
      if(!tgl)return null;
      const tr=new T.WebGLRenderer({canvas:tc,context:tgl,alpha:true,antialias:true,preserveDrawingBuffer:true});
      tr.setPixelRatio(1);tr.setSize(240,240,false);
      const ts=new T.Scene(), tcam=new T.PerspectiveCamera(32,1,.01,70);
      const tRoom=new T.RoomEnvironment(), tPmrem=new T.PMREMGenerator(tr);
      const envTex=tPmrem.fromScene(tRoom,.04).texture;
      ts.environment=envTex;ts.environmentIntensity=.78;
      tRoom.dispose();tPmrem.dispose();
      ts.add(new T.HemisphereLight(0xfff5e4,0x9ab6c1,1.15));
      const tk=new T.DirectionalLight(0xfff1d6,2.05), trim=new T.DirectionalLight(0xb8edff,2.55);
      tk.position.set(-4,7,4);trim.position.set(4,4,-4);ts.add(tk,trim);
      const shadowGeo=new T.PlaneGeometry(1,1);
      const shadowMat=new T.MeshBasicMaterial({map:new T.CanvasTexture(pad),transparent:true,depthWrite:false});
      const tShadow=new T.Mesh(shadowGeo,shadowMat);
      tShadow.rotation.x=-Math.PI/2;ts.add(tShadow);
      thumb={canvas:tc,renderer:tr,scene:ts,camera:tcam,shadow:tShadow,shadowGeo,shadowMat,envTex};
    }
    thumbTimer=setTimeout(disposeThumb,8000);
    return thumb;
  }
  async function renderThumb(bytes){
    const ctx=getThumb();
    if(!ctx)return null;
    const {scene:obj}=await new T.GLTFLoader().parseAsync(bytes,'');
    ctx.scene.add(obj);
    try{
      const box=new T.Box3().setFromObject(obj,true), sz=box.getSize(new T.Vector3());
      const scale=1.62/Math.max(sz.x,sz.y,sz.z,1e-4);
      obj.scale.setScalar(scale);obj.position.copy(box.getCenter(new T.Vector3())).multiplyScalar(-scale);
      sz.multiplyScalar(scale);
      ctx.shadow.position.y=-sz.y/2-.002;
      ctx.shadow.scale.set(Math.max(.65,sz.x*1.52),Math.max(.65,sz.z*1.58),1);
      const d=Math.max(2.75,2.32*(sz.y*.9+sz.z*.26+sz.x*.16),2.32*(sz.x*.83+sz.z*.56))+.28;
      ctx.camera.position.set(.68,.46,1).normalize().multiplyScalar(d);
      ctx.camera.lookAt(0,0,0);
      ctx.renderer.render(ctx.scene,ctx.camera);
      return ctx.canvas.toDataURL('image/png');
    }finally{
      ctx.scene.remove(obj);dispose(obj);
      clearTimeout(thumbTimer);
      thumbTimer=setTimeout(disposeThumb,8000);
    }
  }
  return {reset,setWire,clear,snapshot,renderThumb,toggleGrid(){grid.visible=!grid.visible;draw();return grid.visible;},
    async show(bytes){
      const request=++serial;
      const {scene:obj}=await new T.GLTFLoader().parseAsync(bytes,'');
      if(request!==serial){dispose(obj);return;}
      if(model){scene.remove(model);dispose(model);}
      model=obj;scene.add(model);
      const box=new T.Box3().setFromObject(model,true), size=box.getSize(new T.Vector3());
      const scale=1.55/Math.max(size.x,size.y,size.z,1e-4);
      model.scale.setScalar(scale);model.position.copy(box.getCenter(new T.Vector3())).multiplyScalar(-scale);
      size.multiplyScalar(scale);
      grid.position.y=-size.y/2-.003;
      shadow.position.y=-size.y/2-.001;
      shadow.scale.set(Math.max(.6,size.x*1.58),Math.max(.6,size.z*1.65),1);
      const a=container.clientWidth/Math.max(container.clientHeight,1);
      dist=Math.max(2.8,2.36*(size.y*.9+size.z*.26+size.x*.16),2.35*(size.x*.83+size.z*.56)/Math.max(a,.55))+.36;
      setWire(wire);reset();
    }
  };
}
