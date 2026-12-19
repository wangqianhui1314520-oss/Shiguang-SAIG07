// Procedural vector illustrations, not photographs. Truth labels are only used by the test.
const palette=['#088aa8','#de4d23','#4443aa','#f0b91d','#2b9a59','#93429e']
function scene(k,cam,seed,query=false){
 const c=document.createElement('canvas');c.width=640;c.height=360
 const g=c.getContext('2d')
 function rect(color,x,y,w,h,r=0){g.fillStyle=color;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()}
 function dot(color,x,y,r){g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fillStyle=color;g.fill()}
 const dark='#24313f',white='#f2f1e7',col=palette[k]
 rect(['#c5ced4','#d8d5cd','#e4dccc','#d3d9da'][cam],0,0,640,360)
 rect('#aab6b8',0,0,640,173)
 for(let i=0;i<8;i++){let x=i*91-40+cam*8;rect('#7d9197',x,8,86,153);rect('#a0aeb3',x+4,12,81,101);rect('#627c7d',x,83,85,7)}
 rect('#4a6367',0,155,640,13)
 for(let i=0;i<7;i++){rect('#ffffff94',i*104-20,242,83,7);rect('#74818a58',i*104-20,194,2,166)}
 for(let x of [38,574]){rect('#5d7979',x,109,14,91,4);dot('#72867a',x+6,87,44);dot('#8b9b85',x-7,77,29);rect('#65737c',x-23,187,58,35,5)}
 const s=query?1:0.72+(seed*3%8)*.062, cx=query?320:148+(seed*151%336), cy=query?197:188+seed*7%38
 g.save();g.translate(cx,cy);g.scale(s*(1+.05*(seed%3)),s);g.rotate(query?0:(seed%5-2)*.047)
 rect('#38404433',-62,89,161,12,9)
 if(k===0){rect(dark,-26,-113,52,62,5);rect('#a2afb1',-21,-104,42,54);for(let x of [-36,36])dot(dark,x,88,9);rect(dark,-57,-71,114,155,13);rect(col,-54,-68,108,148,10);for(let i=0;i<5;i++)rect('#ffffff55',i*18-39,-56,6,126,4);rect(dark,17,-59,28,15,4)}
 if(k===1){rect(dark,-21,-87,42,27,9);rect(dark,-60,-74,120,154,40);rect(col,-56,-72,112,149,37);rect('#b93222',-47,8,94,57,17);rect(white,-35,18,70,4,3);rect('#f3dac9',-15,-34,30,19,7)}
 if(k===2){g.fillStyle=col;g.fill(new Path2D('M-26 -80L-72 -60L-104 41L-69 57L-52 3L-53 87H53L52 3L69 57L104 41L72 -60L26 -80Z'));rect(dark,-22,-87,44,23,8);rect(white,-2,-66,4,150);for(let x of [-44,12])rect(dark,x,19,32,6,3)}
 if(k===3){rect('#846331',-31,-92,62,73,26);rect('#b0b7b9',-25,-83,50,68,23);rect(col,-68,-42,136,125,8);rect('#c87520',-68,55,136,28,5);dot(white,0,9,21)}
 if(k===4){for(let x of [-77,75]){dot(dark,x,57,34);dot('#9faeb6',x,57,19)}rect(col,-103,-4,101,54,25);rect(dark,-90,-18,92,20,8);rect(col,-13,26,94,20,9);rect(col,43,-64,44,111,16);rect(dark,30,-67,62,9,5);dot(white,75,-38,12)}
 if(k===5){rect(col,-87,-46,174,116,12);rect('#4d2c65',-95,-59,190,25,7);rect(white,-24,-19,48,17,5);rect('#ffffff44',-72,11,144,5)}
 g.restore();rect(['#f4be5410','#1022370e','#ffffff0c','#4b558817'][seed%4],0,0,640,360)
 return c
}
function sampleSet(offset=1){
 const r=[]
 for(let k=0;k<6;k++)for(let i=0;i<4;i++){
   const cam=(k+i*3)%4,tm=9*3600+k*499+i*137+offset%60
   r.push({cam:'ABCD'[cam],time:new Date(tm*1000).toISOString().slice(11,19),img:scene(k,cam,offset+k*4+i),truth:k})
 }
 return r.sort((a,b)=>a.time.localeCompare(b.time)*-1)
}
