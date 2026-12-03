/* Measured-time scan replay: draw only points acquired at or before the playhead. */
(() => {
  'use strict';
  const embedded = new URLSearchParams(location.search).get('embed') === '1';
  if (embedded) {
    document.documentElement.classList.add('embedded');
    new ResizeObserver(() => parent.postMessage({type:'mapping-replay-height',height:document.body.scrollHeight}, location.origin)).observe(document.body);
  }
  const $ = id => document.getElementById(id), canvas = $('replay-canvas');
  const gl = canvas.getContext('webgl', {antialias:true,alpha:true});
  const status = $('load-status');
  if (!gl) { status.textContent='此浏览器无法启用 WebGL。请使用支持 WebGL 的浏览器查看点云。'; return; }
  const vertex = `attribute vec4 point; uniform vec3 center; uniform vec2 angle;
    uniform float scale,aspect,now,size,dimGround; uniform vec3 tint; varying vec3 color;
    void main(){vec3 p=point.xyz-center;float c=cos(angle.x),s=sin(angle.x);
      float x=p.x*c-p.y*s;float d=p.x*s+p.y*c;
      float y=p.z*cos(angle.y)-d*sin(angle.y);float z=d*cos(angle.y)+p.z*sin(angle.y);
      gl_Position=vec4(x*scale/aspect,y*scale,-z/100.0,1.0);gl_PointSize=size;
      float h=clamp(point.z/2.2,0.0,1.0);
      color=mix(vec3(.25,.48,.62),vec3(.76,.91,.68),h);
      if(now-point.w<.52)color=vec3(1.,.91,.64);
      if(dimGround>0.5&&abs(point.z)<.04){color*=.35;gl_PointSize=max(1.0,size*.6);}
      if(tint.x>=0.0)color=tint;
    }`;
  const fragment = `precision mediump float; varying vec3 color; void main(){gl_FragColor=vec4(color,1.0);}`;
  function shader(type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;}
  const program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
  const loc=Object.fromEntries(['center','angle','scale','aspect','now','size','tint','dimGround'].map(n=>[n,gl.getUniformLocation(program,n)]));
  const attr=gl.getAttribLocation(program,'point'), buffer=gl.createBuffer(), pathBuffer=gl.createBuffer(), markerBuffer=gl.createBuffer();
  let token=0,frames=[],manifest=null,loaded=0,capacity=0,count=0,playhead=0,playing=false,last=0,selected='battery';
  let yaw=-.6,pitch=.65,span=10,center=[.5,0,.5],drag=null,drawPending=false,lastIndex=-2;
  let bounds=[[Infinity,Infinity,Infinity],[-Infinity,-Infinity,-Infinity]],currentView='local';
  const video=$('replay-video');let videoPending=2,videoOffset=2;
  video.addEventListener('loadedmetadata',()=>{video.currentTime=Math.min(videoPending,video.duration);});
  video.addEventListener('error',()=>{video.title='任务视频未能加载；点云回放仍可使用。';});
  function schedule(){if(!drawPending){drawPending=true;requestAnimationFrame(()=>{drawPending=false;draw();});}}
  function bind(b){gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.enableVertexAttribArray(attr);gl.vertexAttribPointer(attr,4,gl.FLOAT,false,0,0);}
  function indexAt(t){let lo=0,hi=frames.length;while(lo<hi){const mid=(lo+hi)>>1;if(frames[mid].time<=t)lo=mid+1;else hi=mid;}return lo-1;}
  function draw(){
    const ratio=Math.min(devicePixelRatio||1,2),w=Math.round(canvas.clientWidth*ratio),h=Math.round(canvas.clientHeight*ratio);
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);
    gl.uniform3fv(loc.center,center);gl.uniform2f(loc.angle,yaw,pitch);gl.uniform1f(loc.scale,2/span);gl.uniform1f(loc.aspect,w/h);gl.uniform1f(loc.now,playhead);gl.uniform1f(loc.size,Math.max(1.2,1.6*ratio));gl.uniform3f(loc.tint,-1,0,0);gl.uniform1f(loc.dimGround,$('dim-ground').getAttribute('aria-pressed')==='true'?1:0);
    const i=indexAt(playhead),frame=frames[i];
    if(frame){bind(buffer);gl.drawArrays(gl.POINTS,0,frame.end);gl.disable(gl.DEPTH_TEST);
      bind(pathBuffer);gl.uniform3f(loc.tint,.44,.94,.77);gl.drawArrays(gl.LINE_STRIP,0,i+1);
      bind(markerBuffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([...frame.sensor,0]),gl.DYNAMIC_DRAW);gl.uniform1f(loc.size,9*ratio);gl.drawArrays(gl.POINTS,0,1);
    }
    if(i!==lastIndex){lastIndex=i;$('point-count').textContent=(frame?.end||0).toLocaleString();$('scan-count').textContent=i+1;
      $('frame-label').textContent=`第 ${i+1} / ${manifest?.frames||0} 帧`;
      const phases={APPROACH:'接近工位',ALIGN:'对准',GRASP:'抓取',LIFT:'抬起',STOW:'收拢机械臂',CARRY:'搬运',PREPLACE:'安装对准',PLACE:'安装',RELEASE:'释放',WITHDRAW:'撤回',COMPLETE:'任务完成',LOCK:'锁紧',DOCK:'对接'};
      $('phase').textContent=frame?(phases[frame.phase]||frame.phase):'尚未开始扫描';
      const names={terrain:'地面',rocks:'岩石',fragments:'碎石',fixtures:'工作架 / 障碍'};
      $('return-counts').replaceChildren(...Object.entries(names).map(([key,name])=>{const e=document.createElement('span');e.textContent=`${name} ${(frame?.hits?.[key]||0).toLocaleString()}`;return e;}));
    }
    $('timeline').value=playhead;$('time-label').textContent=`${Math.max(0,playhead).toFixed(1)} / ${(manifest?.duration_s||0).toFixed(1)} s`;
  }
  function setPlaying(on){playing=on;$('play').textContent=on?'暂停建图':'播放建图';last=0;if(on){syncVideo();video.playbackRate=Number($('speed').value);video.play().catch(()=>{});requestAnimationFrame(tick);}else video.pause();}
  function syncVideo(){videoPending=Math.max(0,playhead)+videoOffset;if(video.readyState>=1&&Math.abs(video.currentTime-videoPending)>.15)video.currentTime=Math.min(videoPending,video.duration);}
  function tick(time){if(!playing)return;if(!video.paused&&video.readyState>=2)playhead=Math.max(-.01,video.currentTime-videoOffset);else if(last)playhead+=(time-last)/1000*Number($('speed').value);last=time;
    const available=frames.at(-1)?.time||0;
    if(playhead>=available){playhead=available;setPlaying(false);}
    draw();if(playing)requestAnimationFrame(tick);
  }
  function fitFull(){
    if(!Number.isFinite(bounds[0][0]))return;
    center=bounds[0].map((v,i)=>(v+bounds[1][i])/2);
    let xmax=0,ymax=0;
    for(const x of [bounds[0][0],bounds[1][0]])for(const y of [bounds[0][1],bounds[1][1]])for(const z of [bounds[0][2],bounds[1][2]]){
      const a=x-center[0],b=y-center[1],h=z-center[2],dx=a*Math.cos(yaw)-b*Math.sin(yaw),d=a*Math.sin(yaw)+b*Math.cos(yaw);
      xmax=Math.max(xmax,Math.abs(dx));ymax=Math.max(ymax,Math.abs(h*Math.cos(pitch)-d*Math.sin(pitch)));
    }
    span=2.3*Math.max(ymax,xmax*canvas.clientHeight/canvas.clientWidth);
  }
  function view(name){currentView=name;yaw=-.6;pitch=name==='top'?Math.PI/2:.65;span=10;center=[.5,0,.5];if(name==='full')fitFull();document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===name)));schedule();}
  async function get(url){const r=await fetch(url,{cache:'no-store'});if(!r.ok)throw Error(`无法读取扫描数据 (${r.status})`);return r.json();}
  async function select(scene){
    const current=++token;selected=scene;setPlaying(false);frames=[];loaded=0;count=0;capacity=0;playhead=-.01;lastIndex=-2;manifest=null;bounds=[[Infinity,Infinity,Infinity],[-Infinity,-Infinity,-Infinity]];
    $('timeline').disabled=true;['play','restart','show-all'].forEach(id=>$(id).disabled=true);
    document.querySelectorAll('[data-scene]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.scene===scene)));
    status.hidden=false;status.textContent='正在读取完整场景扫描…';view('local');
    video.src=`media/task-${scene}.mp4`;video.poster=`media/task-${scene}-poster.jpg`;videoPending=2;
    const root=`data/mapping/full-${scene}/`;$('source-link').href=root+'manifest.json';
    try{
      const initial=await get(root+'manifest.json?v=full-map-bundle-20261203');if(current!==token)return;manifest=initial;
      capacity=Math.max(manifest.points,2000000);bind(buffer);gl.bufferData(gl.ARRAY_BUFFER,capacity*16,gl.DYNAMIC_DRAW);
      $('timeline').max=manifest.duration_s;$('timeline').min=-.01;
      const bundle=manifest.frames_bundle?await get(root+manifest.frames_bundle):null;
      if(current!==token)return;
      if(bundle&&(!Array.isArray(bundle)||bundle.length!==manifest.frames))throw Error('扫描序列不完整');
      while(current===token){
        const end=manifest.frames;
        for(let start=loaded;start<end;start+=6){
          const packets=bundle?bundle.slice(start,start+6):await Promise.all(Array.from({length:Math.min(6,end-start)},(_,j)=>get(root+`frame_${String(start+j).padStart(5,'0')}.json`)));
          if(current!==token)return;
          for(const f of packets){
            const vertices=new Float32Array(f.points.length*4);f.points.forEach((p,j)=>{vertices.set(p,j*4);vertices[j*4+3]=f.time;for(let k=0;k<3;k++){bounds[0][k]=Math.min(bounds[0][k],p[k]);bounds[1][k]=Math.max(bounds[1][k],p[k]);}});
            if(count+f.points.length>capacity){throw Error('扫描仍在生成，请等待采集完成后刷新。');}
            bind(buffer);gl.bufferSubData(gl.ARRAY_BUFFER,count*16,vertices);count+=f.points.length;
            delete f.points;frames.push({...f,end:count});loaded++;
          }
          bind(pathBuffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(frames.flatMap(f=>[...f.sensor,0])),gl.STATIC_DRAW);
          status.textContent=`正在读取扫描 ${loaded} / ${end}…`;schedule();
        }
        if(manifest.status==='completed')break;
        await new Promise(resolve=>setTimeout(resolve,1500));if(current!==token)return;
        const next=await get(root+'manifest.json');if(current!==token)return;manifest=next;
      }
      if(current!==token)return;status.hidden=true;$('timeline').disabled=false;['play','restart','show-all'].forEach(id=>$(id).disabled=false);setPlaying(!matchMedia('(prefers-reduced-motion: reduce)').matches);schedule();
    }catch(error){if(current!==token)return;status.hidden=false;status.textContent=error.message+'。可切换场景重试。';}
  }
  document.querySelectorAll('[data-scene]').forEach(b=>b.addEventListener('click',()=>select(b.dataset.scene)));
  document.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>view(b.dataset.view)));
  $('reset-view').addEventListener('click',()=>view('local'));
  $('dim-ground').addEventListener('click',()=>{$('dim-ground').setAttribute('aria-pressed',String($('dim-ground').getAttribute('aria-pressed')!=='true'));schedule();});
  $('play').addEventListener('click',()=>{if(!playing&&playhead>=frames.at(-1).time)playhead=-.01;setPlaying(!playing);});
  $('restart').addEventListener('click',()=>{playhead=-.01;syncVideo();schedule();setPlaying(true);});
  $('show-all').addEventListener('click',()=>{setPlaying(false);playhead=frames.at(-1).time;syncVideo();schedule();});
  $('timeline').addEventListener('input',()=>{setPlaying(false);playhead=Number($('timeline').value);syncVideo();schedule();});
  $('speed').addEventListener('change',()=>{video.playbackRate=Number($('speed').value);});
  canvas.addEventListener('pointerdown',e=>{if(e.button!==0)return;drag=[e.clientX,e.clientY,yaw,pitch,...center];canvas.setPointerCapture(e.pointerId);});
  canvas.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag[0],dy=e.clientY-drag[1];if(e.shiftKey){const k=span/canvas.clientHeight;center=[drag[4]-dx*k*Math.cos(yaw)-dy*k*Math.sin(yaw),drag[5]+dx*k*Math.sin(yaw)-dy*k*Math.cos(yaw),drag[6]];}else{yaw=drag[2]+dx*.006;pitch=Math.max(-.3,Math.min(Math.PI/2,drag[3]+dy*.006));}schedule();});
  ['pointerup','pointercancel','lostpointercapture'].forEach(name=>canvas.addEventListener(name,()=>drag=null));
  canvas.addEventListener('wheel',e=>{e.preventDefault();span=Math.max(3,Math.min(40,span*Math.exp(e.deltaY*.001)));schedule();},{passive:false});
  canvas.addEventListener('keydown',e=>{if(e.key==='ArrowLeft')yaw-=.1;else if(e.key==='ArrowRight')yaw+=.1;else if(e.key==='ArrowUp')pitch=Math.min(Math.PI/2,pitch+.1);else if(e.key==='ArrowDown')pitch=Math.max(-.3,pitch-.1);else if(['+','='].includes(e.key))span=Math.max(3,span/1.1);else if(e.key==='-')span=Math.min(40,span*1.1);else return;e.preventDefault();schedule();});
  new ResizeObserver(()=>{if(currentView==='full')fitFull();schedule();}).observe(canvas);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)setPlaying(false);});
  select('battery');
})();
