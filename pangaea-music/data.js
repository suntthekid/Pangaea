// ข้อมูลทั้งหมดของ Pangaea แต่งเพลง: ภูมิภาค เครื่องดนตรี บันไดเสียง จังหวะ วงสำเร็จรูป และเนื้อตั้งต้น
const DATA = {};

// ---------- ภูมิภาคบนแผนที่ (จุดมุมใช้ร่วมกัน ขอบจึงต่อกันสนิท) ----------
DATA.points = {
  A:[140,75],B:[285,35],C:[372,92],D:[350,190],E:[300,260],F:[195,275],G:[105,190],H:[470,55],I:[505,130],J:[470,205],K:[410,232],
  L:[595,42],M:[640,130],N:[565,192],O:[705,62],P:[765,160],Q:[718,245],N2:[640,232],R:[748,335],S:[680,392],T:[628,318],U:[548,280],
  V:[512,268],W:[474,326],X:[408,312],Y:[322,352],Z:[312,455],a:[238,540],b:[165,440],c:[150,345],d:[502,402],e:[440,492],f:[368,482],
  g:[548,352],h:[592,440],i:[512,494],j:[668,478],k:[660,560],l:[520,600],m:[392,572]
};
DATA.regions = {
  na:{name:"อเมริกาเหนือ",color:"#f4a6b8",poly:"A B C D E F G"},
  eu:{name:"ยุโรป",color:"#b9a3e3",poly:"C H I J K D"},
  ca:{name:"เอเชียกลาง",color:"#ffd966",poly:"H L M N J I"},
  ea:{name:"เอเชียตะวันออก",label:["เอเชีย","ตะวันออก"],color:"#f2766b",poly:"L O P Q N2 N M"},
  th:{name:"ไทย",color:"#ffb000",poly:"N N2 T U"},
  se:{name:"อาเซียน",color:"#8fd19e",poly:"N2 Q R S T"},
  me:{name:"ตะวันออกกลาง",label:["ตะวันออก","กลาง"],color:"#e8c39e",poly:"K J V W X"},
  la:{name:"ลาตินอเมริกา",color:"#ff9455",poly:"F E Y Z a b c"},
  af:{name:"แอฟริกา",color:"#e58fd0",poly:"E D K X W d e f Z Y"},
  sa:{name:"เอเชียใต้",label:["เอเชีย","ใต้"],color:"#c9de55",poly:"W g h i e d"},
  oc:{name:"โอเชียเนีย",color:"#8bb8f0",poly:"f e i h j k l m"},
  vo:{name:"เสียงร้อง",color:"#ffffff"}
};

