'use strict';
(()=>{
 const revision='?v=distinct-v2-20261201';
 const video=document.querySelector('#task-video');
 const tabs=[...document.querySelectorAll('[data-task]')];
 let manifest=null,selected='battery',pending=null;
 function seek(t){if(video.readyState>=1)video.currentTime=t;else pending=t;}
 video.addEventListener('loadedmetadata',()=>{if(pending!==null){video.currentTime=pending;pending=null;}});
 function select(id){
  selected=id;pending=null;video.pause();
  const item=manifest?.tasks.find(x=>x.id===id);
  tabs.forEach(tab=>{const on=tab.dataset.task===id;tab.setAttribute('aria-selected',String(on));tab.tabIndex=on?0:-1;});
  document.querySelector('#task-panel').setAttribute('aria-labelledby','task-tab-'+id);
  video.src='media/task-'+id+'.mp4'+revision;video.poster='media/task-'+id+'-poster.jpg'+revision;
  document.querySelector('#task-download').href=video.src;
  if(!item)return;
  document.querySelector('#task-title').textContent=item.title;
  document.querySelector('#task-description').textContent=item.description;
  video.setAttribute('aria-label',item.title+' — full recorded task');
  const chapters=document.querySelector('#task-chapters');chapters.replaceChildren();
  item.chapters.forEach(chapter=>{const button=document.createElement('button');button.type='button';button.textContent=chapter.title;button.addEventListener('click',()=>{seek(chapter.video_time_s);video.play().catch(()=>{});});chapters.append(button);});
  const metrics=document.querySelector('#task-measurements');metrics.replaceChildren();
  const motion=item.passage.metrics;
  const shape=id==='battery'?['Arm lowering',motion.tcp_excursion_in_base_m[2].toFixed(2)+' m']:id==='connector'?['Arm retraction',motion.tcp_excursion_in_base_m[0].toFixed(2)+' m']:['Tool yaw span',motion.wrist_yaw_span_deg.toFixed(0)+'°'];
  const entries=[['Passage base speed · 10th percentile',motion.base_speed_p10_m_s.toFixed(2)+' m/s'],shape,['Base + local arm motion',Math.round(motion.simultaneous_local_shape_fraction*100)+'% of passage'],['Final part error',(item.payload_position_error_m*1000).toFixed(1)+' mm']];
  entries.forEach(([label,value])=>{const box=document.createElement('div'),small=document.createElement('span'),strong=document.createElement('strong');small.textContent=label;strong.textContent=value;box.append(small,strong);metrics.append(box);});
 }
 tabs.forEach((tab,i)=>{tab.addEventListener('click',()=>select(tab.dataset.task));tab.addEventListener('keydown',event=>{let j;if(event.key==='ArrowRight')j=(i+1)%tabs.length;else if(event.key==='ArrowLeft')j=(i+tabs.length-1)%tabs.length;else if(event.key==='Home')j=0;else if(event.key==='End')j=tabs.length-1;else return;event.preventDefault();tabs[j].focus();select(tabs[j].dataset.task);});});
 document.querySelectorAll('[data-focus-task]').forEach(link=>link.addEventListener('click',()=>select(link.dataset.focusTask)));
 fetch('data/tasks.json'+revision).then(r=>{if(!r.ok)throw Error('Task metadata unavailable');return r.json();}).then(data=>{manifest=data;select(selected);}).catch(error=>{document.querySelector('#task-measurements').textContent='Task metadata could not be loaded. The full video remains available.';console.error(error);});
})();
