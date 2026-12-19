const $=id=>document.getElementById(id),crop=$('crop'),g=crop.getContext('2d'),sites={A:[80,71,'东门'],B:[80,198,'西门'],C:[258,198,'广场'],D:[432,69,'公园']}
let gallery=[],rank=[],marked=new Set(),ref,box,origin,all=false,focus,ms,showing=false
const coords=e=>{let r=crop.getBoundingClientRect();return [Math.max(0,Math.min(480,(e.clientX-r.left)*480/r.width)),Math.max(0,Math.min(272,(e.clientY-r.top)*272/r.height))]}
function draw(){
 g.fillStyle='#223b42';g.fillRect(0,0,480,272)
 let s=Math.min(480/ref.width,272/ref.height),w=ref.width*s,h=ref.height*s
 g.drawImage(ref,(480-w)/2,(272-h)/2,w,h)
}
function frame(){
 draw();g.fillStyle='#0e223e6a';g.beginPath();g.rect(0,0,480,272);g.rect(...box);g.fill('evenodd')
 g.strokeStyle='#56ffda';g.lineWidth=3;g.strokeRect(...box)
}
function reset(){box=[174,82,132,138];frame();invalidate()}
function invalidate(){
 rank=[];marked.clear();render()
 $('stats').textContent='参考区域已更新，请重新检索'
}
crop.onpointerdown=e=>{crop.setPointerCapture(e.pointerId);origin=coords(e)}
crop.onpointermove=e=>{
 if(!origin)return
 let [x,y]=coords(e),[a,b]=origin
 if(Math.abs(a-x)>=10&&Math.abs(b-y)>=10){
 box=[Math.min(a,x),Math.min(b,y),Math.abs(a-x),Math.abs(b-y)].map(Math.round);frame()
 }}
crop.onpointerup=crop.onpointercancel=()=>{origin=null;invalidate()}
function prepare(arr){
 arr.forEach((a,i)=>{a.id=i+1;a.src=a.img.toDataURL('image/jpeg',.84)})
 gallery=arr
}
function run(){
 const t=performance.now()
 draw()
 const q=Visual.query(crop,box)
 frame()
 rank=gallery.map(a=>({...a,...Visual.scan(q,a.img)})).sort((a,b)=>b.score-a.score)
 ms=Math.round(performance.now()-t)
 marked.clear();all=false;render()
}
function pick(){
 const k=$('example').selectedIndex
 ref=scene(k,1,13,true)
 box=[[195,93,90,120],[191,89,98,122],[183,80,114,134],[185,111,110,103],[159,89,162,122],[168,95,144,111]][k]
 frame();run()
}
function demo(){prepare(sampleSet());$('status').textContent='离线 · 合成图库';pick()}
$('restore').onclick=demo;$('example').onchange=pick;$('search').onclick=run;$('reset').onclick=reset
function selected(){return rank.filter(a=>marked.has(a.id)).sort((a,b)=>a.time.localeCompare(b.time))}
function toggle(a){marked.has(a.id)?marked.delete(a.id):marked.add(a.id);render();saveReview()}
function view(a){
 focus=a
 const c=$('full');c.width=a.img.width;c.height=a.img.height
 const ctx=c.getContext('2d');ctx.drawImage(a.img,0,0)
 ctx.strokeStyle='#54ffbd';ctx.lineWidth=Math.max(3,c.width/300);ctx.strokeRect(...a.box.map((v,i)=>v*(i%2?c.height:c.width)))
 $('caption').textContent=a.cam+'  '+sites[a.cam][2]+'  '+a.time+' · 图片 '+a.id
 $('check').textContent=marked.has(a.id)?'移出时间线':'人工复核 · 加入时间线'
 $('detail').showModal()
}
$('close').onclick=()=>$('detail').close()
$('check').onclick=()=>{toggle(focus);$('detail').close()}
$('use').onclick=()=>{ref=focus.img;reset();$('detail').close()}
function render(){
 const chosen=selected(),preview=!chosen.length,items=preview?rank.slice(0,4).sort((a,b)=>a.time.localeCompare(b.time)):chosen
 $('kind').textContent=preview?'前四候选 · 待复核':'人工选择 · '+chosen.length+' 张'
 $('title').textContent=preview?'候选时间顺序':'复核时间线'
 $('stats').textContent=gallery.length+' 张 · '+ms+' ms · 按外观相似度排序'
 $('showAll').textContent=all?'收起':'显示全部'
 $('export').disabled=preview
 $('report').hidden=parent===window
 $('report').disabled=preview
 $('tip').textContent=preview?'点开原图查看近似区域，手动勾选后才能导出。':'已选 '+chosen.length+' 张。上报只发送所选时间线与末张缩略图。'
 $('cards').replaceChildren();$('timeline').replaceChildren()
 rank.slice(0,all?rank.length:8).forEach((a,i)=>{
 let card=document.createElement('article')
 const on=marked.has(a.id);card.className=on?'picked':''
 card.innerHTML='<img alt="查看原图"><em>#'+(i+1)+' · '+(a.score*100).toFixed(0)+'</em><div class="row"><b>'+a.cam+' · '+sites[a.cam][2]+'</b><time>'+a.time+'</time><button class="tick">'+(on?'✓ 已复核':'加入复核')+'</button></div>'
 card.querySelector('img').src=a.src;card.querySelector('img').onclick=()=>view(a);card.querySelector('button').onclick=()=>toggle(a)
 $('cards').append(card)
 })
 const points=items.map(a=>sites[a.cam].slice(0,2).join(','))
 $('lines').innerHTML='<polyline points="'+points.join(' ')+'" stroke="#048579" stroke-width="4" stroke-dasharray="7 4" fill="none"/>'
 $('pins').innerHTML=''
 for(let [cam,[x,y,n]] of Object.entries(sites)){
 const indexes=items.flatMap((a,i)=>a.cam===cam?[i+1]:[])
 $('pins').insertAdjacentHTML('beforeend','<g transform="translate('+x+' '+y+')"><circle r="17" fill="'+(indexes.length?'#007c6d':'#829396')+'" stroke="white" stroke-width="3"/><text y="5" fill="white" text-anchor="middle">'+cam+'</text><text y="33" font-size="13" text-anchor="middle">'+n+' '+indexes.slice(0,4).join('·')+(indexes.length>4?'…':'')+'</text></g>')
 $('pins').lastElementChild.onclick=()=>{const a=items.find(a=>a.cam===cam)||rank.find(a=>a.cam===cam);if(a)view(a);else $('tip').textContent='当前点位暂无图片'}
 }
 items.forEach((a,i)=>{
 let el=document.createElement('button')
 el.innerHTML='<img alt=""><span><time>'+a.time+'</time><br>'+(i+1)+' · '+a.cam+' '+sites[a.cam][2]+'</span>'
 el.querySelector('img').src=a.src;el.onclick=()=>view(a);$('timeline').append(el)
 })
}
$('clear').onclick=()=>{marked.clear();render();saveReview()}
$('showAll').onclick=()=>{all=!all;render()}
$('export').onclick=()=>{
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob(['\ufeff图片编号,文件名,点位,时间,外观分,状态\r\n',selected().map(r=>[r.id,r.name||'合成图'+r.id,r.cam,r.time,r.score.toFixed(4),'人工选图'].join(',')).join('\r\n')],{type:'text/csv'}))
 a.download='人工复核时间线.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