// ---------- เครื่องดนตรี ----------
// [ชื่อไทย, ชื่ออังกฤษ, ถิ่น, ภูมิภาค, แบบจำลองเสียง, พารามิเตอร์, โน้ตต่ำสุด, สูงสุด, หน้าที่เริ่มต้น, เลขเสียง GM ใกล้เคียง]
const F = {
  viol:[[300,1,120],[1000,.8,300],[2800,.7,700]], cell:[[220,1,100],[600,.8,200],[1700,.4,500]], nasal:[[900,1,250],[1500,.9,300],[2900,.6,500]],
  dark:[[400,1,250],[900,.4,300]], reed:[[1100,1,400],[2900,.6,700]], brass:[[700,1,400],[1400,.8,500],[2600,.4,800]]
};
DATA.inst = {
  // ไทย
  ranat:["ระนาดเอก","Ranat ek","ไทย","th","bar",{r:"wood",d:.55,k:.5},60,91,"double",13],
  ranatthum:["ระนาดทุ้ม","Ranat thum","ไทย","th","bar",{r:"wood",d:.7,k:.25},45,72,"double",12],
  khong:["ฆ้องวงใหญ่","Khong wong yai","ไทย","th","bar",{r:"gong",d:1.8,k:.2},50,79,"double",14],
  saoduang:["ซอด้วง","Saw duang","ไทย","th","sus",{t:.9,f:F.nasal,a:.05,r:.09,vib:[6,22],n:.03},62,91,"lead",110],
  sou:["ซออู้","Saw u","ไทย","th","sus",{t:1.25,f:F.cell,a:.07,r:.1,vib:[5.5,22],n:.03},50,77,"lead",110],
  khlui:["ขลุ่ยเพียงออ","Khlui phiang o","ไทย","th","sus",{t:2.4,a:.06,r:.1,vib:[5,16],n:.12},60,86,"lead",73],
  pinai:["ปี่ใน","Pi nai","ไทย","th","sus",{t:.6,f:F.reed,a:.03,r:.06,vib:[6.5,28],n:.03},57,84,"lead",111],
  jakhe:["จะเข้","Chakhe","ไทย","th","pluck",{b:.75,d:1.6,z:.45,pos:.12},45,79,"double",107],
  khim:["ขิม","Khim","ไทย","th","pluck",{b:.8,d:2.4,pos:.2,two:7},50,84,"chord",15],
  khaen:["แคน","Khaen","อีสาน ไทย/ลาว","th","sus",{t:1,f:F.reed,a:.04,r:.06,vib:[0,0],n:.05,oct:1},57,84,"chord",20],
  phin:["พิณอีสาน","Phin","อีสาน ไทย","th","pluck",{b:.85,d:1.1,pos:.1,z:.1},52,84,"lead",105],
  ponglang:["โปงลาง","Pong lang","กาฬสินธุ์ ไทย","th","bar",{r:"wood",d:.4,k:.7},57,86,"double",13],
  angkalung:["อังกะลุง","Angkalung","ไทย/อินโดนีเซีย","th","bar",{r:"tube",d:.5,k:.1,shake:1},57,84,"chord",12],
  klongkhaek:["กลองแขก","Klong khaek","ไทย","th","drum",{l:105,h:260,d:.28,n:.25},0,0,"drum",116],
  taphon:["ตะโพน","Taphon","ไทย","th","drum",{l:82,h:190,d:.4,n:.18},0,0,"drum",116],
  ching:["ฉิ่ง","Ching","ไทย","th","metal",{f:2650,d:1.1,c:.09},0,0,"perc",80],
  // อาเซียน
  saron:["ซารอน (กาเมลัน)","Saron","ชวา อินโดนีเซีย","se","bar",{r:"metal",d:1.6,k:.35},55,84,"double",11],
  gender:["เกนเดร์","Gendèr","บาหลี อินโดนีเซีย","se","bar",{r:"metal",d:2.6,k:.08},48,79,"chord",11],
  gongageng:["ฆ้องอาเก็ง","Gong ageng","ชวา อินโดนีเซีย","se","bar",{r:"gong",d:4,k:.1},31,50,"bass",14],
  kulintang:["กูลินตัง","Kulintang","มินดาเนา ฟิลิปปินส์","se","bar",{r:"gong",d:1.1,k:.4},55,84,"double",14],
  danbau:["ด่านเบ่า","Đàn bầu","เวียดนาม","se","pluck",{b:.35,d:2.6,pos:.5,vib:[5,45]},55,84,"lead",15],
  dantranh:["ด่านแจ็ญ","Đàn tranh","เวียดนาม","se","pluck",{b:.85,d:1.8,pos:.13},55,88,"chord",107],
  kendang:["เก็นดัง","Kendang","ชวา อินโดนีเซีย","se","drum",{l:95,h:230,d:.3,n:.2},0,0,"drum",116],
  saungarp:["ซองเกาะ (พิณพม่า)","Saung gauk","เมียนมา","se","pluck",{b:.5,d:1.9,pos:.4},50,81,"chord",46],
  // เอเชียตะวันออก
  guzheng:["กู่เจิง","Guzheng","จีน","ea","pluck",{b:.8,d:2.6,pos:.15},43,88,"chord",107],
  pipa:["ผีผา","Pipa","จีน","ea","pluck",{b:.8,d:.9,pos:.1},45,84,"lead",105],
  erhu:["เอ้อร์หู","Erhu","จีน","ea","sus",{t:1,f:[[800,1,300],[1700,.6,400],[2500,.4,500]],a:.08,r:.12,vib:[5.8,32],n:.025},62,91,"lead",110],
  dizi:["ตี๋จื่อ","Dizi","จีน","ea","sus",{t:1.4,a:.04,r:.07,vib:[5.5,20],n:.08,f:[[1200,1,900],[3500,.7,900]]},62,93,"lead",73],
  sheng:["เซิง","Sheng","จีน","ea","sus",{t:1.1,a:.05,r:.08,n:.03,oct:1},57,86,"chord",20],
  koto:["โคโตะ","Koto","ญี่ปุ่น","ea","pluck",{b:.65,d:2,pos:.12},48,84,"chord",107],
  shamisen:["ชามิเซ็ง","Shamisen","ญี่ปุ่น","ea","pluck",{b:.9,d:.6,pos:.08,z:.3},48,79,"lead",106],
  shaku:["ชากูฮาจิ","Shakuhachi","ญี่ปุ่น","ea","sus",{t:2.2,a:.1,r:.16,vib:[4.6,34],n:.28},57,86,"lead",77],
  taiko:["ไทโกะ","Taiko","ญี่ปุ่น","ea","drum",{l:62,h:120,d:.7,n:.12},0,0,"drum",116],
  gayageum:["คายากึม","Gayageum","เกาหลี","ea","pluck",{b:.55,d:1.7,pos:.2,vib:[5,25]},43,81,"chord",107],
  haegeum:["แฮกึม","Haegeum","เกาหลี","ea","sus",{t:.8,f:F.nasal,a:.07,r:.1,vib:[5.2,40],n:.05},57,86,"lead",110],
  janggu:["จังกู","Janggu","เกาหลี","ea","drum",{l:90,h:310,d:.3,n:.3},0,0,"drum",116],
  // เอเชียกลาง
  morin:["ม้าหัวซอ","Morin khuur","มองโกเลีย","ca","sus",{t:1.1,f:F.cell,a:.09,r:.14,vib:[5,20],n:.06},43,76,"lead",42],
  dombra:["ดอมบรา","Dombra","คาซัคสถาน","ca","pluck",{b:.5,d:.8,pos:.2,two:4},50,79,"chord",24],
  komus:["จิ๊งหน่องโคมุส","Khomus","ยาคุต ไซบีเรีย","ca","sus",{t:.5,f:[[600,1,120],[1800,1,150]],a:.005,r:.2,wah:1},36,60,"drone",105],
  rubab:["รูบับ","Rubab","อัฟกานิสถาน","ca","pluck",{b:.7,d:1,pos:.12,z:.12},45,79,"lead",104],
  doira:["ดอยรา","Doira","อุซเบกิสถาน","ca","drum",{l:130,h:330,d:.25,n:.4},0,0,"drum",116],
  // เอเชียใต้
  sitar:["ซีตาร์","Sitar","อินเดีย","sa","pluck",{b:.9,d:2.4,z:.7,pos:.08,vib:[4.5,14]},48,84,"lead",104],
  sarod:["ซาโรด","Sarod","อินเดีย","sa","pluck",{b:.75,d:1.6,pos:.1,z:.15},45,81,"lead",104],
  tanpura:["ตานปูรา","Tanpura","อินเดีย","sa","pluck",{b:.8,d:4,z:.9,pos:.5},36,64,"drone",104],
  santoor:["ซันตูร์","Santoor","แคชเมียร์","sa","pluck",{b:.9,d:2.2,pos:.25,two:9},52,88,"chord",15],
  bansuri:["บันสุรี","Bansuri","อินเดีย","sa","sus",{t:2.5,a:.08,r:.14,vib:[4.8,22],n:.14},55,86,"lead",73],
  shehnai:["เชห์ไน","Shehnai","อินเดีย","sa","sus",{t:.6,f:F.reed,a:.04,r:.08,vib:[5.5,30],n:.02},60,86,"lead",111],
  sarangi:["ซารังกี","Sarangi","อินเดีย/เนปาล","sa","sus",{t:.95,f:[[500,1,200],[1200,.9,250],[2300,.5,500]],a:.08,r:.18,vib:[5.2,30],n:.04},52,81,"lead",110],
  harmonium:["ฮาร์โมเนียม","Harmonium","อินเดีย/ปากีสถาน","sa","sus",{t:.9,a:.06,r:.09,oct:1,f:F.reed},48,79,"chord",20],
  tabla:["ตับลา","Tabla","อินเดีย","sa","drum",{l:88,h:350,d:.45,n:.1,up:1},0,0,"drum",116],
  dhol:["โดล","Dhol","ปัญจาบ","sa","drum",{l:75,h:210,d:.35,n:.3},0,0,"drum",116],
  // ตะวันออกกลาง
  oud:["อูด","Oud","อาหรับ/ตุรกี","me","pluck",{b:.45,d:1.2,pos:.2,two:3},40,74,"lead",24],
  qanun:["กานูน","Qanun","อาหรับ/ตุรกี","me","pluck",{b:.8,d:1.7,pos:.12,two:6},50,86,"chord",15],
  saz:["ซาซ (บาลามา)","Saz","ตุรกี","me","pluck",{b:.85,d:1.2,pos:.09,two:8},50,81,"chord",104],
  ney:["เนย์","Ney","อิหร่าน/อาหรับ","me","sus",{t:2,a:.1,r:.14,vib:[4.8,24],n:.3},57,84,"lead",75],
  duduk:["ดูดุก","Duduk","อาร์เมเนีย","me","sus",{t:1.6,f:F.dark,a:.1,r:.16,vib:[4.6,26],n:.05,odd:1},52,76,"lead",71],
  kamancheh:["กามันเชห์","Kamancheh","อิหร่าน","me","sus",{t:.95,f:F.nasal,a:.08,r:.12,vib:[5.6,30],n:.05},55,86,"lead",110],
  darbuka:["ดาร์บูกา","Darbuka","อียิปต์/ตุรกี","me","drum",{l:98,h:390,d:.22,n:.45},0,0,"drum",116],
  riq:["ริก","Riq","อาหรับ","me","shake",{f:7500,d:.12,j:1},0,0,"perc",116],
  // แอฟริกา
  kora:["โครา","Kora","มาลี/แกมเบีย","af","pluck",{b:.55,d:1.9,pos:.25},45,81,"chord",46],
  ngoni:["งโงนี","Ngoni","มาลี","af","pluck",{b:.65,d:.6,pos:.15},45,76,"lead",105],
  guembri:["เกมบรี","Guembri","โมร็อกโก","af","pluck",{b:.25,d:.8,pos:.3,z:.05},31,55,"bass",32],
  mbira:["อึมบีรา","Mbira","ซิมบับเว","af","bar",{r:"tine",d:1.1,k:.2,buzz:1},50,84,"double",108],
  balafon:["บาลาฟอน","Balafon","แอฟริกาตะวันตก","af","bar",{r:"wood",d:.5,k:.35,buzz:1},50,81,"double",12],
  djembe:["เจมเบ","Djembe","กินี/มาลี","af","drum",{l:70,h:330,d:.3,n:.4},0,0,"drum",116],
  talking:["กลองพูด","Talking drum","ไนจีเรีย","af","drum",{l:130,h:240,d:.32,n:.08,up:1},0,0,"drum",117],
  shekere:["เชเกเร","Shekere","ไนจีเรีย","af","shake",{f:4800,d:.11},0,0,"perc",116],
  gankogui:["ระฆังกันโกกุย","Gankogui","กานา","af","metal",{f:820,d:.35,c:.2},0,0,"perc",113],
  krar:["คราร์","Krar","เอธิโอเปีย","af","pluck",{b:.7,d:1.2,pos:.3},50,79,"chord",46],
  // ยุโรป
  piano:["เปียโน","Piano","อิตาลี","eu","pluck",{b:.5,d:3,pos:.12,two:2,ham:1},28,96,"chord",0],
  violin:["ไวโอลิน","Violin","อิตาลี","eu","sus",{t:1,f:F.viol,a:.08,r:.14,vib:[5.8,20],n:.02},55,93,"lead",40],
  cello:["เชลโล","Cello","อิตาลี","eu","sus",{t:1.1,f:F.cell,a:.1,r:.18,vib:[5.2,18],n:.02},36,72,"bass",42],
  strings:["วงเครื่องสาย","String section","ยุโรป","eu","sus",{t:1.2,f:F.viol,a:.25,r:.35,vib:[5.2,12],ens:3},43,88,"chord",48],
  dbass:["ดับเบิลเบส","Double bass","ยุโรป","eu","pluck",{b:.18,d:1.3,pos:.3},28,55,"bass",32],
  flute:["ฟลูต","Flute","ยุโรป","eu","sus",{t:2.1,a:.05,r:.09,vib:[5.2,16],n:.08},60,94,"lead",73],
  clarinet:["คลาริเน็ต","Clarinet","เยอรมนี","eu","sus",{t:1.3,odd:1,f:[[1500,1,1200]],a:.04,r:.08,n:.02},52,88,"lead",71],
  trumpet:["ทรัมเป็ต","Trumpet","ยุโรป","eu","sus",{t:.8,f:F.brass,a:.03,r:.07,vib:[5.2,10],br:1},55,84,"lead",56],
  horn:["เฟรนช์ฮอร์น","French horn","ยุโรป","eu","sus",{t:1.7,f:F.dark,a:.07,r:.14,br:1},43,77,"chord",60],
  harp:["ฮาร์ป","Harp","ยุโรป","eu","pluck",{b:.4,d:2.6,pos:.4},36,96,"chord",46],
  guitar:["กีตาร์โปร่ง","Acoustic guitar","สเปน","eu","pluck",{b:.55,d:2,pos:.18},40,79,"chord",24],
  accordion:["แอคคอร์เดียน","Accordion","ยุโรปกลาง","eu","sus",{t:.9,f:F.reed,a:.05,r:.08,ens:2},48,86,"chord",21],
  bagpipe:["ปี่สกอต","Bagpipe","สกอตแลนด์","eu","sus",{t:.6,f:F.reed,a:.02,r:.05,ens:2},57,81,"lead",109],
  tinwhistle:["ทินวิสเซิล","Tin whistle","ไอร์แลนด์","eu","sus",{t:2,a:.02,r:.05,vib:[5.5,12],n:.07},67,98,"lead",78],
  hurdy:["เฮอร์ดีเกอร์ดี","Hurdy-gurdy","ฝรั่งเศส","eu","sus",{t:.8,f:F.nasal,a:.05,r:.07,n:.05},48,79,"drone",110],
  balalaika:["บาลาไลกา","Balalaika","รัสเซีย","eu","pluck",{b:.8,d:.8,pos:.15,two:3},52,84,"chord",24],
  bouzouki:["บูซูกิ","Bouzouki","กรีซ","eu","pluck",{b:.8,d:1.3,pos:.1,two:9},48,84,"chord",25],
  organ:["ออร์แกนโบสถ์","Pipe organ","ยุโรป","eu","sus",{t:1.5,a:.05,r:.25,oct:1,ens:2},36,91,"chord",19],
  bodhran:["เบารอน","Bodhrán","ไอร์แลนด์","eu","drum",{l:84,h:150,d:.3,n:.2},0,0,"drum",116],
  // อเมริกาเหนือ
  banjo:["แบนโจ","Banjo","สหรัฐฯ","na","pluck",{b:.92,d:.7,pos:.1},48,84,"chord",105],
  eguitar:["กีตาร์ไฟฟ้า","Electric guitar","สหรัฐฯ","na","pluck",{b:.6,d:2.6,pos:.15},40,84,"chord",27],
  dguitar:["กีตาร์เสียงแตก","Overdriven guitar","สหรัฐฯ","na","pluck",{b:.6,d:3,pos:.15,dist:1},40,84,"lead",29],
  ebass:["เบสไฟฟ้า","Electric bass","สหรัฐฯ","na","pluck",{b:.28,d:1.8,pos:.2},28,55,"bass",33],
  epiano:["เปียโนไฟฟ้า","Electric piano","สหรัฐฯ","na","bar",{r:"ep",d:2,k:.08},36,88,"chord",4],
  sax:["แซกโซโฟน","Tenor saxophone","สหรัฐฯ","na","sus",{t:.95,f:[[650,1,300],[1400,.8,400],[2700,.4,600]],a:.04,r:.09,vib:[5,20],n:.07},46,79,"lead",66],
  harmonica:["ฮาร์โมนิกา","Harmonica","สหรัฐฯ","na","sus",{t:.8,f:F.reed,a:.04,r:.07,vib:[5.5,18],n:.05},60,88,"lead",22],
  naflute:["ขลุ่ยอเมริกันพื้นเมือง","Native American flute","ชนพื้นเมืองที่ราบใหญ่","na","sus",{t:2.6,a:.08,r:.16,vib:[4.8,28],n:.18},57,81,"lead",75],
  pad:["ซินธ์แพด","Synth pad","สหรัฐฯ","na","sus",{t:1.7,a:.4,r:.6,ens:3},40,84,"chord",89],
  kit:["กลองชุด","Drum kit","สหรัฐฯ","na","kit",{},0,0,"drum",0],
  tambourine:["แทมบูรีน","Tambourine","สากล","na","shake",{f:8200,d:.14,j:1},0,0,"perc",0],
  // ลาตินอเมริกา
  charango:["ชารังโก","Charango","โบลิเวีย/เปรู","la","pluck",{b:.85,d:.9,pos:.15,two:6},57,88,"chord",25],
  siku:["ซิกุ (แพนฟลูต)","Siku","แอนดีส","la","sus",{t:2.3,odd:.6,a:.04,r:.08,n:.3},57,88,"lead",75],
  quena:["เกนา","Quena","เปรู/โบลิเวีย","la","sus",{t:1.9,a:.05,r:.09,vib:[5.6,30],n:.16},62,91,"lead",73],
  marimba:["มาริมบา","Marimba","กัวเตมาลา/เม็กซิโก","la","bar",{r:"wood",d:.8,k:.15},45,91,"chord",12],
  steelpan:["สตีลแพน","Steelpan","ตรินิแดดและโตเบโก","la","bar",{r:"pan",d:1,k:.12},55,86,"double",114],
  bandoneon:["บันโดนิออน","Bandoneón","อาร์เจนตินา/อุรุกวัย","la","sus",{t:.85,f:F.reed,a:.05,r:.08,ens:2,vib:[5,6]},48,84,"lead",23],
  nylon:["กีตาร์สายไนลอน","Violão","บราซิล","la","pluck",{b:.35,d:1.6,pos:.3},40,79,"chord",24],
  berimbau:["เบริมเบา","Berimbau","บราซิล","la","pluck",{b:.8,d:.6,z:.4,pos:.3},40,57,"drone",105],
  conga:["คองกา","Congas","คิวบา","la","drum",{l:165,h:235,d:.28,n:.22},0,0,"drum",116],
  cajon:["คาฮอน","Cajón","เปรู","la","drum",{l:78,h:200,d:.16,n:.6},0,0,"drum",0],
  surdo:["ซูร์ดู","Surdo","บราซิล","la","drum",{l:58,h:92,d:.55,n:.05},0,0,"drum",116],
  claves:["คลาเวส","Claves","คิวบา","la","metal",{f:2450,d:.05,c:.05,wood:1},0,0,"perc",115],
  maracas:["มาราคัส","Maracas","เวเนซุเอลา/แคริบเบียน","la","shake",{f:6200,d:.06},0,0,"perc",116],
  // โอเชียเนีย
  didge:["ดิดเจอริดู","Didgeridoo","ชนพื้นเมืองออสเตรเลีย","oc","sus",{t:.8,f:[[350,1,120],[1100,.8,200],[1900,.4,250]],a:.08,r:.2,n:.05,wah:1},29,45,"drone",109],
  ukulele:["อูคูเลเล","Ukulele","ฮาวาย","oc","pluck",{b:.5,d:.7,pos:.3},60,84,"chord",24],
  slack:["กีตาร์สแล็กคีย์","Slack-key guitar","ฮาวาย","oc","pluck",{b:.5,d:2.6,pos:.3,vib:[5,10]},40,79,"lead",25],
  pahu:["ปาฮู","Pahu","ฮาวาย/ตาฮีตี","oc","drum",{l:68,h:140,d:.45,n:.1},0,0,"drum",116],
  pate:["กลองไม้ปาเต","Pātē","ซามัว/หมู่เกาะคุก","oc","drum",{l:290,h:520,d:.1,n:.15},0,0,"drum",115],
  clapstick:["ไม้เคาะบิลมา","Clapsticks","อาร์เนมแลนด์ ออสเตรเลีย","oc","metal",{f:1500,d:.06,c:.05,wood:1},0,0,"perc",115],
  // เสียงร้อง
  vf:["นักร้องหญิง","Female voice","เสียงสังเคราะห์","vo","voice",{s:1.15,sh:0},50,84,"vocal",53],
  vm:["นักร้องชาย","Male voice","เสียงสังเคราะห์","vo","voice",{s:.98,sh:-12},38,72,"vocal",53],
  vc:["ประสานเสียง","Choir","เสียงสังเคราะห์","vo","voice",{s:1.08,sh:0,ens:3},43,84,"vocal",52]
};

