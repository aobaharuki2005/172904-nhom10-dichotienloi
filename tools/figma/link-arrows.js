/*
 * Sinh mũi tên liên kết và chú giải trên các trang hi-fi Figma (xem AGENTS.md, mục "Mũi tên trực quan hóa liên kết").
 *
 * Cách dùng: dán toàn bộ tệp này vào tham số `code` của công cụ MCP `use_figma`
 * (file key RlD7y6O8bkxfVWAnRNlSQ6; đã gọi create_session và đọc skill figma-use trước).
 * Sửa mảng CFG ở cuối tệp rồi chạy; một lần gọi xử lý được nhiều trang (đã chạy tốt với 4 trang).
 *
 * CFG = [[id trang, BRANCHES, BOX_SRC], ...]
 *  - BRANCHES: điểm rẽ khai báo tay, không phải liên kết prototype. Mỗi phần tử là
 *      {from:'<mã màn nguồn>', text:'<regex chữ>'|name:'<regex tên layer>'|linkTo:'<mã màn>', to:'<mã màn đích>', label?}
 *      hoặc mảng [id phần tử nguồn, id màn đích, nhãn?].
 *  - BOX_SRC: {id hộp "Chuyển tới": id phần tử nguồn} khi dò tự động sai hoặc hộp không có thao tác chạm.
 * Kết quả trả về: số mũi tên, hộp, danh sách `unresolved` (phải rỗng) và `skipped` (nút quay lại/đóng/hủy bỏ qua có chủ ý).
 *
 * Quy ước: xanh = đích thuộc luồng thành công, cam = luồng thay thế (MAIN_PAGES là trang có section Chính).
 * Script xóa nhóm "Liên kết · Mũi tên (tự sinh)" và "Chú giải · Mũi tên liên kết" cũ rồi vẽ lại; nhóm mới bị khóa.
 * Hạn chế: nhân bản màn thì chữ trong instance lồng nhau chỉ đọc được ở lần gọi sau; trang chỉ nên chuyển một lần mỗi lần gọi.
 */