$('report').onclick=()=>{
 const arr=selected(),r=arr.at(-1)
 if(!r||parent===window)return
 const c=document.createElement('canvas');c.width=600;c.height=338
 const s=Math.min(600/r.img.width,338/r.img.height)
 c.getContext('2d').drawImage(r.img,0,0,r.img.width*s,r.img.height*s)
 parent.postMessage({type:'sentinel-event',module:'07',camera:r.cam,title:'外观线索复核',note:'人工选图 · '+arr.map(a=>a.cam+' '+a.time).join(' → ').slice(0,225),image:c.toDataURL('image/jpeg',.8)},'http://127.0.0.1:19000')
 $('tip').textContent='已发送至综合平台。'
}
async function decode(file){
 if(!file||file.size>12*1024*1024||!/^image\/(png|jpeg)$/.test(file.type))throw Error('仅接受 12 MB 以内的 JPG、PNG。')
 if(file.type==='image/png'&&(await file.slice(0,65536).text()).includes('acTL'))throw Error('请使用静态图片。')
 const img=await createImageBitmap(file)
 if(img.width*img.height>20000000){img.close();throw Error('图片超过 2000 万像素。')}
 const c=document.createElement('canvas'),s=Math.min(1,1200/Math.max(img.width,img.height));c.width=Math.max(1,img.width*s);c.height=Math.max(1,img.height*s)
 c.getContext('2d').drawImage(img,0,0,c.width,c.height);img.close();return c
}
$('change').onclick=()=>$('file').click()
$('file').onchange=async e=>{try{ref=await decode(e.target.files[0]);reset()}catch(err){alert(err.message)}e.target.value=''}
for(let c of ['混合','A','B','C','D'])$('inputs').insertAdjacentHTML('beforeend','<label>'+c+'<input type="file" multiple accept=".jpg,.jpeg,.png"></label>')
$('batch').onclick=()=>$('importer').showModal()
$('cancel').onclick=()=>$('importer').close()
$('load').onclick=async()=>{
 const arr=[]
 $('load').disabled=true
 try{
 for(const [i,input] of [...$('inputs').children].entries())for(const f of input.lastChild.files){
 if(arr.length>=80)throw Error('最多 80 张。')
 const m=f.name.match(/^(?:([A-D])_)?([01]\d|2[0-3])([0-5]\d)([0-5]\d)(?:[_.-])/i)
 const cam=' ABCD'[i].trim()||m?.[1]?.toUpperCase()
 if(!cam||!m||(m[1]&&cam!==m[1].toUpperCase()))throw Error('点位或时间格式不正确：'+f.name)
 arr.push({cam,time:m.slice(2).join(':'),img:await decode(f),name:f.name.replace(/,/g,'_')})
 }
 if(!arr.length)throw Error('尚未选择图片。')
 prepare(arr);$('status').textContent='离线 · 自选图库';$('importer').close();$('failure').textContent='';run()
 }catch(e){$('failure').textContent=e.message}finally{$('load').disabled=false}
}
demo()

function saveReview(){
 try{
  const ref=$('example')?$('example').value:''
  const items=selected().map(a=>({cam:a.cam,time:a.time,score:a.score,name:a.name||('合成图'+a.id)}))
  fetch('/api/reviews',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({ref:ref,items:items})})
   .then(r=>r.ok?r.json():Promise.reject())
   .then(d=>{$('status').textContent='本机离线 · 已存 SQLite 复核记录 '+d.total+' 条'})
   .catch(()=>{})
 }catch(e){}
}
fetch('/api/reviews').then(r=>r.ok?r.json():Promise.reject()).then(d=>{$('status').textContent='本机离线 · 复核库 '+d.total+' 条'}).catch(()=>{});
