const grid=document.getElementById('floorGrid');
const roomButtons=[...document.querySelectorAll('.room')], materialButtons=[...document.querySelectorAll('.material')];
const emojis={'Living room':'🛋️','Bedroom':'🛏️','Kitchen':'🍳','Bathroom':'🛁','Study':'📚','Garden':'🌿'};
const colors={'Warm oak':'#bd8959','Soft stone':'#c8c5b9','Classic brick':'#ad6550','White marble':'#eeeae1','Ocean blue':'#6d9eb0','Garden green':'#8eaa79'};
let selectedRoom='Living room', selectedMaterial='Warm oak', selected=-1, rooms=Array(36).fill(null), tourIndex=0;
function render(){
 grid.innerHTML='';
 rooms.forEach((r,i)=>{const b=document.createElement('button');b.className='tile'+(r?' occupied':'')+(selected===i?' selected':'');if(r){b.style.background=colors[r.material];b.innerHTML=`<span class="emoji">${emojis[r.type]}</span><span>${r.type}</span>`}else b.textContent='+';b.title=r?`${r.type} — ${r.material}`:'Add '+selectedRoom;b.addEventListener('click',()=>{if(rooms[i]){selected=i;selectedRoom=rooms[i].type;selectedMaterial=rooms[i].material;syncButtons();}else{rooms[i]={type:selectedRoom,material:selectedMaterial};selected=i;}render();});grid.appendChild(b);});
 document.getElementById('roomCount').textContent=rooms.filter(Boolean).length;
 document.getElementById('materialCount').textContent=new Set(rooms.filter(Boolean).map(r=>r.material)).size;
 drawPreview();
}
function syncButtons(){roomButtons.forEach(b=>b.classList.toggle('active',b.dataset.room===selectedRoom));materialButtons.forEach(b=>b.classList.toggle('selected',b.dataset.material===selectedMaterial));}
roomButtons.forEach(b=>b.addEventListener('click',()=>{selectedRoom=b.dataset.room;syncButtons();document.getElementById('status').textContent=selectedRoom+' selected';}));
materialButtons.forEach(b=>b.addEventListener('click',()=>{selectedMaterial=b.dataset.material;if(selected>=0&&rooms[selected])rooms[selected].material=selectedMaterial;syncButtons();render();}));
document.getElementById('removeBtn').onclick=()=>{if(selected>=0){rooms[selected]=null;selected=-1;render();document.getElementById('status').textContent='Room removed';}else document.getElementById('status').textContent='Select a room first';};
document.getElementById('clearBtn').onclick=()=>{if(confirm('Clear your whole floor plan?')){rooms=Array(36).fill(null);selected=-1;render();}};
document.getElementById('saveBtn').onclick=()=>{localStorage.setItem('dreamBuildDesign',JSON.stringify({name:document.getElementById('projectName').value,rooms}));document.getElementById('status').textContent='Design saved on this device ✓';};
function drawPreview(){
 const c=document.getElementById('preview'),ctx=c.getContext('2d');ctx.clearRect(0,0,c.width,c.height);
 ctx.fillStyle='#fafbf7';ctx.fillRect(0,0,c.width,c.height);
 // soft isometric floor tiles
 const ox=260,oy=75,tw=48,th=24;
 for(let y=0;y<6;y++)for(let x=0;x<6;x++){let px=ox+(x-y)*tw/2,py=oy+(x+y)*th/2;ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(px+tw/2,py+th/2);ctx.lineTo(px,py+th);ctx.lineTo(px-tw/2,py+th/2);ctx.closePath();ctx.fillStyle='#f0f1e9';ctx.fill();ctx.strokeStyle='#dce2d7';ctx.stroke();}
 rooms.forEach((r,i)=>{if(!r)return;let x=i%6,y=Math.floor(i/6),px=ox+(x-y)*tw/2,py=oy+(x+y)*th/2;ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(px+tw/2,py+th/2);ctx.lineTo(px,py+th);ctx.lineTo(px-tw/2,py+th/2);ctx.closePath();ctx.fillStyle=colors[r.material];ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.stroke();ctx.fillStyle='#26352d';ctx.font='12px sans-serif';ctx.textAlign='center';ctx.fillText(emojis[r.type],px,py+th/2+4);});
 ctx.fillStyle='#8b9789';ctx.font='12px sans-serif';ctx.textAlign='center';ctx.fillText('YOUR BUILDING PREVIEW',260,350);
}
document.getElementById('tourBtn').onclick=()=>{let list=rooms.map((r,i)=>r?{...r,i}:null).filter(Boolean);let box=document.getElementById('tourBox');box.hidden=!list.length;if(!list.length){document.getElementById('status').textContent='Add a room to start your tour';return;}tourIndex=0;showTour(list);};
function showTour(list){let r=list[tourIndex];document.getElementById('tourTitle').textContent=`${emojis[r.type]} ${r.type} (${tourIndex+1} of ${list.length})`;document.getElementById('tourText').textContent=`Material: ${r.material}. This room is part of ${document.getElementById('projectName').value}.`;document.getElementById('tourBox').dataset.index=tourIndex;}
function moveTour(d){let list=rooms.map(r=>r).filter(Boolean);if(!list.length)return;tourIndex=(tourIndex+d+list.length)%list.length;showTour(list);}
document.getElementById('prevTour').onclick=()=>moveTour(-1);document.getElementById('nextTour').onclick=()=>moveTour(1);document.getElementById('closeTour').onclick=()=>document.getElementById('tourBox').hidden=true;
document.getElementById('downloadBtn').onclick=()=>{const c=document.createElement('canvas');c.width=900;c.height=650;const x=c.getContext('2d');x.fillStyle='#fafbf7';x.fillRect(0,0,900,650);x.fillStyle='#26352d';x.font='bold 30px sans-serif';x.fillText(document.getElementById('projectName').value,40,55);x.font='16px sans-serif';x.fillStyle='#788579';x.fillText('DreamBuild Studio · Floor plan',40,83);let ox=450,oy=130,tw=100,th=50;for(let y=0;y<6;y++)for(let a=0;a<6;a++){let px=ox+(a-y)*tw/2,py=oy+(a+y)*th/2,i=y*6+a,r=rooms[i];x.beginPath();x.moveTo(px,py);x.lineTo(px+tw/2,py+th/2);x.lineTo(px,py+th);x.lineTo(px-tw/2,py+th/2);x.closePath();x.fillStyle=r?colors[r.material]:'#f0f1e9';x.fill();x.strokeStyle='#dce2d7';x.stroke();if(r){x.fillStyle='#26352d';x.font='16px sans-serif';x.textAlign='center';x.fillText(emojis[r.type]+' '+r.type,px,py+th/2+5);}}let a=document.createElement('a');a.download='dreambuild-floor-plan.png';a.href=c.toDataURL('image/png');a.click();};
const saved=localStorage.getItem('dreamBuildDesign');if(saved){try{const data=JSON.parse(saved);rooms=data.rooms||rooms;document.getElementById('projectName').value=data.name||'My Dream Home';}catch(e){}}
render();