const MAIN_PAGES=['UC01','UC08','UC09','UC14','UC15','UC16','UC18','UC19','UC20','UC22','UC23','UC24','UC25'];
const isSuccess=(uc,code)=> MAIN_PAGES.includes(uc) ? /^\d/.test(code) : /^[A-D]/.test(code);
const BACK=/^(Quay lại|Đóng|Hủy|Huỷ)$/;
async function run(PAGE_ID,BRANCHES,BOX_SRC){
const page=await figma.getNodeByIdAsync(PAGE_ID); if(page?.type!=='PAGE') return {pageNotFound:PAGE_ID};
await figma.setCurrentPageAsync(page);
const UC=page.name.match(/UC\d\d/)[0];
const GROUP_NAME='Liên kết · Mũi tên (tự sinh)', LEGEND='Chú giải · Mũi tên liên kết';
for(const n of page.children.filter(c=>c.name===GROUP_NAME||c.name===LEGEND)){ n.locked=false; n.remove(); }
await figma.loadFontAsync({family:'Inter',style:'Regular'}); await figma.loadFontAsync({family:'Inter',style:'Semi Bold'});
const BLUE={r:0.145,g:0.388,b:0.922}, ORANGE={r:0.918,g:0.345,b:0.047}, GRAY={r:0.35,g:0.35,b:0.35};
const sections=page.children.filter(c=>c.type==='SECTION');
const screens=new Map();
for(const s of sections) for(const c of s.children) if(c.type==='FRAME'&&c.width===375&&c.height===812&&c.name.startsWith(UC+' ·')){
  const code=c.name.split(' ')[2]; screens.set(c.id,{node:c,sec:s,col:Math.round((c.x-80)/535),x:s.x+c.x,y:s.y+c.y,w:375,h:812,code,succ:isSuccess(UC,code)}); }
const rawLabel=n=>{ if(n.name==='leading') return 'Quay lại'; if(n.name==='close') return 'Đóng';
  if(n.name.includes(' · ')) return n.name.split(' · ').slice(1).join(' · ');
  const t=n.type==='TEXT'?n:('children' in n?n.findOne(x=>x.type==='TEXT'&&x.visible):null); return t?t.characters:n.name; };
const NICE={'more':'⋮','Heart':'♡','QR Code':'Mã QR'};
const labelOf=n=>{ const l=rawLabel(n); if(NICE[l]) return NICE[l]; if(/^\d{1,2}$/.test(l.trim())){ if(n.name.startsWith('Slider')) return 'Thanh trượt (giá trị '+l.trim()+')'; if(!n.name.includes(' · ')) return n.name; } return l; };
const isBack=n=> n.name==='leading'||n.name==='close'||n.name==='Overlay'||BACK.test(labelOf(n).trim());
const links=[], skipped=[], unresolved=[];
for(const [,sc] of screens) for(const n of [sc.node,...sc.node.findAll(()=>true)]){
  if(!('reactions' in n)||!n.reactions?.length) continue;
  for(const r of n.reactions) for(const a of (r.actions||[r.action]).filter(Boolean)){
    if(a.type!=='NODE'||!a.destinationId||!screens.has(a.destinationId)) continue;
    if(isBack(n)){ skipped.push(`${sc.code} "${labelOf(n)}"`); continue; }
    const lab=n===sc.node?(r.trigger?.type==='AFTER_TIMEOUT'?'Sau '+String(r.trigger.timeout).replace('.',',')+' giây':'Màn'):labelOf(n);
    links.push({srcNode:n,src:sc,dst:screens.get(a.destinationId),box:n.absoluteBoundingBox,label:lab,kind:'link'}); } }
const byCode=c=>[...screens.values()].find(x=>x.code===c);
for(const B of (typeof BRANCHES!=='undefined'?BRANCHES:[])){ if(Array.isArray(B)) continue;
  const S=byCode(B.from), D=byCode(B.to); if(!S||!D){unresolved.push('branch '+JSON.stringify(B));continue;}
  const all=[S.node,...S.node.findAll(()=>true)]; let n=null;
  if(B.linkTo){ const T=byCode(B.linkTo); n=all.find(x=>'reactions' in x&&x.reactions?.some(r=>(r.actions||[r.action]).some(a=>a&&T&&a.destinationId===T.node.id))); }
  else if(B.name){ const re=new RegExp(B.name); n=all.find(x=>x.visible!==false&&re.test(x.name)); }
  else if(B.text){ const re=new RegExp(B.text); const t=all.find(x=>x.type==='TEXT'&&re.test(x.characters)); n=t&&t.parent&&t.parent.width<=375&&t.parent.height<=90?t.parent:t; }
  if(!n){unresolved.push('branch '+JSON.stringify(B));continue;}
  links.push({srcNode:n,src:S,dst:D,box:n.absoluteBoundingBox,label:B.label||labelOf(n),kind:'branch'}); }
for(const [sid,did,lab] of (typeof BRANCHES!=='undefined'?BRANCHES.filter(Array.isArray):[])){
  const n=await figma.getNodeByIdAsync(sid); if(!n){unresolved.push('branch src '+sid);continue;}
  let p=n; while(p&&!screens.has(p.id)) p=p.parent; if(!p||!screens.has(did)){unresolved.push('branch '+sid+'→'+did);continue;}
  links.push({srcNode:n,src:screens.get(p.id),dst:screens.get(did),box:n.absoluteBoundingBox,label:lab||labelOf(n),kind:'branch'}); }
const boxLinks=[];
for(const s of sections) for(const b of s.children){
  if(screens.has(b.id)||b.name.startsWith('Ghi chú')||b.name.startsWith('Nhãn')) continue;
  const txt=(b.type==='TEXT'?[b]:('findAll' in b?b.findAll(n=>n.type==='TEXT'):[])).map(n=>n.characters).join('\n');
  const m=txt.match(/→\s*(UC\d\d)\s*·\s*(\S+)/); if(!m) continue;
  const tUC=m[1], tCode=m[2];
  const bb=b.absoluteBoundingBox; const tapLine=(txt.match(/Chạm[^\n]*/)||[''])[0]; const tap=(tapLine.match(/"([^"]+)"/)||[])[1]; const pre=(txt.match(/^(\S+)\s*·\s*Chạm/m)||[])[1];
  if((tap&&BACK.test(tap.trim()))||/Chạm (nút )?(quay lại|đóng|hủy)/i.test(tapLine)){ skipped.push(`box "${tap}" → ${tUC} · ${tCode}`); continue; }
  let srcNode=null;
  if(typeof BOX_SRC!=='undefined'&&BOX_SRC[b.id]) srcNode=await figma.getNodeByIdAsync(BOX_SRC[b.id]);
  else {
    let cand=[...screens.values()].filter(x=>x.sec===s);
    if(pre) cand=cand.filter(x=>x.code===pre); else cand=cand.filter(x=>x.x+375<=bb.x+2).sort((p,q)=>(bb.x-p.x)-(bb.x-q.x)).slice(0,1);
    const scr=cand[0];
    if(scr&&tap){ const cy=bb.y+bb.height/2; const norm=t=>t.replace(/\s+/g,' ').trim();
      const ms=scr.node.findAll(n=>n.visible&&n.absoluteBoundingBox&&(norm(rawLabel(n))===norm(tap)||(n.type==='TEXT'&&norm(n.characters)===norm(tap))));
      ms.sort((p,q)=>Math.abs(p.absoluteBoundingBox.y+p.absoluteBoundingBox.height/2-cy)-Math.abs(q.absoluteBoundingBox.y+q.absoluteBoundingBox.height/2-cy));
      let n=ms[0]; if(n&&n.type==='TEXT'&&n.parent&&n.parent.type!=='FRAME'&&n.parent.type!=='SECTION') n=n.parent; srcNode=n||null; } }
  if(!srcNode){ unresolved.push(`box ${b.id} "${tap}" → ${tUC} · ${tCode} | ${txt.replace(/\n/g,' / ').slice(0,100)}`); continue; }
  let p=srcNode; while(p&&!screens.has(p.id)) p=p.parent;
  boxLinks.push({srcNode,src:p?screens.get(p.id):null,boxNode:b,bb,label:tap||(srcNode===p?.node?'Kết quả':labelOf(srcNode)),target:`${tUC} · ${tCode}`,succ:isSuccess(tUC,tCode)}); }
const chanLanes=new Map(); const CH=[142,134,126,118,110,102,94,30,20,10,0,-10,-20,-30,-40,-50,-60,-70,-80,-90];
function chanLane(sec,a,b){ if(a>b)[a,b]=[b,a]; if(!chanLanes.has(sec.id)) chanLanes.set(sec.id,CH.map(()=>[])); const L=chanLanes.get(sec.id);
  for(let i=0;i<L.length;i++) if(L[i].every(([x,y])=>b<x-8||a>y+8)){L[i].push([a,b]);return sec.y+CH[i];} throw new Error('out of lanes '+sec.name); }
const gapCount=new Map();
function gapX(sc,side){ const key=sc.sec.id+':'+(side<0?sc.col:sc.col+1); const k=gapCount.get(key)||0; gapCount.set(key,k+1);
  if(side<0) return sc.col===0? sc.x-30+k*8 : sc.x-130+k*12; return sc.x+375+30+k*12; }
const marginLanes=[];
function marginX(y1,y2){ if(y1>y2)[y1,y2]=[y2,y1]; for(let i=0;;i++){ if(!marginLanes[i]) marginLanes[i]=[]; if(marginLanes[i].every(([a,b])=>y2<a-10||y1>b+10)){marginLanes[i].push([y1,y2]);return -60-i*16;} } }
const bottomCount=new Map(), topIn=new Map(), leftIn=new Map(), plans=[];
for(const L of links){ const {src,dst}=L; const same=src.sec.id===dst.sec.id;
  if(same&&dst.col===src.col+1){ plans.push({L,kind:'straight'}); continue; }
  const cross=!same, entry=(cross&&dst.col===0)?'left':'top'; const m=entry==='left'?leftIn:topIn; m.set(dst.node.id,(m.get(dst.node.id)||0)+1);
  plans.push({L,kind:'route',cross,entry}); }
const topIdx=new Map(), leftIdx=new Map();
const topX=d=>{const n=topIn.get(d.node.id),i=topIdx.get(d.node.id)||0;topIdx.set(d.node.id,i+1);return d.x+187+(i-(n-1)/2)*22;};
const leftY=d=>{const i=leftIdx.get(d.node.id)||0;leftIdx.set(d.node.id,i+1);return d.y+200+i*36;};
const created=[], report=[], zones=new Set();
async function drawPath(pts,color,name){ const p=pts.filter((q,i)=>i===0||q.x!==pts[i-1].x||q.y!==pts[i-1].y);
  const minX=Math.min(...p.map(q=>q.x)),minY=Math.min(...p.map(q=>q.y)); const v=figma.createVector();
  await v.setVectorNetworkAsync({vertices:p.map((q,i)=>({x:q.x-minX,y:q.y-minY,strokeCap:i===p.length-1?'ARROW_LINES':'ROUND',cornerRadius:i>0&&i<p.length-1?8:0})),segments:p.slice(1).map((_,i)=>({start:i,end:i+1}))});
  v.x=minX; v.y=minY; v.name=name; v.strokes=[{type:'SOLID',color}]; v.strokeWeight=2.5; v.strokeJoin='ROUND'; v.fills=[]; created.push(v); }
function zone(node,box,code,label,color){ if(zones.has(node.id)||screens.has(node.id)) return; zones.add(node.id); const r=figma.createRectangle(); r.name=`Vùng chạm · ${code} "${label}"`;
  r.x=box.x-2; r.y=box.y-2; r.resize(box.width+4,box.height+4); r.cornerRadius=8; r.fills=[]; r.strokes=[{type:'SOLID',color}]; r.strokeWeight=1.5; created.push(r); }
for(const P of plans){ const {L}=P, {src,dst,box}=L, color=dst.succ?BLUE:ORANGE; const cx=box.x+box.width/2, cy=box.y+box.height/2;
  const name=`Mũi tên · ${src.code} "${L.label}" → ${dst.code}`+(L.kind==='branch'?' (rẽ)':''); let pts;
  if(P.kind==='straight') pts=[{x:box.x+box.width+2,y:cy},{x:dst.x,y:cy}];
  else { const localCy=cy-src.y, right=cx>src.x+187;
    if(P.cross){ let ex, ey;
      if(localCy>406){ const side=right?1:-1, gx=gapX(src,side), k=bottomCount.get(src.sec.id)||0; bottomCount.set(src.sec.id,k+1);
        ey=src.sec.y+150+812+8+k*6; ex=[{x:side>0?box.x+box.width+2:box.x-2,y:cy},{x:gx,y:cy},{x:gx,y:ey}]; }
      else if(src.col===0&&!right){ ey=cy; ex=[{x:box.x-2,y:cy}]; }
      else { const side=right?1:-1, gx=gapX(src,side); ey=chanLane(src.sec,-200,gx); ex=[{x:side>0?box.x+box.width+2:box.x-2,y:cy},{x:gx,y:cy},{x:gx,y:ey}]; }
      let ny, tail; if(P.entry==='left'){ ny=leftY(dst); tail=[{x:dst.x,y:ny}]; } else { const tx=topX(dst); ny=chanLane(dst.sec,-200,tx); tail=[{x:tx,y:ny},{x:tx,y:dst.y}]; }
      const mx=marginX(ey,ny); pts=[...ex,{x:mx,y:ey},{x:mx,y:ny},...tail];
    } else { const side=right?1:-1, gx=gapX(src,side), tx=topX(dst), ly=chanLane(src.sec,gx,tx);
      pts=[{x:side>0?box.x+box.width+2:box.x-2,y:cy},{x:gx,y:cy},{x:gx,y:ly},{x:tx,y:ly},{x:tx,y:dst.y}]; } }
  await drawPath(pts,color,name); zone(L.srcNode,box,src.code,L.label,color); report.push(name+(dst.succ?' [thành công]':' [thay thế]')); }
for(const B of boxLinks){ const box=B.srcNode.absoluteBoundingBox, color=B.succ?BLUE:ORANGE; const cy=box.y+box.height/2, bb=B.bb;
  const ty=Math.min(Math.max(cy,bb.y+10),bb.y+bb.height-10); const sx=box.x+box.width+2;
  const elbow=(B.src?B.src.x+375:sx)+Math.min(6,Math.max(2,(bb.x-(B.src?B.src.x+375:sx))/2));
  const pts=Math.abs(ty-cy)<1?[{x:sx,y:cy},{x:bb.x,y:cy}]:[{x:sx,y:cy},{x:elbow,y:cy},{x:elbow,y:ty},{x:bb.x,y:ty}];
  const name=`Mũi tên · ${B.src?B.src.code:'?'} "${B.label}" → ${B.target} (hộp)`;
  await drawPath(pts,color,name); zone(B.srcNode,box,B.src?B.src.code:'?',B.label,color); report.push(name+(B.succ?' [thành công]':' [thay thế]')); }
if(!created.length) return {UC, drawn:0, skipped, unresolved};
const grp=figma.group(created,page); grp.name=GROUP_NAME; grp.locked=true;
const leg=figma.createAutoLayout('VERTICAL',{name:LEGEND,itemSpacing:12}); leg.paddingTop=leg.paddingBottom=leg.paddingLeft=leg.paddingRight=24; leg.cornerRadius=12;
leg.fills=[{type:'SOLID',color:{r:1,g:1,b:1}}]; leg.strokes=[{type:'SOLID',color:{r:0.8,g:0.8,b:0.8}}];
const t0=figma.createText(); t0.fontName={family:'Inter',style:'Semi Bold'}; t0.fontSize=20; t0.characters=LEGEND; leg.appendChild(t0);
async function row(color,text,rect){ const rw=figma.createAutoLayout('HORIZONTAL',{name:'Dòng · '+text,itemSpacing:12}); rw.counterAxisAlignItems='CENTER'; rw.fills=[]; let sw;
  if(rect){ sw=figma.createRectangle(); sw.resize(40,20); sw.cornerRadius=6; sw.fills=[]; sw.strokes=[{type:'SOLID',color}]; sw.strokeWeight=1.5; }
  else { sw=figma.createVector(); await sw.setVectorNetworkAsync({vertices:[{x:0,y:0,strokeCap:'ROUND'},{x:48,y:0,strokeCap:'ARROW_LINES'}],segments:[{start:0,end:1}]}); sw.strokes=[{type:'SOLID',color}]; sw.strokeWeight=2.5; }
  sw.name='Mẫu'; rw.appendChild(sw); const t=figma.createText(); t.fontName={family:'Inter',style:'Regular'}; t.fontSize=14; t.characters=text; rw.appendChild(t); leg.appendChild(rw); }
const hasMain=MAIN_PAGES.includes(UC);
await row(BLUE, hasMain?'Màn đích thuộc luồng Chính (luồng thành công)':'Màn đích thuộc biến thể A/B/C (luồng thành công)');
await row(ORANGE, hasMain?'Màn đích thuộc biến thể A/B/C hoặc Ngoại lệ (luồng thay thế)':'Màn đích thuộc Ngoại lệ (luồng thay thế)');
await row(GRAY,'Vùng chạm: phần tử mang liên kết hoặc điểm rẽ',true);
const note=figma.createText(); note.fontName={family:'Inter',style:'Regular'}; note.fontSize=12; note.fills=[{type:'SOLID',color:GRAY}];
note.characters='Sinh tự động từ liên kết prototype đi tới, dòng "Rẽ từ" trong ghi chú màn ngoại lệ (tên layer có "(rẽ)") và hộp "Chuyển tới" (tên layer có "(hộp)", màu theo màn đích ở trang kia).\nNút quay lại, đóng, hủy không vẽ mũi tên. Liên kết sang section khác đi vòng lề trái trang. Nhóm mũi tên bị khóa; dời màn hoặc section thì cần sinh lại.';
leg.appendChild(note); const info=page.children.find(c=>c.name==='Thông tin UC'); leg.x=info?info.x+info.width+80:1680; leg.y=0;
if(typeof SHOTS!=='undefined') for(const id of (SHOTS==='ALL'?sections.map(x=>x.id):SHOTS)){ const s=await figma.getNodeByIdAsync(id); await s.screenshot({contentsOnly:false,scale:0.4}); }
return {UC, groupId:grp.id, legendId:leg.id, links:plans.length, boxes:boxLinks.length, skipped, unresolved, report};
}

const CFG=[
 // ['<id trang>', [/* BRANCHES */], {/* BOX_SRC */}],
 ['2223:1836',[{from:'A2',text:'^Xác nhận$',to:'E04'}],{}],                       // UC11
 ['227:103',[{from:'B2',text:'^Thêm$',to:'E04'}],{}],                             // UC10
 ['2281:4386',[],{}],                                                              // UC13
 ['239:1844',[{from:'A2',text:'^Mời thành viên$',to:'E01'},{from:'A2',text:'^Mời thành viên$',to:'E03'},{from:'B3',text:'^Tiếp tục$',to:'E08'},{from:'B3',text:'^Tiếp tục$',to:'E09'}],{}] // UC06
];
const res=[];
for(const [pid,br,bs] of CFG){ try{ res.push(await run(pid,br,bs)); }catch(e){ res.push({pid,error:String(e)}); } }
return res.map(r=>({UC:r.UC,error:r.error,links:r.links,boxes:r.boxes,unresolved:r.unresolved,skipped:r.skipped?.length,n:r.report?.length}));