DATA.roles = {
  vocal:"ร้องเนื้อ", lead:"โซโลและลูกรับ", double:"เคล้าทำนอง", chord:"คอร์ด", bass:"เบส", drone:"เสียงยืน", drum:"กลอง", perc:"เครื่องกำกับจังหวะ"
};

// ---------- บันไดเสียง (หน่วยครึ่งเสียง ทศนิยมคือไมโครโทน) h = บันไดเสียงที่ใช้สร้างคอร์ด, open = ใช้คู่ห้าแทนคอร์ดเต็ม ----------
const Mj=[0,2,4,5,7,9,11], Mn=[0,2,3,5,7,8,10];
DATA.scales = {
  major:{name:"เมเจอร์ (สดใส)",s:Mj}, minor:{name:"ไมเนอร์ (เศร้า ลึก)",s:Mn},
  pentmaj:{name:"ห้าเสียงเมเจอร์ (ลูกทุ่ง โฟล์ก)",s:[0,2,4,7,9],h:Mj}, pentmin:{name:"ห้าเสียงไมเนอร์ (หมอลำ บลูส์)",s:[0,3,5,7,10],h:Mn},
  thai7:{name:"ไทยเดิม เจ็ดเสียงห่างเท่ากัน",s:[0,1.714,3.429,5.143,6.857,8.571,10.286],open:1},
  dorian:{name:"โดเรียน (โฟล์กไอริช)",s:[0,2,3,5,7,9,10]}, mixo:{name:"มิกโซลิเดียน (แอฟโฟร ร็อก)",s:[0,2,4,5,7,9,10]},
  harm:{name:"ฮาร์โมนิกไมเนอร์",s:[0,2,3,5,7,8,11]}, phry:{name:"ฟรีเจียน (ฟลาเมงโก)",s:[0,1,3,5,7,8,10]},
  hijaz:{name:"ฮิญาซ (อาหรับ)",s:[0,1,4,5,7,8,10],open:1}, rast:{name:"รัสต์ (อาหรับ มีเสี้ยวเสียง)",s:[0,2,3.5,5,7,9,10.5],open:1},
  bhairav:{name:"ไภรวี/ไภรพ (อินเดีย)",s:[0,1,4,5,7,8,11],open:1}, hira:{name:"ฮิราโจชิ (ญี่ปุ่น)",s:[0,2,3,7,8],h:Mn},
  ryukyu:{name:"ริวกิว (โอกินาวา)",s:[0,4,5,7,11],h:Mj}, slendro:{name:"สเลนโดร (กาเมลัน)",s:[0,2.4,4.8,7.2,9.6],open:1},
  pelog:{name:"เปล็อก (กาเมลัน)",s:[0,1.3,2.7,6.8,7.9],open:1}
};
DATA.scales.bhairav.name="ไภรพ (อินเดีย)";
DATA.keys=["C","C♯","D","E♭","E","F","F♯","G","A♭","A","B♭","B"];

