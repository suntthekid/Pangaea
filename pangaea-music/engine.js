// เครื่องยนต์เพลง: แยกพยางค์ไทย → แต่งทำนอง → เรียบเรียง → สังเคราะห์เสียง → ส่งออก MIDI/WAV
const ENGINE=(()=>{
const D=typeof DATA!=="undefined"?DATA:require("./data.js");

// ---------- สุ่มแบบกำหนดเมล็ด ----------
const hash=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.codePointAt(0),16777619);return h>>>0};
const rng=seed=>{let a=hash(seed);return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};

// ---------- พยางค์ไทย ----------
const HI="ขฃฉฐถผฝศษสห", MID="กจฎฏดตบปอ", STOP="กขคฆจฉชซฌดตถทธฎฏฐฑฒศษสบปผฝพฟภ";
const K="((?:[กขคตปพผทสจซศ]ร|[กขคปผพ]ล|[กขค]ว|ห[งญนมยรลว]|อย|[ก-ฮ]))", T="([่้๊๋]?)", V="(?![ะัาำิีึืฺุู็่้๊๋])", Fq=`([ก-ฮ]${V})?`, Fr=`([ก-ฮ]${V})`, Fx=`((?:ติ|ตุ)$|[ก-ฮ]${V})?`;
// [รูปแบบ, สระ, สั้นไหม, ต้นทุน]
const PAT=[
 [`เ${K}ี${T}ย${Fq}`,"ia",0,.4],[`เ${K}ื${T}อ${Fq}`,"Ma",0,.4],[`เ${K}${T}า()ะ`,"O",1,.3],[`เ${K}${T}า()`,"au",0,.4],[`เ${K}${T}อ()ะ`,"@",1,.3],
 [`เ${K}็()${Fr}`,"e",1,.4],[`เ${K}ิ${T}${Fr}`,"@",0,.4],[`เ${K}${T}อ${Fq}`,"@",0,.6],[`เ${K}${T}(ย)`,"@i",0,.4],[`เ${K}${T}()ะ`,"e",1,.4],[`เ${K}${T}${Fx}`,"e",0,.5],
 [`แ${K}็?${T}${Fq}`,"E",0,.5],[`แ${K}${T}()ะ`,"E",1,.4],[`โ${K}${T}${Fq}`,"o",0,.5],[`โ${K}${T}()ะ`,"o",1,.4],[`[ไใ]${K}${T}()(?:ย${V})?`,"ai",0,.4],
 [`${K}ั${T}ว()ะ?`,"ua",0,.4],[`${K}ั${T}(ย)`,"ai",0,.4],[`${K}ั${T}${Fx}`,"a",1,.5],[`${K}${T}า(ย)${V}`,"ai",0,.4],[`${K}${T}า(ว)${V}`,"au",0,.4],[`${K}${T}า${Fx}`,"a",0,.5],[`${K}${T}ำ()`,"am",0,.4],
 [`${K}ิ${T}${Fq}`,"i",1,.5],[`${K}ี${T}${Fq}`,"i",0,.5],[`${K}ึ${T}${Fq}`,"M",1,.5],[`${K}ื${T}อ()`,"M",0,.4],[`${K}ื${T}${Fr}`,"M",0,.4],[`${K}ุ${T}${Fq}`,"u",1,.5],[`${K}ู${T}${Fq}`,"u",0,.5],
 [`${K}${T}()ะ`,"a",1,.4],[`${K}็?${T}อ(ย)${V}`,"Oi",0,.5],[`${K}็?${T}อ${Fq}`,"O",0,.7],[`${K}${T}ว${Fr}`,"ua",0,.8],[`${K}()รร${Fq}`,"a",1,.3],[`(ก)()()็`,"O",1,.2],[`(ฤ)()()`,"M",1,.6],
 [`${K}${T}${Fr}`,"o",1,1]
].map(([r,v,s,c])=>[new RegExp("^"+r),v,s,c]);
const EXC={"เสมอ":"เส|มอ","แสดง":"แส|ดง","เฉลย":"เฉ|ลย","แสลง":"แส|ลง","เสน่ห์":"เส|น่ห์","เฉพาะ":"เฉ|พาะ","ปรารถนา":"ปราด|ถะ|หนา","มิติ":"มิ|ติ","พยายาม":"พะ|ยา|ยาม","ตลอด":"ต|ลอด","อร่อย":"อ|ร่อย","ขบวน":"ข|บวน","สมอ":"ส|มอ","สวรรค์":"ส|วรร","ความ":"ความ","เวลา":"เว|ลา","เสนอ":"เส|นอ","เจริญ":"เจ|ริญ","เถลิง":"เถ|ลิง","เพลง":"เพลง","ผลิ":"ผลิ","มหาสมุทร":"ม|หา|ส|มุด","หัวใจ":"หัว|ใจ"};
function tone(k,t,dead,short){
  const c=k[0],cl=HI.includes(c)?"H":MID.includes(c)||k==="อย"?"M":"L";
  if(t==="่")return cl==="L"?2:1; if(t==="้")return cl==="L"?3:2; if(t==="๊")return 3; if(t==="๋")return 4;
  if(!dead)return cl==="H"?4:0; return cl==="L"?(short?3:2):1; // 0 สามัญ 1 เอก 2 โท 3 ตรี 4 จัตวา
}
const onsetOf=c=>"สซศษฉชฟฝ".includes(c)?"s":"ผพภถทธฐฑฒขคฆหฮ".includes(c)?"h":"มนงณญ".includes(c)?"n":"กจดตบปฎฏ".includes(c)?"p":"";
const codaOf=c=>!c?"":STOP.includes(c[0])?"p":"มนงณญรลฬ".includes(c[0])?"n":"";
function mk(txt,k,t,f,v,short){const coda=v==="am"?"n":codaOf(f),dead=coda==="p"||(short&&!f&&v!=="ai");return{t:txt,v:v==="am"?"a":v,on:onsetOf(k.length>1&&k[0]==="ห"?k[1]:k[0]),coda,tone:tone(k,t,dead,short),_:[k,t,dead,short]}}
function thaiWord(w){
  const raw=w; w=w.replace(/(?:[ทต]ร|[ก-ฮ])[ิุ]?์/g,"").replace(/ํา/g,"ำ");
  if(EXC[raw])return lead(EXC[raw].split("|").flatMap(p=>{const r=EXC[p]?null:seg(p);return r&&r.length===1?r:[(r&&r[0])||mk(p,p[0],"","","a",1)]}));
  return seg(w);
}
function seg(w){
  const n=w.length,best=Array(n+1).fill(null);best[0]=[0,null];
  for(let i=0;i<n;i++){if(!best[i])continue;const s=w.slice(i);
    const put=(len,c,syl)=>{const j=i+len,x=best[i][0]+c;if(!best[j]||x<best[j][0])best[j]=[x,i,syl]};
    for(const[re,v,sh,c]of PAT){const m=s.match(re);if(!m)continue;
      put(m[0].length,c+(m[1]==="อ"&&v==="o"?2.6:0)+(m[3]&&/^[กขคตปพผ][รล]/.test(s.slice(m[0].length-1))?.5:0),mk(m[0],m[1],m[2]||"",m[3]||"",v,sh));
      // ถอยตัวสะกดหนึ่งตัว เผื่อเป็นพยัญชนะต้นของพยางค์ถัดไป
      if(m[3]&&m[0].endsWith(m[3])&&v!=="o"&&!["ai","au","Oi","@i"].includes(v)){const a=m[0].slice(0,-m[3].length);if(PAT.some(([r2])=>{const q=a.match(r2);return q&&q[0]===a}))put(a.length,c+.15,mk(a,m[1],m[2]||"","",v,sh))}
    }
    if(/[ก-ฮ]/.test(s[0]))put(1,i?4:3,mk(s[0],s[0],"","","a",1)); else put(1,9,null);
  }
  const out=[];for(let j=n;j>0;){const b=best[j];if(b[2])out.unshift(b[2]);j=b[1]}return lead(out);
}
// อักษรนำ: สนุก ตลาด สว่าง อ่านพยางค์หลังตามเสียงตัวนำ
function lead(a){for(let i=0;i+1<a.length;i++){const x=a[i],y=a[i+1];if(x.t.length===1&&(HI+MID).includes(x.t)&&y._&&y._[0].length===1&&"งญนมยรลว".includes(y._[0]))y.tone=tone(HI.includes(x.t)?"ห":"ก",...y._.slice(1))}return a}
const LAT={a:"a",e:"e",i:"i",o:"o",u:"u",y:"i"};
function latin(w){
  const cp=w.match(/^(some|every|fire|home|love|time|life|there|where)([a-z]{3,})$/i);if(cp)return[...latin(cp[1]),...latin(cp[2])];
  if(/^every$/i.test(w))return latin("ev").concat(latin("ry"));
  const parts=w.match(/[^aeiouyà-ü]*[aeiouyà-ü]+(?:[^aeiouyà-ü]+$|[^aeiouyà-ü](?=[^aeiouyà-ü]))?/gi)||[w];
  if(parts.length>1&&(/^[^aeiouyà-ü]+e$/i.test(parts.at(-1))&&!/[^aeiouy]le$/i.test(w)||/[^aeiouytd]ed$/i.test(w)||/[^aeiouysxzcg]es$/i.test(w)&&!/[sc]hes$/i.test(w))){const x=parts.pop();parts[parts.length-1]+=x}
  return parts.map(p=>{const v=(p.normalize("NFD").match(/[aeiouy]/i)||["a"])[0].toLowerCase();return{t:p,v:LAT[v],on:/^[sfzc]/i.test(p)?"s":/^[hptk]/i.test(p)?"h":/^[mn]/i.test(p)?"n":/^[bdg]/i.test(p)?"p":"",coda:/[mn]g?$/i.test(p)?"n":/[ptkbdg]$/i.test(p)?"p":"",tone:-1}});
}
const segTh=typeof Intl!=="undefined"&&Intl.Segmenter?new Intl.Segmenter("th",{granularity:"word"}):null;
function syllables(line){
  const out=[];line=line.replace(/([ก-๎])(?=กระ)/g,"$1 ").replace(/([A-Za-z])['’]([A-Za-z])/g,"$1$2");
  for(const chunk of line.split(/[\s|\-–—,.!?"'“”‘’()…ฯ]+/)){if(!chunk)continue;let prev=[];
    for(const run of chunk.match(/[\u0E01-\u0E45\u0E47-\u0E4E]+|ๆ|[A-Za-zÀ-ÿ]+|[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]|\d|[^\s]/gu)||[]){
      if(run==="ๆ"){out.push(...prev.map(s=>({...s})));continue}
      if(/[\u0E00-\u0E7F]/.test(run)){const ws=segTh?[...segTh.segment(run)].map(x=>x.segment):[run];for(const w of ws){prev=thaiWord(w);out.push(...prev)}}
      else if(/[A-Za-zÀ-ÿ]/.test(run)){prev=latin(run);out.push(...prev)}
      else if(/[\p{L}\p{N}]/u.test(run)){prev=[{t:run,v:"aiueo"[run.codePointAt(0)%5],on:"",coda:"",tone:-1}];out.push(...prev)}
    }}
  return out;
}

// ---------- โครงเพลงจากเนื้อ ----------
const TYPES=[["C",/ฮุ|ฮุค|สร้อย|chorus|hook|refrain/i],["B",/สะพาน|bridge|แยก/i],["I",/ดนตรี|โซโล|solo|intro|อินโทร|outro|เอาท์โทร|instrumental|รับ/i]];
function parse(text){
  const secs=[];let cur=null;
  for(const raw of text.split("\n")){const l=raw.trim();if(!l){if(cur&&cur.lines.length&&!cur.head)cur=null;continue}
    const m=l.match(/^\[(.+)\]$/);
    if(m){cur={name:m[1],type:(TYPES.find(t=>t[1].test(m[1]))||["V"])[0],lines:[],head:1};secs.push(cur);continue}
    if(!cur){cur={name:"ท่อน "+(secs.length+1),type:"V",lines:[]};secs.push(cur)}
    cur.lines.push(l)}
  return secs;
}

// ---------- ระดับเสียง ----------
const mod=(a,n)=>(a%n+n)%n;
const degPitch=(sc,d)=>sc[mod(d,sc.length)]+12*Math.floor(d/sc.length);
const tonic=S=>{const k=57+mod(S.key-9,12);return k>65?k-12:k}; // 54–65
function chordPc(S,c){const sc=D.scales[S.scale],h=sc.h||sc.s,n=h.length;
  const ds=sc.open?(n===5?[c,c+3]:[c,c+4]):[c,c+2,c+4];return ds.map(d=>degPitch(h,d))}
function chordName(S,c){const sc=D.scales[S.scale],p=chordPc(S,c);const root=D.keys[mod(Math.round(p[0])+S.key,12)];
  if(sc.open)return root+"5";const a=p[1]-p[0],b=p[2]-p[0];return root+(a===3?(b===6?"dim":"m"):(b===8?"aug":""))}
const near=(p,pcs)=>pcs.some(q=>{const x=mod(p-q,12);return Math.min(x,12-x)<.6});

// ---------- แต่งทำนองหนึ่งวรรค (สองห้อง) ----------
function strength(s,G){const b=G.bar,sp=G.spb;if(s%b===0)return 4;if(s%sp===0)return(b/sp)%2===0&&s%(b/2)===0?3.2:2.6;return sp===4?(s%2===0?1.5:.3):.9}
function compose(S,G,type,li,nl,syls,chords,seed){
  const sc=D.scales[S.scale].s,n=sc.length,N=G.bar*2,R=rng(`${seed}|${type}|r${li%2}|${syls.length}`),P=rng(`${seed}|${type}|p${li%2}`),J=rng(`${seed}|${type}|${li}`);
  let units=syls.map(s=>[s]);const last=Math.floor(N*.86),room=last;
  while(units.length>room){units[units.length-2]=units[units.length-2].concat(units.pop())}
  const cnt=units.length,cand=[];for(let s=0;s<last;s++)cand.push([s,strength(s,G)+R()*1.5+(s>N*.72?-.8:0)]);
  const on=cand.sort((a,b)=>b[1]-a[1]).slice(0,cnt).map(x=>x[0]).sort((a,b)=>a-b);
  const centre=(type==="C"?.62:type==="B"?.5:.28)*n+(type==="I"?1:0),amp=1+P()*1.6,ph=P()*6.28;
  let prev=Math.round(centre),pt=-1;const lo=-2,hi=n+2,notes=[];
  on.forEach((s,i)=>{
    const u=units[i],t=u[0].tone,ch=chords[Math.floor(s/G.bar)],end=i===cnt-1,x=i/Math.max(1,cnt-1);
    const target=centre+Math.sin(ph+x*Math.PI*1.6)*amp-(end&&li%2?1:0);let best=1e9,bd=prev;
    for(let d=lo;d<=hi;d++){const pit=degPitch(sc,d);let c=Math.abs(d-target)*.55+J()*.7;const j=d-prev;
      c+=Math.abs(j)>4?4:Math.abs(j)>2?1.1:0; if(j===0)c+=.35;
      if(!near(pit,ch))c+=strength(s,G)>=2.6||end?2.2:.35;
      if(t>=0&&pt>=0&&i){const H=[2,.6,2.7,3.6,1.1],w=H[t]-H[pt];if(w>.8&&j<=0)c+=1.7;if(w<-.8&&j>=0)c+=1.7;if(Math.abs(w)<=.8&&Math.abs(j)>2)c+=.6}
      if(end&&li===nl-1&&mod(d,n)!==0)c+=3; if(c<best){best=c;bd=d}}
    const nx=end?Math.min(N-Math.max(1,G.spb/2|0),s+G.spb*2):on[i+1];
    let len=nx-s;if(!end&&len>G.spb*1.5)len-=1;
    notes.push({s,l:Math.max(1,len),d:bd,w:u.map(z=>z.t).join("")});prev=bd;pt=t});
  return notes;
}

// ---------- เรียบเรียงทั้งเพลง ----------
function build(S){
  const G0=D.grooves[S.groove],G={...G0,...(S.beat||{})},sc=D.scales[S.scale],secs=[],base=tonic(S);
  const src=parse(S.lyrics);if(!src.length)src.push({name:"ดนตรี",type:"I",lines:[]});
  const add=(name,type,lines,o={})=>secs.push({name,type,lines,...o});
  add("อินโทร","I",[],{bars:2,auto:1});src.forEach(s=>add(s.name,s.type,s.lines));add("จบ","I",[],{bars:1,auto:1,fin:1});
  let bar=0,firstV=true;
  secs.forEach((q,qi)=>{
    q.i=qi;q.start=bar;const nl=q.lines.length;if(!q.bars)q.bars=nl?nl*2:4;
    const pr=S.prog[q.type==="C"?"C":q.type==="B"?"B":"V"]||S.prog.V;q.chords=Array.from({length:q.bars},(_,b)=>q.fin?0:pr[b%pr.length]);
    const vir=nl?q.lines:q.fin?[]:Array(q.bars/2).fill("");
    q.rolls=vir.map((text,li)=>{let syls=text?syllables(text):[];const inst=!text;
      if(inst){const R=rng(S.seed+"i"+li+qi),c=7+Math.floor(R()*5);syls=Array.from({length:c},()=>({t:"",tone:-1,v:"a",on:"",coda:""}))}
      const key=`${q.type}|${li}|${inst?q.auto?"intro":"solo":text}`,ed=S.edits[key];
      const pc=[0,1].map(b=>chordPc(S,q.chords[li*2+b]));
      return{key,text,syls,inst,bar:q.start+li*2,notes:ed||compose(S,G,q.type,li,vir.length,syls,pc,S.seed+"|"+((S.seeds||{})[q.type]||0))}});
    q.soft=q.type==="V"&&firstV;if(q.type==="V")firstV=false;bar+=q.bars});
  const ev=[],put=(tr,s,l,m,v,o)=>ev.push({tr,s,l,m,v,...o});
  const fit=(m,I)=>{while(m<I[6])m+=12;while(m>I[7])m-=12;return m};
  const solo=S.tracks.some(t=>t.solo);
  S.tracks.forEach((t,ti)=>{const I=D.inst[t.inst],model=I[4],role=t.role,sus=model==="sus"||model==="voice",R=rng(S.seed+t.inst+ti);
    const leads=S.tracks.filter(x=>x.role==="lead"),li0=leads.indexOf(t);
    for(const q of secs){const b0=q.start*G.bar,dyn=q.type==="C"?1:q.soft?.78:.88;
      if(role==="vocal"||role==="double"||role==="lead")for(const[ri,r]of q.rolls.entries()){const off=r.bar*G.bar;
        const shift=role==="vocal"&&model==="voice"?I[5].sh:0;
        const mel=()=>r.notes.map(x=>({...x,m:fit(base+shift+degPitch(sc.s,x.d)+(role==="vocal"?0:t.oct||0)*12,I)}));
        if(role==="vocal"){if(r.inst)continue;let k=0;mel().forEach((x,i)=>{const y=r.syls[Math.min(i,r.syls.length-1)];put(ti,off+x.s,x.l,x.m,dyn,{y,w:x.w})})}
        else if(r.inst){if(role==="lead"&&leads.length>1&&(ri%leads.length)!==li0)continue;if(role==="double"&&leads.length&&q.auto)continue;
          mel().forEach(x=>orn(x,off,.95))}
        else if(role==="double"){if(q.soft)continue;mel().forEach(x=>orn(x,off,.62*dyn))}
        else{ // ลูกรับท้ายวรรค
          if(leads.length>1&&ri%leads.length!==li0)continue;const z=r.notes.at(-1),from=Math.max(Math.ceil((z?z.s+G.spb:0)/2)*2,G.bar*2-G.spb*(ri%2?2:1));
          if(!z)continue;const nx=q.rolls[ri+1]?.notes[0]?.d??z.d,st=G.spb===3?1:2,cnt=Math.floor((G.bar*2-from)/st);
          for(let i=0;i<cnt;i++){const d=Math.round(z.d+2+(nx-z.d-2)*(i/cnt)+(i%2?1:0));put(ti,off+from+i*st,st,fit(base+degPitch(sc.s,d)+(t.oct||0)*12,I),.6*dyn)}}
      }
      for(let b=0;b<q.bars;b++){const s0=b0+b*G.bar,c=q.chords[b],pc=chordPc(S,c),lastBar=b===q.bars-1&&!q.fin&&q.bars>2;
        if(q.fin){if(role==="chord"||role==="drone")pc.forEach((x,i)=>put(ti,s0+(sus?0:i*.3),G.bar,fit(base+x,I),.7));if(role==="bass")put(ti,s0,G.bar,fit(base-24+pc[0],I),.8);
          if(role==="drum")put(ti,s0,1,0,1,{k:"L"});if(role==="perc")put(ti,s0,1,0,.8,{k:"M",o:1});if(role==="lead"&&li0===0)put(ti,s0,G.bar,fit(base+12,I),.7);if(role==="double")put(ti,s0,2,fit(base,I),.6);continue}
        if(role==="chord"){const lo=Math.max(I[6],base-7),v=pc.map(x=>{let m=base+x;while(m>=lo+12)m-=12;while(m<lo)m+=12;return fit(m,I)}).sort((x,y)=>x-y);
          if(sus){const cut=G.spb===3||q.type!=="C"?1:2;for(let z=0;z<cut;z++)v.forEach(m=>put(ti,s0+z*G.bar/cut,G.bar/cut,m,.5*dyn))}
          else[...G.comp].forEach((ch,i)=>{if(ch==="."||q.auto&&i%2)return;const l=nextHit(G.comp,i);if(ch==="x")v.forEach((m,j)=>put(ti,s0+i+j*.09,l,m,(.52+strength(i,G)*.03)*dyn));else{const k=+ch-1;put(ti,s0+i,Math.max(l,G.spb),v[k%v.length]+(k>=v.length?12:0),.68*dyn)}})}
        if(role==="bass"&&!(q.auto&&b===0))[...G.bass].forEach((ch,i)=>{if(ch===".")return;const m=ch==="5"?pc.at(-1):pc[0]+(ch==="8"?12:0);let x=base-24+m;put(ti,s0+i,nextHit(G.bass,i),fit(x,I),(i?.8:.95)*dyn,{cut:1})});
        if(role==="drone"){const m=fit(base-12,I);if(sus)put(ti,s0,G.bar,m,.6);else[0,.5].forEach((z,i)=>put(ti,s0+z*G.bar,G.bar/2,fit(m+(i?7:0),I),.6))}
        if(role==="drum"||role==="perc"){const rows=role==="perc"?["M"]:model==="kit"?["L","H","S","M"]:model==="drum"?["L","H","S"]:["M"];
          for(const k of rows)[...G[k]].forEach((ch,i)=>{if(ch==="."||(q.auto&&role==="drum"&&b===0))return;if(q.soft&&k==="H"&&R()<.4)return;put(ti,s0+i,1,0,(ch==="X"?1:ch==="o"?.8:.68)*(k==="M"?.75:1)*dyn*(.92+R()*.12),{k,o:ch==="o"})});
          if(lastBar&&role==="drum")for(let i=G.bar-G.spb;i<G.bar;i++)put(ti,s0+i,1,0,.5+.12*(i-G.bar+G.spb),{k:i%2?"H":"S"})}
      }}
    function orn(x,off,v){ // เครื่องเคาะรัวเสียงยาว เครื่องอื่นสอดโน้ตข้างเคียง
      if(model==="bar"&&["wood","tube"].includes(I[5].r)&&x.l>=3){for(let i=0;i<x.l;i+=.5)put(ti,off+x.s+i,.5,x.m,v*(i?.62:1))}
      else if(!sus&&x.l>=4){const h=Math.floor(x.l/2);put(ti,off+x.s,h,x.m,v);put(ti,off+x.s+h,1,fit(base+degPitch(sc.s,x.d+1)+(t.oct||0)*12,I),v*.7);put(ti,off+x.s+h+1,x.l-h-1,x.m,v*.8)}
      else put(ti,off+x.s,x.l,x.m,v)}
  });
  const sd=60/S.bpm/G.spb;ev.forEach(e=>{const w=Math.floor(e.s);e.t=(e.s+(G.swing&&w%2===1&&e.s===w?G.swing:0))*sd;e.dur=e.l*sd});
  ev.sort((a,b)=>a.t-b.t);
  return{G,secs,ev,bars:bar,sd,steps:bar*G.bar,len:bar*G.bar*sd};
}
const nextHit=(p,i)=>{let j=i+1;while(j<p.length&&p[j]===".")j++;return j-i};

// ---------- สังเคราะห์เสียง (คืน Float32Array ของหนึ่งโน้ต) ----------
const SR=44100,TB=2048;
const VOW={a:[850,1350,2700],i:[310,2500,3100],u:[350,800,2500],e:[450,2200,2800],o:[470,850,2600],E:[680,1950,2700],O:[620,1000,2600],"@":[520,1400,2600],M:[350,1450,2500],n:[250,1200,2300]};
const DIP={ai:["a","i"],au:["a","u"],ia:["i","a"],ua:["u","a"],Ma:["M","a"],Oi:["O","i"],"@i":["@","i"]};
const tabs=new Map();
function table(f0,p){const key=JSON.stringify([Math.round(f0/8),p]);if(tabs.has(key))return tabs.get(key);
  const t=new Float32Array(TB+1),H=Math.min(48,Math.floor(15000/f0));
  for(let h=1;h<=H;h++){let a=h**-p.t;if(p.odd&&h%2===0)a*=1-p.odd*.93;if(p.oct&&h%2===0)a*=1.5;
    if(p.f){let g=.1;for(const[fc,ga,bw]of p.f)g+=ga/(1+((h*f0-fc)/bw)**2);a*=g}
    const ph=h*h*.7;for(let i=0;i<TB;i++)t[i]+=a*Math.sin(6.283185*h*i/TB+ph)}
  let e=0;for(let i=0;i<TB;i++)e+=t[i]*t[i];e=Math.sqrt(e/TB)||1;for(let i=0;i<TB;i++)t[i]/=e;t[TB]=t[0];tabs.set(key,t);return t}
function tableAt(t,ph){const x=ph*TB,i=x|0;return t[i]+(t[i+1]-t[i])*(x-i)}
function sustain(f,dur,p,y,R){
  const a=p.a,r=p.r,n=Math.ceil((dur+r)*SR),o=new Float32Array(n);let T1,T2,T3=null,x1=1,x2=1;
  if(y){const v=DIP[y.v]||[y.v,y.v],fm=q=>({t:1.05,f:VOW[q].map((z,i)=>[z*p.s,[1,.7,.35][i],[90,130,220][i]])});T1=table(f,fm(v[0]));T2=table(f,fm(v[1]));x1=.45;x2=.75;if(y.coda==="n")T3=table(f,fm("n"))}
  else{T1=table(f,p.br?{...p,t:p.t+1}:p);T2=p.br||p.wah?table(f,p.wah?{...p,f:p.f.map(([z,g,b])=>[z*1.7,g,b])}:p):T1;x1=0;x2=p.br?.12:1}
  const E=p.ens||1,ph=Array.from({length:E},()=>R()),det=Array.from({length:E},(_,i)=>2**((i-(E-1)/2)*9/1200));
  const vr=p.vib?p.vib[0]:0,vd=(p.vib?p.vib[1]:0)/1200;let bp1=0,bp2=0;const nf=2*Math.sin(Math.PI*Math.min(f*2,6000)/SR);
  const tn=y?y.tone:-1;
  for(let i=0;i<n;i++){const t=i/SR,u=t/dur;let env=t<a?t/a:1;if(t>dur)env*=Math.max(0,1-(t-dur)/r);env=env*env*(3-2*env);
    let c=vd*Math.sin(6.283*vr*t)*Math.min(1,Math.max(0,(t-.18)*4));
    if(tn===4)c-=.11*Math.exp(-t*11);else if(tn===3)c-=.05*Math.exp(-t*14);else if(tn===2)c+=.05*Math.exp(-t*12)-(u>.7?.05*Math.min(1,(u-.7)*4):0);else if(tn===1)c+=.04*Math.exp(-t*14);else if(!y&&p.vib)c-=.025*Math.exp(-t*22);
    const df=f*2**c/SR;let mix=p.wah?.5+.5*Math.sin(6.283*(3.2*t)):Math.min(1,Math.max(0,p.br?t/x2:(u-x1)/(x2-x1||1)));if(!y&&!p.br&&!p.wah)mix=0;
    let s=0;for(let k=0;k<E;k++){ph[k]+=df*det[k];if(ph[k]>=1)ph[k]-=1;let z=tableAt(T1,ph[k]);if(mix>0)z+=(tableAt(T2,ph[k])-z)*mix;if(T3&&u>.72)z+=(tableAt(T3,ph[k])*.6-z)*Math.min(1,(u-.72)*9);s+=z}
    s/=Math.sqrt(E);
    if(p.n){const w=R()*2-1;bp2+=nf*bp1;const hp=w-bp2-.6*bp1;bp1+=nf*hp;s+=bp1*p.n*(1+2.5*Math.exp(-t*18))}
    o[i]=s*env*.25}
  if(y){ // พยัญชนะต้นและตัวสะกดแบบย่อ
    const L=y.on==="s"?.09:y.on==="h"?.05:y.on==="p"?.02:0;let q=0;
    for(let i=0;i<L*SR&&i<n;i++){const w=R()*2-1,hp=w-q;q=w*.6+q*.4;const e=Math.sin(Math.PI*i/(L*SR));o[i]=o[i]*(y.on==="p"?i/(L*SR):.5)+hp*e*(y.on==="s"?.13:.06)}
    if(y.on==="n")for(let i=0;i<.07*SR&&i<n;i++)o[i]*=.35+.65*i/(.07*SR);
    if(y.coda==="p"){const z=Math.floor(dur*.82*SR);for(let i=z;i<n;i++)o[i]*=Math.max(0,1-(i-z)/(.03*SR))}}
  return o}
function pluck(f,p,R){
  const d=p.d*Math.min(1.5,Math.max(.45,(220/f)**.35)),n=Math.ceil(Math.min(5,d*1.5)*SR),o=new Float32Array(n);
  const str=(ff,g)=>{const per=SR/ff,lp=(1-p.b)*.5+.02,N=Math.max(2,Math.floor(per-lp)),fr=per-lp-N,ap=(1-fr)/(1+fr),buf=new Float32Array(N);
    let y=0;const c=.15+p.b*.8;for(let i=0;i<N;i++){y+=c*((R()*2-1)-y);buf[i]=y}
    const k=Math.max(1,Math.floor(N*p.pos)),b2=buf.slice();let mean=0;for(let i=0;i<N;i++){buf[i]=b2[i]-b2[mod(i-k,N)];mean+=buf[i]}mean/=N;for(let i=0;i<N;i++)buf[i]-=mean;
    if(p.ham)for(let pass=0;pass<2;pass++)for(let i=1;i<N;i++)buf[i]=.5*(buf[i]+buf[i-1]);
    const rho=10**(-3/(ff*d));let j=0,z=0,ax=0,ay=0;
    for(let i=0;i<n;i++){let s=buf[j];let q=(1-lp)*s+lp*z;z=s;const w=ap*q+ax-ap*ay;ax=q;ay=w;let v=w*rho;if(p.z&&v>0)v-=p.z*.035*v*v*Math.sign(v);buf[j]=v;if(++j>=N)j=0;
      o[i]+=g*(p.z?s+p.z*.9*Math.max(0,s-.12)*Math.sin(s*24):s)}};
  if(p.two){str(f*2**(-p.two/2400),.7);str(f*2**(p.two/2400),.7)}else str(f,1);
  if(p.vib){const c=o.slice();for(let i=0;i<n;i++){const t=i/SR,x=i-(1-Math.cos(6.283*p.vib[0]*t))*p.vib[1]*.018*Math.min(1,t*3)*SR/1000;const a=Math.max(0,x|0);o[i]=c[a]+((c[a+1]||0)-c[a])*(x-a)}}
  if(p.dist){let l=0,m=0;for(let i=0;i<n;i++){const v=Math.tanh(o[i]*14);l+=.35*(v-l);m+=.35*(l-m);o[i]=m*Math.min(1,(n-i)/9000)}}
  for(let i=0;i<60&&i<n;i++)o[i]*=i/60;for(let i=1;i<=2000&&i<n;i++)o[n-i]*=i/2000;return o}
const MODES={wood:[[1,1,1],[3.93,.28,.35],[9.5,.1,.15]],metal:[[1,1,1],[2.76,.42,.6],[5.4,.25,.35],[8.9,.12,.2]],gong:[[1,1,1],[1.006,.5,1],[2.03,.55,.55],[2.7,.25,.4],[3.9,.18,.25]],tube:[[1,1,1],[2,.5,.8],[4.1,.1,.3]],tine:[[1,1,1],[5.9,.25,.25],[11.5,.08,.12]],pan:[[1,1,1],[2,.65,.7],[3.01,.32,.5],[4.1,.15,.35]],ep:[[1,1,1],[2,.18,.7],[7.1,.16,.12],[14,.05,.05]]};
function bar(f,p,R){const d=p.d*Math.min(1.6,(300/f)**.4),n=Math.ceil(Math.min(6,d*1.7)*SR),o=new Float32Array(n);
  for(const[r,g,q]of MODES[p.r]){if(f*r>16000)continue;const w=6.283185*f*r/SR,k=Math.exp(-6.9/(d*1.5*q*SR));let e=g,ph=0;for(let i=0;i<n&&e>1e-4;i++){o[i]+=Math.sin(ph)*e;ph+=w;e*=k}}
  let l=0;for(let i=0;i<.012*SR;i++){l+=.5*((R()*2-1)-l);o[i]+=l*p.k*1.6*(1-i/(.012*SR))}
  if(p.buzz)for(let i=0;i<n;i++){const v=o[i];if(v>.25)o[i]+=(v-.25)*.5*Math.sin(v*40)}
  if(p.shake)for(let i=0;i<n;i++)o[i]*=.55+.45*Math.sin(6.283*13*i/SR);
  for(let i=0;i<30;i++)o[i]*=i/30;for(let i=1;i<=500;i++)o[n-i]*=i/500;return o}
function skin(f,d,nz,drop,R,hp){const n=Math.ceil(d*2*SR),o=new Float32Array(n);let a=0,b=0,c=0,q=0;for(let i=0;i<n;i++){const t=i/SR,e=Math.exp(-t*4.6/d),k=f*(1+drop*Math.exp(-t*(drop<0?9:32)))/SR*6.283185;a+=k;b+=k*1.59;c+=k*2.14;
  const w=R()*2-1;q+=(hp||.35)*(w-q);const ns=(hp>.6?w-q:q)*nz*Math.exp(-t*(nz>.5?26:55))*1.8;
  o[i]=(Math.sin(a)*e+Math.sin(b)*.4*e*e+Math.sin(c)*.22*e*e*e)*(1-nz*.5)+ns}return o}
function drum(p,k,R){if(k==="L")return skin(p.l,p.d*1.3,p.n*.35,p.up?-.22:.7,R);if(k==="H")return skin(p.h,p.d*.75,p.n*.5,.12,R,.6);return skin(p.h*1.35,p.d*.35,Math.min(.95,p.n+.4),.1,R,.75)}
function kit(k,open,R){if(k==="L")return skin(50,.32,.12,2.4,R);if(k==="H")return skin(125,.28,.1,.5,R);if(k==="S")return skin(185,.17,.85,.3,R,.7);return shake({f:8800,d:open?.3:.05},R)}
function shake(p,R){const n=Math.ceil((p.d*4+.02)*SR),o=new Float32Array(n),w=6.283*p.f/SR,r=.86,b1=2*r*Math.cos(w),b2=-r*r;let y1=0,y2=0;for(let i=0;i<n;i++){const t=i/SR,e=(p.d>.1&&t<.018?t/.018:1)*Math.exp(-t*3.2/p.d),y=(R()*2-1)*.3+b1*y1+b2*y2;y2=y1;y1=y;o[i]=y*e+(p.j?(Math.sin(t*6.283*6100)+Math.sin(t*6.283*7930))*.25*Math.exp(-t*3/p.d):0)}return o}
function metal(p,open,R){const d=open||p.wood?p.d:p.c,n=Math.ceil(d*3*SR),o=new Float32Array(n),pr=p.wood?[[1,1],[2.6,.2]]:[[1,1],[1.008,.8],[2.42,.45],[3.9,.25]];for(const[r,g]of pr)for(let i=0;i<n;i++)o[i]+=g*Math.sin(6.283185*p.f*r*i/SR)*Math.exp(-i/SR*4/(d/Math.sqrt(r)));return o}
function level(o,target,peak){const w=2205;let m=0;for(let i=0;i<o.length;i+=w){let e=0;const z=Math.min(o.length,i+w);for(let j=i;j<z;j++)e+=o[j]*o[j];m=Math.max(m,e/(z-i))}let g=target/(Math.sqrt(m)||1),pk=0;for(const v of o){const a=Math.abs(v);if(a>pk)pk=a}g=Math.min(g,peak/(pk||1));for(let i=0;i<o.length;i++)o[i]*=g;return o}
const cache=new Map();
function render(inst,e){const I=D.inst[inst],M=I[4],p=I[5],q=Math.max(.08,Math.ceil(e.dur*20)/20),y=M==="voice"?(e.y||{v:"a",on:"",coda:"",tone:-1}):null;
  const key=[inst,M==="sus"||y?q:"",e.m?e.m.toFixed(2):"",e.k||"",e.o?1:"",y?y.v+y.on+y.coda+y.tone:""].join();
  let b=cache.get(key);if(b)return b;const R=rng(key),f=440*2**((e.m-69)/12);
  b=M==="sus"?level(sustain(f,q,p,null,R),.2,.8):y?level(sustain(f,q,{a:.03,r:.09,vib:[5.6,20],n:.02,...p},y,R),.24,.9):M==="pluck"?level(pluck(f,p,R),.2,.85):M==="bar"?level(bar(f,p,R),.2,.8):M==="drum"?level(drum(p,e.k==="M"?"S":e.k||"L",R),.26,.95):M==="kit"?level(kit(e.k||"S",e.o,R),e.k==="M"?.08:.28,.95):M==="shake"?level(shake(p,R),.1,.6):level(metal(p,e.o,R),.1,.5);
  if(cache.size>1800)cache.clear();cache.set(key,b);return b}

// ---------- MIDI ----------
function midi(S,B){
  const TPQ=480,st=TPQ/B.G.spb,enc=new TextEncoder(),vl=n=>{const a=[n&127];while(n>>=7)a.unshift(n&127|128);return a};
  const trk=evs=>{evs.sort((a,b)=>a[0]-b[0]||a[2]-b[2]);let t=0,out=[];for(const[x,by]of evs){out.push(...vl(x-t),...by);t=x}out.push(0,255,47,0);const n=out.length;return[77,84,114,107,n>>>24,n>>>16&255,n>>>8&255,n&255,...out]};
  const meta=(ty,s)=>{const b=[...enc.encode(s)];return[255,ty,...vl(b.length),...b]},us=Math.round(6e7/S.bpm),six=B.G.spb===3;
  const chunks=[trk([[0,meta(3,S.title),0],[0,[255,81,3,us>>16,us>>8&255,us&255],0],[0,six?[255,88,4,B.G.bar/B.G.spb,2,24,8]:[255,88,4,B.G.bar/4,2,24,8],0],...B.secs.map(q=>[Math.round(q.start*B.G.bar*st),meta(6,q.name),0])])];
  const DR={L:36,H:45,S:38,M:42};let ch=0;
  S.tracks.forEach((t,ti)=>{const I=D.inst[t.inst],dr=t.role==="drum"||t.role==="perc",c=dr?9:ch===9?++ch:ch;if(!dr)ch=(ch+1)%16;const e=[[0,meta(3,I[1]),0]];if(!dr)e.push([0,[192|c,I[9]],0]);
    for(const x of B.ev)if(x.tr===ti){const a=Math.round(x.s*st),z=Math.max(a+10,Math.round((x.s+x.l)*st)-4),n=dr?(t.role==="perc"?(I[4]==="shake"?70:x.o?81:80):x.o?46:DR[x.k]):Math.max(0,Math.min(127,Math.round(x.m)));
      if(x.w)e.push([a,meta(5,x.w),0]);e.push([a,[144|c,n,Math.max(1,Math.min(127,Math.round(x.v*105)))],2],[z,[128|c,n,0],1])}
    chunks.push(trk(e))});
  return new Uint8Array([77,84,104,100,0,0,0,6,0,1,0,chunks.length,TPQ>>8,TPQ&255,...chunks.flat()]);
}
function wav(L,R){const n=L.length,b=new DataView(new ArrayBuffer(44+n*4)),s=(o,t)=>[...t].forEach((c,i)=>b.setUint8(o+i,c.charCodeAt(0)));s(0,"RIFF");b.setUint32(4,36+n*4,true);s(8,"WAVEfmt ");b.setUint32(16,16,true);b.setUint16(20,1,true);b.setUint16(22,2,true);b.setUint32(24,SR,true);b.setUint32(28,SR*4,true);b.setUint16(32,4,true);b.setUint16(34,16,true);s(36,"data");b.setUint32(40,n*4,true);
  for(let i=0;i<n;i++){b.setInt16(44+i*4,Math.max(-1,Math.min(1,L[i]))*32767,true);b.setInt16(46+i*4,Math.max(-1,Math.min(1,R[i]))*32767,true)}return b.buffer}
return{syllables,parse,build,render,midi,wav,chordName,degPitch,tonic,SR,rng,hash}})();
if(typeof module!=="undefined")module.exports=ENGINE;
