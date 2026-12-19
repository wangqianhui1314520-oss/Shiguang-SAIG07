// Color appearance retrieval. Only pixels enter this module. No file IDs, times, cameras or sample labels.
const Visual=(()=>{
 function grid(img){
   const s=72/Math.max(img.width,img.height), c=document.createElement('canvas')
   c.width=Math.max(8,Math.round(img.width*s)); c.height=Math.max(8,Math.round(img.height*s))
   const ctx=c.getContext('2d');ctx.drawImage(img,0,0,c.width,c.height)
   const a=ctx.getImageData(0,0,c.width,c.height).data
   const pixels=new Uint8Array(a.length/4)
   for(let i=0,j=0;i<a.length;i+=4,j++){
     const r=a[i],g=a[i+1],b=a[i+2],v=Math.max(r,g,b),u=Math.min(r,g,b),d=v-u
     if(d<26||d/v<.23||v<46) pixels[j]=Math.floor(v/40)
     else {let h=v===r?(g-b)/d:v===g?(b-r)/d+2:(r-g)/d+4
       pixels[j]=7+Math.round((h+6)*2)%12+(v>=145?12:0)}
   }
   return {pixels,w:c.width,h:c.height}
 }
 function desc(G,x,y,w,h,f){
   f.fill(0);let n=0
   for(let j=0;j<h;j++)for(let i=0;i<w;i++){
     const k=G.pixels[(y+j)*G.w+x+i],weight=k<7?1:2.8
     f[k]+=weight;f[(j*2<h?31:62)+k]+=weight;n+=weight
   }
   for(let i=0;i<f.length;i++)f[i]/=n
   return f
 }
 function compare(q,f){
   let v=0
   for(let i=0;i<93;i++)if(q[i])v+=(i<31?.72:.28)*Math.min(q[i],f[i])
   return v
 }
 function query(canvas,rect){
   const c=document.createElement('canvas');c.width=rect[2];c.height=rect[3]
   c.getContext('2d').drawImage(canvas,...rect,0,0,c.width,c.height)
   const G=grid(c)
   return {d:desc(G,0,0,G.w,G.h,new Float32Array(93)),ratio:c.width/c.height}
 }
 function scan(q,img){
   const G=grid(img),f=new Float32Array(93)
   let result={score:-1}
   for(const ratio of [q.ratio,q.ratio*.76,q.ratio*1.35]){
     const max=Math.min(G.h,G.w/ratio)
     for(const size of [.18,.25,.35,.45,.58,.74,1]){
       const w=Math.min(G.w,Math.max(3,Math.round(max*size*ratio))),h=Math.min(G.h,Math.max(3,Math.round(max*size)))
       const dx=Math.max(2,w>>2),dy=Math.max(2,h>>2)
       for(let y=0;y<G.h-h+dy;y+=dy)for(let x=0;x<G.w-w+dx;x+=dx){
        const xx=Math.min(x,G.w-w),yy=Math.min(y,G.h-h)
        const score=compare(q.d,desc(G,xx,yy,w,h,f))
        if(score>result.score)result={score,box:[xx/G.w,yy/G.h,w/G.w,h/G.h]}
       }
     }
   }
   return result
 }
 return {query,scan}
})()