// ---------- จังหวะ: L ต่ำ, H สูง, S ตบ, M โลหะ/เขย่า (x ปกติ, X เน้น, o เปิด) ; bass r ราก 5 คู่ห้า 8 คู่แปด ; comp x ทั้งคอร์ด 1-4 ทีละเสียง ----------
const g=(name,from,bpm,L,H,S,M,bass,comp,o={})=>({name,from,bpm,L,H,S,M,bass,comp,bar:L.length,spb:o.spb||4,swing:o.swing||0});
DATA.grooves = {
  ballad:g("ป๊อปบัลลาด","สากล",76,"X.......x.x.....","................","....X.......X...","x.x.x.x.x.x.x.x.","r.......5...r...","1.2.3.2.4.2.3.2."),
  pop:g("ป๊อปร็อก","สากล",112,"X.....x.X.x.....","..............x.","....X.......X...","x.x.x.x.x.x.x.o.","r.r.r.r.r.r.5.8.","x...x.x...x.x.x."),
  thai2:g("ไทยเดิม สองชั้น","ไทย",72,"X.......x..x....","..x..x....x...x.","....x.......x...","....o.......x...","r.......5.......","1...3...2...4..."),
  ramwong:g("รำวง สามช่า","ไทย",120,"X.....x.X.......","..x.........x.x.","....X.......X...","x.xxx.xxx.xxx.xx","r.....5.r.....5.","..x...x...x.x.x."),
  lukthung:g("ลูกทุ่ง","ไทย",92,"X..x..x.X..x....","......x.......xx","....X.......X...","x.x.o.x.x.x.o.x.","r..r..5.r..5..8.","..x...x...x...x."),
  molam:g("หมอลำซิ่ง","อีสาน",136,"X..xX..xX..xX..x","..x...x...x...xx","....X.......X...","x.xxx.xxx.xxx.xx","r..rr..5r..rr.85","x.xxx.x.x.xxx.x."),
  lancaran:g("กาเมลัน ลันจารัน","ชวา",84,"X.......x.......","..x.x.x...x.xxx.","......x.......x.","x...x...x...x...","r...............","1.2.1.3.1.2.1.4."),
  taiko:g("ไทโกะ โดนโกะ","ญี่ปุ่น",104,"X..xx.x.X..xx.x.","............x.x.","..x...x...x.....","x...x...x...x...","r.......r.......","1...2...3...4..."),
  keherwa:g("เกฮัรวา","อินเดีย",96,"X.....x.........","..x.x.....x.x.x.","........X.......","x...x...x...x...","r.......5.......","1.2.3.4.3.2.3.4."),
  maqsum:g("มักซูม","อาหรับ",104,"X.......X.......","..............xx","..X...X.....X...","x.xxx.x.x.x.x.xx","r.....r.5...r...","1.23..1.2.3.1.23"),
  afro:g("แอฟโฟรบีต","ไนจีเรีย",112,"X..x..x...x.x...","..x..x.x.x...x.x","....x..X....X..x","x.xxx.xxx.xxx.xx","r..r..5...8.r...","..x..x.x..x..x.."),
  djembe12:g("เจมเบ 12/8","แอฟริกาตะวันตก",112,"X..x..X..x..","..x..x..xx.x","x....x.x....","x.xx.x.xx.x.","r..5..r..8..","1.23.12.31.2",{spb:3}),
  bossa:g("บอสซาโนวา","บราซิล",124,"X.....xxX.....xx","............x...","x..x..x...x..x..","x.x.x.x.x.x.x.x.","r.....5.5.....r.","x..x..x...x..x.."),
  samba:g("ซัมบา","บราซิล",104,"x...X...x...X...","..xx..x...xx..xx","X..x..X...X.X...","XxxXXxxXXxxXXxxX","r..58..5r..58..5","x.x..x.xx.x..x.x"),
  salsa:g("ซัลซา ซอนมอนตูโน","คิวบา",96,"......x.......xx","..x.......x.....","X..x...x..x.X...","x..x..x...x.x...","......5.....r...","x..x..x.x..x..x."),
  huayno:g("อัวย์โญ","แอนดีส",108,"X...x...X...x...","......xx......xx","....x.......x...","x.xxx.xxx.xxx.xx","r...5...r...5...","x.xxx.xxx.xxx.xx"),
  reggae:g("เรกเก้ วันดรอป","จาเมกา",76,"........X.......","..............x.","........X.......","x.x.x.x.x.x.x.x.","r..r..5...r.8...","....x.......x..."),
  waltz:g("วอลตซ์ 3/4","เวียนนา",132,"X...........","..........x.","....x...x...","x...x...x...","r...........","....x...x..."),
  jig:g("จิ๊กไอริช","ไอร์แลนด์",116,"X..x..X..x..","..x..x..x.xx","......x.....","x.xx.xx.xx.x","r..5..r..5..","x.xx.xx.xx.x",{spb:3}),
  train:g("คันทรี","สหรัฐฯ",116,"X...x...X...x...","................","xxxXxxxXxxxXxxxX","..x...x...x...x.","r.......5.......","1.x.3.x.1.x.3.x."),
  blues:g("บลูส์ชัฟเฟิล","สหรัฐฯ",88,"X..x..X..x..","...........x","...X.....X..","x.xx.xx.xx.x","r.r5.58.85.5","x..x.xx..x.x",{spb:3}),
  lofi:g("โลไฟ ฮิปฮอป","สากล",80,"X......x..X.....","................","....X.......X...","x.x.x.x.x.x.x.x.","r......5..r.....","x......x........",{swing:.28}),
  house:g("เฮาส์","ชิคาโก",122,"X...X...X...X...","...x.....x....x.","....X.......X...","..o...o...o...o.","..r...r...r.5.8.","..x..x....x..x..")
};

DATA.progs = {
  "I V vi IV":[0,4,5,3],"I vi IV V":[0,5,3,4],"vi IV I V":[5,3,0,4],"IV V iii vi":[3,4,2,5],"I IV I V":[0,3,0,4],"i VII VI VII":[0,6,5,6],"i iv v i":[0,3,4,0],"I ค้างไว้":[0,0,0,0]
};

// ---------- วงสำเร็จรูป ----------
const p=(name,groove,scale,key,V,C,tr)=>({name,groove,scale,key,V,C,tr:tr.split(" ")});
DATA.bands = {
  pangaea:p("แพนเจีย รวมทุกทวีป","afro","pentmaj",9,[0,5,3,4],[3,4,0,5],"vf ranat kora erhu dbass djembe shekere"),
  piphat:p("ปี่พาทย์ไทยเดิม","thai2","thai7",0,[0,3,4,0],[3,0,4,0],"vf ranat khong ranatthum pinai taphon ching"),
  isan:p("หมอลำซิ่งอีสาน","molam","pentmin",9,[0,0,2,6],[0,5,6,0],"vf phin khaen ponglang ebass kit ching"),
  lukthung:p("ลูกทุ่ง","lukthung","pentmaj",7,[0,5,3,4],[0,3,4,0],"vf sou accordion eguitar ebass kit ching"),
  pop:p("วงป๊อป","ballad","major",7,[0,4,5,3],[3,4,2,5],"vf piano strings guitar ebass kit"),
  rock:p("ร็อก","pop","minor",4,[0,5,2,6],[5,6,0,0],"vm dguitar eguitar ebass kit"),
  lofi:p("โลไฟ","lofi","dorian",2,[0,3,0,4],[3,4,0,0],"vf epiano shaku pad ebass kit"),
  gamelan:p("กาเมลัน","lancaran","slendro",2,[0,0,3,0],[3,2,3,0],"vc saron gender gongageng kendang ching"),
  silk:p("เส้นทางสายไหม","maqsum","harm",2,[0,3,0,4],[5,3,4,0],"vf morin pipa santoor oud dbass darbuka"),
  japan:p("ญี่ปุ่นโบราณ","taiko","hira",9,[0,5,0,4],[5,6,0,0],"vf shaku koto shamisen taiko"),
  hindu:p("อินเดีย","keherwa","bhairav",0,[0,0,3,0],[3,4,0,0],"vf sitar bansuri santoor tanpura tabla"),
  arab:p("ตักต์อาหรับ","maqsum","hijaz",2,[0,0,3,0],[3,6,0,0],"vm oud ney qanun darbuka riq"),
  mali:p("แอฟริกาตะวันตก","djembe12","mixo",5,[0,3,0,6],[0,6,3,0],"vc kora balafon ngoni guembri djembe shekere"),
  brazil:p("บอสซาโนวา","bossa","major",0,[0,1,4,0],[3,4,2,5],"vf nylon flute dbass conga maracas"),
  cuba:p("ซัลซา","salsa","minor",9,[0,3,4,0],[5,6,0,4],"vm piano trumpet dbass conga claves maracas"),
  andes:p("แอนดีส","huayno","pentmin",4,[0,2,6,0],[5,2,6,0],"vf charango quena siku guitar surdo maracas"),
  celtic:p("เซลติก","jig","dorian",2,[0,6,0,6],[2,6,0,0],"vf violin tinwhistle guitar bagpipe dbass bodhran"),
  pacific:p("แปซิฟิก","reggae","major",0,[0,3,4,0],[3,4,0,0],"vf ukulele slack steelpan ebass pahu clapstick")
};

// ---------- เนื้อตั้งต้น (แต่งใหม่สำหรับเครื่องมือนี้) ----------
DATA.lyrics = [
{mood:"มิตรภาพข้ามทวีป",title:"แผ่นดินเดียว",text:`[ท่อนแรก]
ก่อนทะเลจะกั้นเราให้ไกลห่าง
เคยเดินทางบนผืนดินเดียวกัน
เสียงระนาดลอยข้ามเขาตะวัน
ถึงกลองนั้นที่ใครตีรอเธอ

[ฮุก]
แผ่นดินเดียว เสียงเดียว ยังก้องในใจ
ไกลแค่ไหน เพลงก็พาไปเจอ
ร้องออกมา ให้ฟ้าได้ยินเสมอ
ว่าฉันกับเธอ คือเพลงเดียวกัน

[ดนตรี]

[ท่อนสอง]
ต่างภาษา ต่างสายลมที่พัดผ่าน
แต่จังหวะในอกเราเหมือนกัน
ยื่นมือมา อย่ากลัวทางจะนาน
ข้ามคืนวัน ไปด้วยกันอีกครา

[ฮุก]
แผ่นดินเดียว เสียงเดียว ยังก้องในใจ
ไกลแค่ไหน เพลงก็พาไปเจอ
ร้องออกมา ให้ฟ้าได้ยินเสมอ
ว่าฉันกับเธอ คือเพลงเดียวกัน`,titleEn:'One Land',en:`[Verse 1]
Long before the water pulled us far apart
We were walking on a single piece of ground
Someone struck a song of wood with all their heart
And a distant drum was answering the sound

[Chorus]
One land, one sound, still ringing in me
However far, the song will find you there
Sing it out until the sky leans in to hear
You and I are one tune in the air

[Instrumental]

[Verse 2]
Different words and different winds across the plain
But the beat inside our chest is still the same
Take my hand, the road is long but don't be scared
We will cross the night together once again

[Chorus]
One land, one sound, still ringing in me
However far, the song will find you there
Sing it out until the sky leans in to hear
You and I are one tune in the air`},
{mood:"คิดถึงบ้าน",title:"ไฟหน้าบ้าน",text:`[ท่อนแรก]
รถเที่ยวสุดท้ายวิ่งผ่านทุ่งนา
กลิ่นดินหลังฝนพามาถึงใจ
แม่ยังคอยเปิดไฟดวงนั้นไว้
ให้คนไกลเห็นทางกลับบ้านเรา

[ฮุก]
ไฟหน้าบ้านยังรอ
ไม่เคยขออะไรมากกว่าเงา
ของลูกคนหนึ่งที่เดินกลับเข้า
มากินข้าวด้วยกันสักเย็น

[ดนตรี]

[ฮุก]
ไฟหน้าบ้านยังรอ
ไม่เคยขออะไรมากกว่าเงา
ของลูกคนหนึ่งที่เดินกลับเข้า
มากินข้าวด้วยกันสักเย็น`,titleEn:'Porch Light',en:`[Verse 1]
The last bus home is rolling through the fields
The smell of rain on earth comes back to me
My mother keeps that one small light still on
So those far off can see the way back home

[Chorus]
The porch light waits for me
It never asked for more than just to see
A shadow of her child come through the door
And share a bowl of rice once more

[Instrumental]

[Chorus]
The porch light waits for me
It never asked for more than just to see
A shadow of her child come through the door
And share a bowl of rice once more`},
{mood:"สนุก ออกมาเต้น",title:"ดินกระเด็น",text:`[ท่อนแรก]
ใครนั่งนิ่งอยู่ตรงนั้นลุกขึ้นมา
รองเท้าผ้าใบใส่มาทำไม
ถ้าไม่ให้พื้นมันสั่นมันไหว
ให้ไฟทั้งงานหมุนตามเรา

[ฮุก]
เต้นให้ดินกระเด็น
เหงื่อเย็นๆ ก็ช่างมันเถอะเรา
กลองตีเมื่อไรลืมความเหงา
คืนนี้เอาให้ฟ้าสว่าง

[ดนตรี]

[ฮุก]
เต้นให้ดินกระเด็น
เหงื่อเย็นๆ ก็ช่างมันเถอะเรา
กลองตีเมื่อไรลืมความเหงา
คืนนี้เอาให้ฟ้าสว่าง`,titleEn:'Kick Up the Dirt',en:`[Verse 1]
Who is sitting in the corner, on your feet
Why'd you wear those shoes if not to shake the ground
Let the floor go bouncing underneath the beat
Till the lights are spinning with us round and round

[Chorus]
Kick up the dirt tonight
Sweat running cold but we feel all right
Drum hits and lonely is out of sight
Dance till the sky turns bright

[Instrumental]

[Chorus]
Kick up the dirt tonight
Sweat running cold but we feel all right
Drum hits and lonely is out of sight
Dance till the sky turns bright`},
{mood:"อกหัก",title:"แก้วใบที่สอง",text:`[ท่อนแรก]
กาแฟเช้านี้ฉันชงสองแก้ว
ลืมไปแล้วว่าเธอไม่อยู่ตรงนี้
ไอจางลอยหายไปทุกนาที
เหมือนคนที่เดินไปไม่ลา

[ฮุก]
แก้วใบที่สองยังวางที่เดิม
ไม่มีใครเติมไม่มีใครมา
ฉันนั่งดื่มความเงียบแทนน้ำตา
จนกว่าเวลาจะล้างมันไป

[ดนตรี]

[ฮุก]
แก้วใบที่สองยังวางที่เดิม
ไม่มีใครเติมไม่มีใครมา
ฉันนั่งดื่มความเงียบแทนน้ำตา
จนกว่าเวลาจะล้างมันไป`,titleEn:'The Second Cup',en:`[Verse 1]
This morning I made coffee for us two
Forgot that you're no longer in this room
The steam goes thin and fades a little more
Like you, without a word, out of the door

[Chorus]
The second cup still sits in the same place
Nobody comes to fill the empty space
I drink the quiet down instead of tears
Till time has washed away the years

[Instrumental]

[Chorus]
The second cup still sits in the same place
Nobody comes to fill the empty space
I drink the quiet down instead of tears
Till time has washed away the years`},
{mood:"กล่อมนอน",title:"เรือกระดาษ",text:`[ท่อนแรก]
พระจันทร์พายเรือกระดาษลำน้อย
ดาวเรียงรายคอยส่องทางให้ไป
หลับตาเถิดหนาแก้วตาดวงใจ
ลมจะพาใบเรือลอยเบา

[ฮุก]
นอนเถิดคนดี
คืนนี้มีเพลงเป็นเพื่อนเรา
ฝันถึงทะเลสีเงินสีเทา
จนแดดเช้ามาหอมแก้มเธอ`,titleEn:'Paper Boat',en:`[Verse 1]
The moon is rowing in a paper boat
A line of stars will light the way to go
So close your eyes, my darling, let it float
The wind will take you soft and slow

[Chorus]
Sleep now, my dear
Tonight a song is staying near
Dream of a sea of silver grey
Till morning comes to kiss your cheek`}
];
if (typeof module!=="undefined") module.exports=DATA;
