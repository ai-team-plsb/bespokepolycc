/* Alat Dalaman Ambilan (prototaip statik): Pra-Tapis, Padan Kelayakan SPM, Senarai Keutamaan.
   Medan ikut halaman 1 e-Borang PolyCC (SPM). Semua data contoh. Tiada sambungan ke e-Borang. Mount: <section id="am-root">. */
(function(){
"use strict";
var TODAY=new Date(2026,11,10);
function E(i){return document.getElementById(i)}
function H(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function reduced(){return!!(window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches)}
function RM(n){return"RM"+Number(Math.round(n)).toLocaleString("en-MY")}
function fmtIC(ic){return ic.slice(0,6)+"-"+ic.slice(6,8)+"-"+ic.slice(8)}
function maskIC(ic){return ic.slice(0,6)+"-"+ic.slice(6,8)+"-••"+ic.slice(10)}
var PB={"01":"JOHOR","21":"JOHOR","22":"JOHOR","23":"JOHOR","24":"JOHOR","02":"KEDAH","25":"KEDAH","26":"KEDAH","27":"KEDAH","03":"KELANTAN","28":"KELANTAN","29":"KELANTAN","04":"MELAKA","30":"MELAKA","05":"NEGERI SEMBILAN","31":"NEGERI SEMBILAN","59":"NEGERI SEMBILAN","06":"PAHANG","32":"PAHANG","33":"PAHANG","07":"PULAU PINANG","34":"PULAU PINANG","35":"PULAU PINANG","08":"PERAK","36":"PERAK","37":"PERAK","38":"PERAK","39":"PERAK","09":"PERLIS","40":"PERLIS","10":"SELANGOR","41":"SELANGOR","42":"SELANGOR","43":"SELANGOR","44":"SELANGOR","11":"TERENGGANU","45":"TERENGGANU","46":"TERENGGANU","12":"SABAH","47":"SABAH","48":"SABAH","49":"SABAH","13":"SARAWAK","50":"SARAWAK","51":"SARAWAK","52":"SARAWAK","53":"SARAWAK","14":"KUALA LUMPUR","54":"KUALA LUMPUR","55":"KUALA LUMPUR","56":"KUALA LUMPUR","57":"KUALA LUMPUR","15":"LABUAN","58":"LABUAN","16":"PUTRAJAYA"};
function parseIC(ic){ic=String(ic||"").replace(/\D/g,"");if(ic.length!=12)return null;var yy=+ic.slice(0,2),mm=+ic.slice(2,4),dd=+ic.slice(4,6),y=yy<=26?2000+yy:1900+yy,b=new Date(y,mm-1,dd);
  if(b.getFullYear()!=y||b.getMonth()!=mm-1||b.getDate()!=dd||b>TODAY)return null;
  var age=TODAY.getFullYear()-y-((TODAY.getMonth()<mm-1||(TODAY.getMonth()==mm-1&&TODAY.getDate()<dd))?1:0);
  return{ic:ic,born:b,age:age,sex:(+ic.slice(11))%2?"L":"P",state:PB[ic.slice(6,8)]||null}}
function dmy(d){return("0"+d.getDate()).slice(-2)+"/"+("0"+(d.getMonth()+1)).slice(-2)+"/"+d.getFullYear()}
var POS=[["PERLIS",1,2],["KEDAH",5,9],["PULAU PINANG",10,14],["KELANTAN",15,18],["TERENGGANU",20,24],["PAHANG",25,28],["PAHANG",39,39],["PAHANG",49,49],["PAHANG",69,69],["PERAK",30,36],["SELANGOR",40,48],["SELANGOR",63,64],["SELANGOR",68,68],["KUALA LUMPUR",50,60],["PUTRAJAYA",62,62],["NEGERI SEMBILAN",70,73],["MELAKA",75,78],["JOHOR",79,86],["LABUAN",87,87],["SABAH",88,91],["SARAWAK",93,98]];
function posState(p){var n=+String(p).slice(0,2);for(var i=0;i<POS.length;i++)if(n>=POS[i][1]&&n<=POS[i][2])return POS[i][0];return null}

/* ---------- Data contoh (medan halaman 1 + keputusan SPM + pilihan) ---------- */
/* g: BM,BI,SEJ,MAT,AM(Matematik Tambahan),SN(Sains),FIZ,KIM,BIO,PI/PM,PERN(Prinsip Perakaunan),EKO,RBT(Reka Cipta/ RBT) */
var SUBJ={BM:"Bahasa Melayu",BI:"Bahasa Inggeris",SEJ:"Sejarah",MAT:"Matematik",AM:"Matematik Tambahan",SN:"Sains",FIZ:"Fizik",KIM:"Kimia",BIO:"Biologi",PI:"Pend. Islam / Moral",PERN:"Prinsip Perakaunan",EKO:"Ekonomi",RBT:"Reka Cipta / RBT"};
function A(o){return o}
var APPS=[
 A({ic:"011021050975",nama:"MUHAMMAD HAFIZ BIN ROSLI",bandar:"SEREMBAN",poskod:"70400",negeri:"NEGERI SEMBILAN",daerah:"SEREMBAN",parlimen:"SEREMBAN",tel:"0123456418",tl:"21/10/2001",emel:"hafiz.rosli@gmail.com",jan:"L",oku:"TIADA",
   b:{nama:"ROSLI BIN AHMAD",ic:"720511055123",tel:"0193344556"},i:{nama:"SALMAH BINTI ISMAIL",ic:"750302055448",tel:"0134455667"},tang:6,gaji:1800,yatim:false,bandarLuar:false,
   g:{BM:"A-",BI:"D",SEJ:"B",MAT:"B+",SN:"B",PI:"A",RBT:"A-"},pil:["DET","DKM","DPM"]}),
 A({ic:"080315101234",nama:"NUR AISYAH BINTI KAMAL",bandar:"KLANG",poskod:"41200",negeri:"SELANGOR",daerah:"KLANG",parlimen:"KLANG",tel:"0172233445",tl:"15/03/2008",emel:"aisyah.kamal@gmail.com",jan:"P",oku:"TIADA",
   b:{nama:"KAMAL BIN HASHIM",ic:"780910105511",tel:"0123344111"},i:{nama:"ROSNAH BINTI ALI",ic:"800101105522",tel:"0124455222"},tang:4,gaji:3200,
   g:{BM:"A",BI:"A-",SEJ:"A",MAT:"A",AM:"B+",FIZ:"B+",KIM:"A-",BIO:"A",PI:"A+"},pil:["DKA","DSK","DEE"]}),
 A({ic:"080722031189",nama:"MUHD AMIRUL HAKIM BIN YUSOF",bandar:"PASIR MAS",poskod:"17000",negeri:"KELANTAN",daerah:"PASIR MAS",parlimen:"PASIR MAS",tel:"0145566778",tl:"22/07/2008",emel:"amirulhakim08@gmail",jan:"L",oku:"TIADA",
   b:{nama:"",ic:"",tel:""},i:{nama:"ZAINAB BINTI MAT",ic:"820615035544",tel:"0145566778"},tang:7,gaji:0,yatim:true,bandarLuar:true,
   g:{BM:"B+",BI:"D",SEJ:"C+",MAT:"C",SN:"C+",PI:"B",RBT:"B+"},pil:["DKM","DET","DPM"]}),
 A({ic:"080102071246",nama:"TAN MEI LING",bandar:"BUKIT MERTAJAM",poskod:"14000",negeri:"PULAU PINANG",daerah:"SEBERANG PERAI TENGAH",parlimen:"BUKIT MERTAJAM",tel:"0164455889",tl:"02/01/2008",emel:"meiling.tan@gmail.com",jan:"P",oku:"TIADA",
   b:{nama:"TAN AH KOW",ic:"750820075533",tel:"0124411223"},i:{nama:"LIM SIEW HONG",ic:"780404075566",tel:"0124411224"},tang:3,gaji:52000,
   g:{BM:"B",BI:"A",SEJ:"B+",MAT:"A",AM:"A-",FIZ:"B",KIM:"B+",PI:"A-",PERN:"A"},pil:["DAK","DPM","DSK"]}),
 A({ic:"081130125567",nama:"MOHD SYAFIQ BIN JUNAIDI",bandar:"KENINGAU",poskod:"89007",negeri:"SABAH",daerah:"KENINGAU",parlimen:"KENINGAU",tel:"0198877665",tl:"30/11/2008",emel:"syafiq.j@yahoo.com",jan:"L",oku:"PENDENGARAN",
   b:{nama:"JUNAIDI BIN SAMAT",ic:"700707125599",tel:"0198877001"},i:{nama:"MARIAH BINTI AWANG",ic:"740909125577",tel:"0198877002"},tang:8,gaji:1200,bandarLuar:true,
   g:{BM:"A-",BI:"C+",SEJ:"B",MAT:"B",SN:"A-",PI:"A",RBT:"A"},pil:["DET","DKM","DSK"]}),
 A({ic:"080505081143",nama:"ARUN KUMAR A/L SELVAM",bandar:"IPOH",poskod:"30350",negeri:"PERAK",daerah:"KINTA",parlimen:"IPOH BARAT",tel:"0112345678",tl:"05/05/2008",emel:"arun.selvam@gmail.com",jan:"P",oku:"TIADA",
   b:{nama:"SELVAM A/L RAJU",ic:"990101085511",tel:"0125566771"},i:{nama:"KAMALA A/P MUNIANDY",ic:"790303085522",tel:"0125566772"},tang:5,gaji:2600,
   g:{BM:"B",BI:"B+",SEJ:"C",MAT:"B",SN:"B",PI:"B+",RBT:"C+"},pil:["DEE","DET","DKM"]}),
 A({ic:"080919141197",nama:"daniel lee wei jie",bandar:"CHERAS",poskod:"56000",negeri:"KUALA LUMPUR",daerah:"KUALA LUMPUR",parlimen:"CHERAS",tel:"0187654321",tl:"19/09/2008",emel:"daniel.lee@gmail.com",jan:"L",oku:"TIADA",
   b:{nama:"LEE CHONG WAH",ic:"760606145531",tel:"0187654321"},i:{nama:"WONG SIEW LAN",ic:"790808145542",tel:"0187654000"},tang:4,gaji:6800,
   g:{BM:"C+",BI:"A-",SEJ:"D",MAT:"B+",AM:"C",FIZ:"C+",KIM:"C",PI:"B"},pil:["DSK","DKA","DPM"]}),
 A({ic:"080228111128",nama:"SITI HAJAR BINTI ZAKARIA",bandar:"DUNGUN",poskod:"28000",negeri:"TERENGGANU",daerah:"DUNGUN",parlimen:"DUNGUN",tel:"0139988776",tl:"28/02/2008",emel:"sitihajar.z@gmail.com",jan:"P",oku:"TIADA",
   b:{nama:"ZAKARIA BIN OMAR",ic:"730505115577",tel:"0139988000"},i:{nama:"FATIMAH BINTI SULONG",ic:"760606115588",tel:"0139988001"},tang:6,gaji:2100,bandarLuar:true,
   g:{BM:"A",BI:"B",SEJ:"A-",MAT:"A-",SN:"A",PI:"A+",PERN:"A-",EKO:"B+"},pil:["DAK","DPM","DSK"]}),
 A({ic:"080315101234",nama:"NUR AISYAH BINTI KAMAL",bandar:"KLANG",poskod:"41200",negeri:"SELANGOR",daerah:"KLANG",parlimen:"KLANG",tel:"0172233445",tl:"15/03/2008",emel:"aisyah.kamal@gmail.com",jan:"P",oku:"TIADA",dupNote:true,
   b:{nama:"KAMAL BIN HASHIM",ic:"780910105511",tel:"0123344111"},i:{nama:"ROSNAH BINTI ALI",ic:"800101105522",tel:"0124455222"},tang:4,gaji:3200,
   g:{BM:"A",BI:"A-",SEJ:"A",MAT:"A",AM:"B+",FIZ:"B+",KIM:"A-",BIO:"A",PI:"A+"},pil:["DSK","DKA","DEE"]}),
 A({ic:"081010061176",nama:"FARAH NADIA BINTI AZMAN",bandar:"KUANTAN",poskod:"25200",negeri:"PAHANG",daerah:"KUANTAN",parlimen:"KUANTAN",tel:"0175544332",tl:"10/10/2008",emel:"farahnadia@gmail.com",jan:"P",oku:"FIZIKAL",
   b:{nama:"AZMAN BIN HUSIN",ic:"770202065533",tel:"0175544000"},i:{nama:"NORA BINTI SAAD",ic:"790909065544",tel:"0175544001"},tang:5,gaji:2900,
   g:{BM:"A-",BI:"B+",SEJ:"B+",MAT:"B",SN:"B+",PI:"A",PERN:"B+",EKO:"B"},pil:["DPM","DAK","DSK"]})
];
/* Kategori ikut dropdown "Kategori Kemasukan" e-Borang. jenis: g=gred, c=sijil+PNGK, s=SKM, x=APEL, o=OKU, m=Micro Credential */
var KAT={AA:["SPM","Lulusan Sijil Pelajaran Malaysia (SPM)","g"],AB:["Sijil Politeknik","Lulusan Sijil Politeknik","c"],AD:["Sijil KK","Lulusan Sijil Kolej Komuniti","c"],AR:["IKM/PERDA","Lulusan Institut Pertanian/IKM/PERDA","c"],AT:["SKM","Lulusan SKM (Tahap 2 @ Tahap 3)","s"],AQ:["SVM","Lulusan Sijil Vokasional Malaysia (SVM)","c"],AC:["OKU","Sijil Khas Kemahiran (OKU)","o"],PV:["PVMA","Lulusan Program Vokasional Menengah Atas (PVMA)","g"],AZ:["APEL","Lulusan APEL","x"],AI:["IGCSE","Lulusan IGCSE","g"],ZA:["Micro Credential","Permohonan Pensijilan Micro Credential (MC)","m"]};
var BID={elek:"⚡ Elektrik / Elektronik",mek:"⚙️ Mekanikal",it:"💻 Teknologi Maklumat",awam:"🏗️ Awam / Binaan",akaun:"📊 Akaun",niaga:"💼 Perniagaan",makan:"🍰 Makanan / Hospitaliti",tani:"🌾 Pertanian"};
APPS.forEach(function(a){a.kat=a.kat||"AA"});
function M(ic,nama,bandar,poskod,negeri,tel,emel,jan,kat,o){var a={ic:ic,nama:nama,bandar:bandar,poskod:poskod,negeri:negeri,daerah:bandar,parlimen:bandar,tel:tel,tl:"",emel:emel,jan:jan,oku:"TIADA",
  b:{nama:"BAPA (CONTOH)",ic:"",tel:""},i:{nama:"IBU (CONTOH)",ic:"",tel:""},tang:4,gaji:3000,kat:kat,pil:[]};for(var k in o)a[k]=o[k];var x=parseIC(ic);if(x&&!a.tl)a.tl=dmy(x.born);
  if(!a.b.ic)a.b.ic="720101"+ic.slice(6,8)+"5511";if(!a.i.ic)a.i.ic="750505"+ic.slice(6,8)+"5522";return a}
APPS.push(
 M("050612101155","AIMAN ZULKIFLI BIN RAHMAN","SHAH ALAM","40150","SELANGOR","0162233118","aiman.z@gmail.com","L","AB",{q:{pngk:3.42,bidang:"elek",inst:"Politeknik Banting"},pil:["DET","DEE","DSK"]}),
 M("040918031128","NUR IZZATI BINTI HASSAN","KOTA BHARU","15200","KELANTAN","0139911223","izzati.h@gmail.com","P","AD",{q:{pngk:1.86,bidang:"akaun",inst:"KK Pasir Mas"},pil:["DAK","DPM","DSK"],gaji:1500,tang:6,bandarLuar:true}),
 M("030407061167","MOHD FIRDAUS BIN ZAINAL","TEMERLOH","28000","PAHANG","0178822334","firdaus.z@gmail.com","L","AR",{q:{pngk:2.95,bidang:"mek",inst:"IKM Jasin"},pil:["DKM","DET","DKA"],bandarLuar:true}),
 M("000214081193","KHAIRUL ANUAR BIN ISMAIL","TAIPING","34000","PERAK","0195566442","khairul.anuar@gmail.com","L","AT",{q:{tahap:3,bidang:"elek"},pil:["DET","DEE","DKM"]}),
 M("010730141184","LIM WEI HAN","KEPONG","52100","KUALA LUMPUR","0113344552","weihan.lim@gmail.com","P","AT",{q:{tahap:2,bidang:"it"},pil:["DSK","DPM","DAK"]}),
 M("060505041176","SITI NURFARHANA BINTI OMAR","ALOR GAJAH","78000","MELAKA","0124455331","farhana.omar@gmail.com","P","AQ",{q:{pngk:3.71,bidang:"makan",inst:"KV Alor Gajah"},pil:["DPM","DAK","DSK"]}),
 M("070111121135","JUSTIN ANAK MAJANG","KENINGAU","89000","SABAH","0198811773","justin.majang@gmail.com","L","AC",{oku:"PEMBELAJARAN",q:{bidang:"makan"},pil:["SKB","SKJ"],gaji:900,tang:7,bandarLuar:true}),
 M("070823091146","NURUL HUDA BINTI SAID","KANGAR","01000","PERLIS","0145588221","nurulhuda.s@gmail.com","P","AC",{q:{bidang:"makan"},pil:["SKB"]}),
 M("080404051119","ADAM HAIKAL BIN FAUZI","SEREMBAN","70300","NEGERI SEMBILAN","0176655443","adam.haikal@gmail.com","L","PV",{g:{BM:"B+",BI:"C",SEJ:"B",MAT:"C+",SN:"B",PI:"A-",RBT:"A"},q:{bidang:"mek"},pil:["DKM","DET","DKA"]}),
 M("850726145533","ROSLAN BIN MANSOR","CHERAS","56100","KUALA LUMPUR","0123399881","roslan.mansor@gmail.com","L","AZ",{b:{nama:"MANSOR BIN DAUD",ic:"580101145511",tel:""},i:{nama:"HABSAH BINTI ALI",ic:"600505145522",tel:""},q:{exp:12,bidang:"awam"},pil:["DKA","DPM"],tang:5,gaji:4200}),
 M("070909101118","SOFEA BALQIS BINTI AMRAN","PETALING JAYA","46200","SELANGOR","0189977554","sofea.balqis@gmail.com","P","AZ",{q:{exp:1,bidang:"niaga"},pil:["DPM"]}),
 M("080616145542","CHLOE NG XIN YI","MONT KIARA","50480","KUALA LUMPUR","0167788990","chloe.ng@gmail.com","P","AI",{g:{BI:"A+",MAT:"A",AM:"A-",FIZ:"A",KIM:"B+",EKO:"A"},pil:["DSK","DAK","DEE"],gaji:15000,tang:3}),
 M("920315015517","FAZLI BIN OTHMAN","JOHOR BAHRU","81200","JOHOR","0127766551","fazli.othman@gmail.com","L","ZA",{q:{bidang:"it"},pil:["MC1","MC2"]})
);

/* ---------- Program (contoh syarat am, bukan syarat rasmi) ---------- */
var GP={"A+":18,"A":16,"A-":14,"B+":12,"B":10,"C+":8,"C":6,"D":4,"E":2,"G":0};
function cr(g){return!!g&&"A+ A A- B+ B C+ C".split(" ").indexOf(g)>=0}
function ps(g){return!!g&&g!="G"&&GP[g]!=null}
function P(k,n,ic,kamp,need,any,min,q){return{k:k,n:n,ic:ic,kamp:kamp,need:need,any:any,min:min||3,q:q}}
var PROG=[
 P("DET","Diploma Kejuruteraan Elektrik","⚡","Politeknik Port Dickson",["MAT"],["SN","FIZ","KIM","AM","RBT"],3,60),
 P("DKM","Diploma Kejuruteraan Mekanikal","⚙️","Politeknik Ungku Omar",["MAT"],["SN","FIZ","KIM","AM","RBT"],3,80),
 P("DEE","Diploma Kejuruteraan Elektronik","🔌","Politeknik Sultan Salahuddin Abdul Aziz Shah",["MAT"],["SN","FIZ","AM"],3,50),
 P("DSK","Diploma Teknologi Maklumat","💻","Politeknik Kota Bharu",["MAT"],["BI","SN","FIZ","AM","RBT"],3,70),
 P("DKA","Diploma Kejuruteraan Awam","🏗️","Politeknik Kuching Sarawak",["MAT"],["SN","FIZ","KIM","AM"],3,60),
 P("DAK","Diploma Akauntansi","📊","Politeknik Sultan Abdul Halim Mu'adzam Shah",["MAT"],["PERN","EKO","BI"],3,90),
 P("DPM","Diploma Pengurusan Perniagaan","💼","Politeknik Kuala Terengganu",[],["MAT","PERN","EKO","BI"],3,120)];
var PB2={DET:"elek",DKM:"mek",DEE:"elek",DSK:"it",DKA:"awam",DAK:"akaun",DPM:"niaga"};PROG.forEach(function(p){p.b=PB2[p.k]});
var OKUP=[{k:"SKB",n:"Sijil Kemahiran Khas Bakeri & Pastri",ic:"🍰",kamp:"KK Sungai Petani",b:"makan",q:20},{k:"SKJ",n:"Sijil Kemahiran Khas Jahitan",ic:"🧵",kamp:"KK Selayang",b:"niaga",q:15},{k:"SKH",n:"Sijil Kemahiran Khas Hortikultur",ic:"🌱",kamp:"KK Jempol",b:"tani",q:15},{k:"SKI",n:"Sijil Kemahiran Khas Penyelenggaraan Komputer",ic:"🖥️",kamp:"KK Kuantan",b:"it",q:15}];
var MCP=[{k:"MC1",n:"MC Analitik Data dengan Excel",ic:"📈",b:"it",h:40},{k:"MC2",n:"MC Keselamatan Siber Asas",ic:"🛡️",b:"it",h:40},{k:"MC3",n:"MC Pemasangan Solar PV",ic:"☀️",b:"elek",h:60},{k:"MC4",n:"MC Pemasaran Digital",ic:"📱",b:"niaga",h:30},{k:"MC5",n:"MC Kopi & Barista",ic:"☕",b:"makan",h:24},{k:"MC6",n:"MC Kimpalan Asas",ic:"🔥",b:"mek",h:60}];
var PM={};PROG.concat(OKUP,MCP).forEach(function(p){PM[p.k]=p});
var IGM={"A*":"A+","A":"A","B":"B+","C":"B","D":"C","E":"D","F":"E","G":"G"};
/* Padan ikut kategori. Pulangkan senarai {p,ok,near,miss,mer}. */
function eligAny(a,ov){
  var t=KAT[a.kat][2],q=ov||a.q||{},R;
  if(t=="g"){var g=ov&&ov.g||a.g||{};R=PROG.map(function(p){var r=elig(g,p);
      if(a.kat=="PV"&&q.bidang==p.b&&!r.ok&&r.near){r.ok=true;r.near=false;r.miss=[];r.bonus="Bonus PVMA: bidang sama"}
      if(a.kat=="PV"&&q.bidang==p.b)r.mer=Math.min(100,r.mer+5);
      if(a.kat=="AI"){r.miss=r.miss.filter(function(m){return!/BM dan Sejarah/.test(m)});r.ok=!r.miss.length;r.near=r.miss.length==1;r.note="IGCSE: perlu lulus BM dan Sejarah SPM secara berasingan"}
      return r})}
  else if(t=="c"){R=PROG.map(function(p){var same=q.bidang==p.b,okP=q.pngk>=2,miss=[];if(!okP)miss.push("PNGK minimum 2.00 (ada "+q.pngk.toFixed(2)+")");if(!same)miss.push("Sijil bidang lain ("+BID[q.bidang]+")");
      return{p:p,ok:!miss.length,near:miss.length==1&&(okP||same),miss:miss,mer:Math.round(Math.min(100,q.pngk/4*85+(same?15:0)))}})}
  else if(t=="s"){R=PROG.map(function(p){var same=q.bidang==p.b,miss=[];if(q.tahap<3)miss.push("Perlu SKM Tahap 3 (ada Tahap "+q.tahap+")");if(!same)miss.push("SKM bidang lain ("+BID[q.bidang]+")");
      return{p:p,ok:!miss.length,near:miss.length==1,miss:miss,mer:(q.tahap>=3?70:50)+(same?20:0)}})}
  else if(t=="x"){var x=parseIC(a.ic),age=x?x.age:0;R=PROG.map(function(p){var same=q.bidang==p.b,miss=[];if(age<20)miss.push("Umur minimum 20 (ada "+age+")");if(q.exp<2)miss.push("Pengalaman minimum 2 tahun (ada "+q.exp+")");if(!same)miss.push("Pengalaman bidang lain");
      return{p:p,ok:!miss.length,near:miss.length==1,miss:miss,mer:Math.min(100,50+q.exp*3+(same?20:0))}})}
  else if(t=="o"){var isO=a.oku!="TIADA";R=OKUP.map(function(p){var miss=[];if(!isO)miss.push("Status kecacatan dalam borang: TIADA");var same=q.bidang==p.b;
      return{p:p,ok:!miss.length,near:false,miss:miss,mer:same?95:75,fit:same}})}
  else{R=MCP.map(function(p){var same=q.bidang==p.b;return{p:p,ok:true,near:false,miss:[],mer:same?95:60+(hashS(p.k+a.ic)%20),fit:same}})}
  return R.sort(function(x,y){return(y.ok-x.ok)||(y.near-x.near)||(y.mer-x.mer)});
}
function hashS(s){var x=7;for(var i=0;i<s.length;i++)x=(x*31+s.charCodeAt(i))>>>0;return x}
function elig(g,p){
  var why=[],miss=[];
  if(!ps(g.BM)||!ps(g.SEJ)){miss.push("Lulus BM dan Sejarah");}
  var c=Object.keys(g).filter(function(s){return cr(g[s])}).length;
  p.need.forEach(function(s){if(!cr(g[s]))miss.push("Kredit "+SUBJ[s])});
  var anyOk=!p.any.length||p.any.some(function(s){return cr(g[s])});
  if(!anyOk)miss.push("Kredit 1 dari: "+p.any.map(function(s){return SUBJ[s]}).join(", "));
  if(c<p.min)miss.push("Minimum "+p.min+" kredit (ada "+c+")");
  var top=Object.keys(g).map(function(s){return GP[g[s]]||0}).sort(function(a,b){return b-a}).slice(0,6),mer=Math.round(top.reduce(function(a,b){return a+b},0)/108*90+(p.need.every(function(s){return cr(g[s])})?10:0));
  var near=miss.length==1&&!/BM dan Sejarah/.test(miss[0]);
  return{p:p,ok:!miss.length,near:near,miss:miss,mer:Math.min(100,mer),cr:c};
}

/* ---------- Pra-Tapis ---------- */
function pretap(a,all){
  var f=[],x=parseIC(a.ic);
  function add(lv,k,t,fix){f.push({lv:lv,k:k,t:t,fix:fix})}
  if(!x)add("red","MyKad","Format atau tarikh dalam MyKad tidak sah.","Sahkan No. MyKad");
  else{
    if(a.tl!=dmy(x.born))add("red","Tarikh lahir","Borang "+a.tl+", MyKad "+dmy(x.born)+".","Betulkan tarikh lahir");
    if(a.jan!=x.sex)add("red","Jantina","Borang "+(a.jan=="L"?"Lelaki":"Perempuan")+", MyKad "+(x.sex=="L"?"Lelaki":"Perempuan")+".","Betulkan jantina");
    if((a.kat=="AA"||a.kat=="PV")&&x.age>21)add("amber","Umur","Umur "+x.age+" tahun. Luar biasa untuk lepasan "+KAT[a.kat][0]+".",null);
    if(a.kat=="AZ"&&x.age<20)add("red","Syarat APEL","Umur "+x.age+". APEL perlukan umur 20 tahun ke atas.","Tukar kategori kemasukan");
  }
  var q=a.q||{},kt=KAT[a.kat]||KAT.AA;
  if(kt[2]=="c"){if(q.pngk>4)add("red","PNGK","PNGK "+q.pngk+" melebihi 4.00. Mungkin tersalah taip.","Betulkan PNGK");else if(q.pngk<2)add("amber","PNGK","PNGK "+q.pngk.toFixed(2)+" bawah minimum 2.00.",null)}
  if(a.kat=="AT"&&q.tahap<3)add("amber","Tahap SKM","SKM Tahap "+q.tahap+". Kebanyakan diploma perlukan Tahap 3.",null);
  if(a.kat=="AC"&&a.oku=="TIADA")add("red","Kategori OKU","Kategori Sijil Khas OKU tapi kecacatan anggota: TIADA.","Kemas kini status OKU atau tukar kategori");
  if(a.kat=="AZ"&&q.exp<2)add("amber","Pengalaman","Pengalaman kerja "+q.exp+" tahun. APEL biasanya perlukan 2 tahun ke atas.",null);
  if(a.kat=="AI"&&!(a.g&&a.g.BM&&a.g.SEJ))add("amber","BM & Sejarah","Calon IGCSE tiada rekod lulus BM dan Sejarah SPM.","Hantar slip BM dan Sejarah SPM");
  var ps1=posState(a.poskod);if(ps1&&ps1!=a.negeri)add("red","Poskod",a.poskod+" milik "+ps1+", bukan "+a.negeri+".","Betulkan poskod atau negeri");
  if(!/^01\d{8,9}$/.test(a.tel))add("red","Telefon","Format telefon tidak sah ("+a.tel+").","Betulkan no. telefon");
  if(!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(a.emel))add("red","Emel","Emel tidak lengkap ("+a.emel+").","Betulkan emel");
  if(a.nama!=a.nama.toUpperCase())add("amber","Nama","Nama bukan huruf besar seperti MyKad.","Tulis nama ikut MyKad");
  [["Bapa/Penjaga 1",a.b],["Ibu/Penjaga 2",a.i]].forEach(function(z){var p=z[1];if(!p.ic){if(!a.yatim)add("amber",z[0],"Maklumat kosong.","Lengkapkan maklumat "+z[0]);return}
    var px=parseIC(p.ic);if(!px){add("red",z[0],"MyKad penjaga tidak sah.","Sahkan MyKad "+z[0]);return}
    if(x&&px.born.getFullYear()-x.born.getFullYear()>-15)add("red",z[0],"Penjaga lahir "+px.born.getFullYear()+", hanya "+(x.born.getFullYear()-px.born.getFullYear())+" tahun lebih tua dari calon.","Sahkan MyKad "+z[0]);
    if(p.tel&&p.tel==a.tel)add("amber",z[0],"No. telefon sama dengan calon.",null)});
  if(a.gaji==0&&a.tang>=5)add("amber","Pendapatan","RM0 dengan "+a.tang+" tanggungan. Perlu pengesahan.","Hantar pengesahan pendapatan");
  if(a.gaji>30000)add("amber","Pendapatan",RM(a.gaji)+" sebulan. Mungkin tersalah taip (pendapatan setahun?).","Sahkan pendapatan sebulan");
  var dup=all.filter(function(o){return o!==a&&o.ic==a.ic});
  if(dup.length)add("red","Pendua","MyKad sama ada dalam "+(dup.length+1)+" permohonan.","Batal permohonan pendua");
  var lv=f.some(function(z){return z.lv=="red"})?"red":f.length?"amber":"green";
  return{a:a,f:f,lv:lv};
}

/* ---------- Keutamaan ---------- */
var B40=5250;
function prio(a,w){
  var per=a.gaji/Math.max(1,a.tang),s=0,why=[];
  if(a.gaji<=B40){s+=w.b40?35:0;why.push("B40 ("+RM(a.gaji)+")")}
  s+=w.per?Math.max(0,25-per/40):0;why.push("Per kapita "+RM(per));
  if(a.oku!="TIADA"){s+=w.oku?20:0;why.push("OKU "+a.oku.toLowerCase())}
  if(a.yatim){s+=w.yatim?15:0;why.push("Anak yatim")}
  if(a.bandarLuar){s+=w.luar?8:0;why.push("Luar bandar")}
  if(a.tang>=6){s+=w.per?5:0;why.push(a.tang+" tanggungan")}
  var bt=[];if(a.gaji<=B40)bt.push("Biasiswa / pinjaman B40");if(a.oku!="TIADA")bt.push("Elaun OKU JKM");if(a.yatim)bt.push("Bantuan zakat / anak yatim");if(per<300)bt.push("Kemudahan asrama percuma");
  return{a:a,s:Math.round(s),why:why,bt:bt,per:per};
}

/* ---------- UI ---------- */
var ST={kat:"all",tab:"tapis",lf:"all",sel:null,w:{b40:1,per:1,oku:1,yatim:1,luar:1},kic:"011021050975"};
var root;
function inKat(a){return ST.kat=="all"||a.kat==ST.kat}
function drawKat(){var el=E("am-kat");if(!el)return;var n=function(k){return APPS.filter(function(a){return k=="all"||a.kat==k}).length};
  el.innerHTML='<span>Kategori:</span>'+[["all","Semua"]].concat(Object.keys(KAT).map(function(k){return[k,KAT[k][0]]})).map(function(k){return'<button type="button" class="px-chip'+(ST.kat==k[0]?" on":"")+'" data-kat="'+k[0]+'" title="'+H(k[0]=="all"?"Semua kategori":KAT[k[0]][1])+'">'+H(k[1])+" ("+n(k[0])+")</button>"}).join("")}
function uniqApps(){var s={};return APPS.filter(function(a){if(s[a.ic])return false;s[a.ic]=1;return true})}
function think(el,steps,cb){el.innerHTML='<div class="px-think"><div class="px-think-h"><span class="px-pulse"></span>AI sedang menganalisis...</div><ul>'+steps.map(function(s){return"<li>"+H(s)+"</li>"}).join("")+"</ul></div>";
  if(reduced()){cb();return}var li=el.querySelectorAll("li"),i=0;(function st(){if(i>0)li[i-1].className="done";if(i>=li.length){setTimeout(cb,150);return}li[i].className="run";i++;setTimeout(st,220)})()}
function toast(t){var el=document.createElement("div");el.className="sp-toast";el.textContent=t;document.body.appendChild(el);setTimeout(function(){el.classList.add("out")},1800);setTimeout(function(){el.remove()},2300)}
function shell(){
  root.innerHTML='<div class="px-head"><div><span class="px-badge">Alat dalaman · Bahagian Ambilan · data contoh</span><h1>🗂️ Pembantu AI Ambilan</h1><p class="px-lead">Untuk staf yang semak permohonan e-Borang, semua 11 kategori kemasukan. AI tapis data salah, padankan kelayakan dengan program, dan susun calon yang perlu dibantu dahulu.</p></div><button type="button" class="px-demo-btn" data-act="demo">▶ Main demo</button></div>'+
  '<div class="sp-bar"><span class="sp-lock">🔒 Log masuk (tiruan): <b>Staf Ambilan · Sesi II 2026/2027</b></span><span class="px-demo">DATA DEMO · Tiada sambungan ke e-Borang</span></div><div class="sp-try am-kat" id="am-kat"></div>'+
  '<div class="sp-tabs" role="tablist"><button type="button" role="tab" data-tab="tapis">🔍 Pra-Tapis Permohonan</button><button type="button" role="tab" data-tab="padan">🎯 Padan Kelayakan</button><button type="button" role="tab" data-tab="utama">🤝 Senarai Keutamaan</button></div><div id="am-body"></div>';
  root.addEventListener("click",onClick);root.addEventListener("change",onChange);drawKat();tab(ST.tab);
}
function tab(t){ST.tab=t;[].forEach.call(root.querySelectorAll("[data-tab]"),function(b){b.setAttribute("aria-selected",b.getAttribute("data-tab")==t?"true":"false")});
  var body=E("am-body");
  if(t=="tapis"){think(body,["Baca "+APPS.filter(inKat).length+" permohonan ("+(ST.kat=="all"?"semua kategori":KAT[ST.kat][0])+")","Banding tarikh lahir dan jantina dengan MyKad","Semak poskod lawan negeri","Semak MyKad dan umur penjaga","Semak telefon, emel dan pendapatan","Semak syarat khas kategori (PNGK, SKM, APEL, OKU)","Kesan permohonan pendua"],drawTapis)}
  else if(t=="padan")drawPadan(true);
  else drawUtama();
}
var LV={red:["sp-red","Perlu dibetulkan"],amber:["sp-amber","Perlu semakan"],green:["sp-green","Bersih"]};
function vchip(lv){return'<span class="sp-v '+LV[lv][0]+'">'+LV[lv][1]+"</span>"}
function drawTapis(){
  var R=APPS.filter(inKat).map(function(a){return pretap(a,APPS)}),c={red:0,amber:0,green:0};R.forEach(function(r){c[r.lv]++});
  var sh=R.filter(function(r){return ST.lf=="all"||r.lv==ST.lf}),tot=R.reduce(function(n,r){return n+r.f.length},0);
  var h='<div class="sp-kpis">'+[["📥","Permohonan",R.length],["✅","Bersih",c.green],["⚠️","Perlu semakan",c.amber],["❌","Perlu dibetulkan",c.red],["🚩","Isu dijumpai",tot]].map(function(k){return'<div class="px-card sp-kpi"><span>'+k[0]+"</span><b>"+k[2]+"</b><small>"+k[1]+"</small></div>"}).join("")+"</div>"+
  '<div class="px-card sp-sum"><div class="sp-sum-top"><span class="px-ai">✨ Ringkasan AI</span></div><p>AI jumpa '+tot+" isu dalam "+R.length+" permohonan. "+c.red+" perlu dibetulkan oleh calon. Isu paling kerap: "+topIssue(R)+". Kira-kira "+Math.round(R.length*6)+" minit kerja semak manual dijimatkan.</p></div>"+
  '<div class="sp-try">'+[["all","Semua",R.length],["red","❌ Perlu dibetulkan",c.red],["amber","⚠️ Perlu semakan",c.amber],["green","✅ Bersih",c.green]].map(function(f){return'<button type="button" class="px-chip'+(ST.lf==f[0]?" on":"")+'" data-lf="'+f[0]+'">'+f[1]+" ("+f[2]+")</button>"}).join("")+"</div>"+
  '<div class="am-list">'+sh.map(function(r,i){var a=r.a,id=APPS.indexOf(a);return'<div class="px-card sp-app sp-b-'+r.lv+'" style="animation-delay:'+(i*.05).toFixed(2)+'s"><div class="sp-app-h"><div><span class="sp-no">'+maskIC(a.ic)+'</span><h4>'+H(a.nama)+'</h4><div class="sp-meta">📍 '+H(a.bandar)+", "+H(a.negeri)+" · 🎓 "+KAT[a.kat][0]+" · "+r.f.length+' isu</div></div><div class="sp-vbox">'+vchip(r.lv)+"</div></div>"+
    (r.f.length?'<ul class="sp-ck">'+r.f.map(function(z){return'<li class="'+(z.lv=="red"?"bad":"warn")+'"><b>'+(z.lv=="red"?"✕":"!")+"</b><span><strong>"+H(z.k)+"</strong> "+H(z.t)+"</span></li>"}).join("")+"</ul>":'<p class="sp-mut">Semua medan halaman 1 konsisten.</p>')+
    (r.f.some(function(z){return z.fix})?'<div class="sp-acts"><button type="button" class="sp-primary" data-act="notis" data-id="'+id+'">✉️ Jana notis pembetulan</button><button type="button" class="px-link" data-act="padan" data-ic="'+a.ic+'">🎯 Padan kelayakan</button></div><div id="am-n'+id+'"></div>':'<div class="sp-acts"><button type="button" class="px-link" data-act="padan" data-ic="'+a.ic+'">🎯 Padan kelayakan</button></div>')+"</div>"}).join("")+"</div>";
  E("am-body").innerHTML='<div class="sp-anim">'+h+"</div>";
}
function topIssue(R){var m={};R.forEach(function(r){r.f.forEach(function(z){m[z.k]=(m[z.k]||0)+1})});var k=Object.keys(m).sort(function(a,b){return m[b]-m[a]});return k.slice(0,2).map(function(x){return x.toLowerCase()+" ("+m[x]+")"}).join(" dan ")||"tiada"}
function notis(id){var r=pretap(APPS[id],APPS),a=r.a,fx=r.f.filter(function(z){return z.fix});
  var t=["Salam sejahtera "+a.nama+",","","Permohonan e-Borang PolyCC anda (Sesi II 2026/2027) perlu dibetulkan:",""].concat(fx.map(function(z,i){return(i+1)+". "+z.fix+": "+z.t})).concat(["","Sila log masuk e-Borang dan kemas kini sebelum 24/12/2026.","Bahagian Ambilan, JPPKK"]).join("\n");
  E("am-n"+id).innerHTML='<textarea class="sp-msg" rows="'+(fx.length+7)+'">'+H(t)+'</textarea><div class="sp-acts"><button type="button" class="px-link" data-act="copy">📋 Salin</button><span class="sp-mut">Draf AI. Semak sebelum hantar.</span></div>'}

var GR=["A+","A","A-","B+","B","C+","C","D","E","G","-"];
function drawPadan(anim){
  var list=uniqApps().filter(inKat);if(!list.length)list=uniqApps();
  var a=list.filter(function(x){return x.ic==ST.kic})[0]||list[0];ST.kic=a.ic;
  var t=KAT[a.kat][2];
  if(!ST.ov||ST.ov.ic!=a.ic)ST.ov={ic:a.ic,g:JSON.parse(JSON.stringify(a.g||{})),q:JSON.parse(JSON.stringify(a.q||{}))};
  var ov=ST.ov,g=ov.g,q=ov.q;
  var opts=list.map(function(x){return'<option value="'+x.ic+'"'+(x.ic==a.ic?" selected":"")+">"+maskIC(x.ic)+" · "+H(x.nama)+" · "+KAT[x.kat][0]+"</option>"}).join("");
  var bidSel=function(lab){return'<label class="am-f"><span>'+lab+'</span><select data-q="bidang">'+Object.keys(BID).map(function(k){return'<option value="'+k+'"'+(q.bidang==k?" selected":"")+">"+BID[k]+"</option>"}).join("")+"</select></label>"};
  var inp;
  if(t=="g")inp='<div><b class="sp-l">Keputusan '+(a.kat=="AI"?"IGCSE (setara gred SPM)":"SPM")+'</b> <span class="sp-mut">Tukar gred untuk cuba "kalau...".</span></div><div class="am-grades">'+Object.keys(SUBJ).map(function(s){return'<label><span>'+SUBJ[s]+'</span><select data-sub="'+s+'">'+GR.map(function(x){var v=g[s]||"-";return"<option"+(x==v?" selected":"")+">"+x+"</option>"}).join("")+"</select></label>"}).join("")+"</div>"+(a.kat=="PV"?'<div class="am-row">'+bidSel("Bidang PVMA")+"</div>":"");
  else if(t=="c")inp='<div class="am-row"><label class="am-f"><span>PNGK sijil</span><input type="number" step="0.01" min="0" max="4" data-q="pngk" value="'+q.pngk+'"></label>'+bidSel("Bidang sijil")+'<label class="am-f"><span>Institusi</span><b>'+H(q.inst||"-")+"</b></label></div>";
  else if(t=="s")inp='<div class="am-row"><label class="am-f"><span>Tahap SKM</span><select data-q="tahap">'+[2,3].map(function(n){return"<option"+(q.tahap==n?" selected":"")+">"+n+"</option>"}).join("")+"</select></label>"+bidSel("Bidang SKM")+"</div>";
  else if(t=="x")inp='<div class="am-row"><label class="am-f"><span>Pengalaman kerja (tahun)</span><input type="number" min="0" max="40" data-q="exp" value="'+q.exp+'"></label>'+bidSel("Bidang pengalaman")+'<label class="am-f"><span>Umur (dari MyKad)</span><b>'+(parseIC(a.ic)||{}).age+" tahun</b></label></div>";
  else inp='<div class="am-row">'+bidSel(t=="o"?"Minat kemahiran":"Minat bidang")+(t=="o"?'<label class="am-f"><span>Kecacatan (borang)</span><b>'+H(a.oku)+"</b></label>":"")+"</div>";
  E("am-body").innerHTML='<div class="px-form sp-form"><label class="sp-l" for="am-ic">Calon</label><select class="px-sel" id="am-ic">'+opts+'</select><div class="sp-mut">Kategori: <b>'+H(KAT[a.kat][1])+"</b></div>"+inp+'</div><div id="am-out"></div>';
  var out=E("am-out");
  var go=function(){
    var gg={};Object.keys(g).forEach(function(s){if(g[s]&&g[s]!="-")gg[s]=g[s]});
    var R=eligAny(a,{g:gg,pngk:+q.pngk,bidang:q.bidang,tahap:+q.tahap,exp:+q.exp,inst:q.inst});
    var ok=R.filter(function(r){return r.ok}),pil=a.pil.map(function(k,i){return{i:i+1,r:R.filter(function(z){return z.p.k==k})[0]}}).filter(function(x){return x.r});
    var bad=pil.filter(function(x){return!x.r.ok}),alt=ok.filter(function(r){return a.pil.indexOf(r.p.k)<0}).slice(0,2);
    var noun=t=="m"?"kursus MC":t=="o"?"program Sijil Khas":"program";
    var sum=ok.length+" dari "+R.length+" "+noun+" layak. "+(bad.length?"Pilihan "+bad.map(function(x){return x.i}).join(" dan ")+" tidak layak."+(alt.length?" Cadang ganti dengan "+alt.map(function(r){return r.p.n}).join(" atau ")+".":""):pil.length?"Semua pilihan calon layak.":"");
    if(t=="m")sum="Micro Credential terbuka kepada semua. AI susun ikut minat "+BID[q.bidang]+". Paling sesuai: "+R[0].p.n+".";
    var stat=t=="g"?Object.keys(gg).filter(function(s){return cr(gg[s])}).length+" kredit":t=="c"?"PNGK "+(+q.pngk).toFixed(2):t=="s"?"SKM Tahap "+q.tahap:t=="x"?q.exp+" tahun pengalaman":KAT[a.kat][0];
    var note=R[0]&&R[0].note?'<p class="sp-mut">ℹ️ '+H(R[0].note)+"</p>":"";
    out.innerHTML='<div class="sp-anim"><div class="px-card sp-sum" style="margin-top:16px"><div class="sp-sum-top"><span class="px-ai">✨ Ringkasan AI</span><span class="sp-stats">'+H(stat)+"</span></div><p>"+H(sum)+"</p>"+note+"</div>"+
    (pil.length&&t!="m"?'<div class="px-card"><h5 style="margin-top:0">📝 Pilihan calon dalam borang</h5><div class="am-pil">'+pil.map(function(x){return'<div class="am-pc '+(x.r.ok?"ok":x.r.near?"near":"no")+'"><small>Pilihan '+x.i+"</small><b>"+x.r.p.ic+" "+H(x.r.p.n)+"</b><span>"+(x.r.ok?"✓ Layak · padan "+x.r.mer+"%":x.r.near?"! Hampir: "+H(x.r.miss[0]):"✕ "+H(x.r.miss.join("; ")))+"</span></div>"}).join("")+"</div></div>":"")+
    '<div class="am-list">'+R.map(function(r,i){var c=r.ok?"green":r.near?"amber":"red";var meta=r.p.kamp?"🏫 "+H(r.p.kamp)+" · "+r.p.q+" tempat":"⏱️ "+r.p.h+" jam · dalam talian + amali";
      return'<div class="px-card sp-app sp-b-'+c+'" style="animation-delay:'+(i*.06).toFixed(2)+'s"><div class="sp-app-h"><div><h4>'+r.p.ic+" "+H(r.p.n)+'</h4><div class="sp-meta">'+meta+'</div></div><div class="sp-vbox"><span class="sp-v sp-'+c+'">'+(r.ok?(r.fit?"Sangat sesuai":"Layak"):r.near?"Hampir layak":"Tidak layak")+"</span><small>Padan "+r.mer+'%</small></div></div><div class="px-bar am-bar"><i style="width:'+r.mer+'%"></i></div>'+
      (r.miss.length?'<p class="sp-mut">Kurang: '+H(r.miss.join("; "))+"</p>":'<p class="sp-mut">'+(r.bonus?H(r.bonus):"Semua syarat am dipenuhi.")+"</p>")+"</div>"}).join("")+"</div>"+
    '<p class="sp-mut">Syarat ialah contoh ringkas, bukan syarat rasmi JPPKK.</p></div>'};
  if(anim)think(out,["Baca kategori: "+KAT[a.kat][0],t=="g"?"Kira kredit dan merit":t=="c"?"Baca PNGK dan bidang sijil":t=="s"?"Baca tahap dan bidang SKM":t=="x"?"Nilai umur dan pengalaman kerja":"Baca minat calon","Banding dengan syarat setiap program","Semak pilihan dalam borang"],go);else go();
}
function drawUtama(){
  var w=ST.w,R=uniqApps().filter(inKat).map(function(a){return prio(a,w)}).sort(function(x,y){return y.s-x.s}),mx=Math.max.apply(0,R.map(function(r){return r.s}))||1;
  var b40=R.filter(function(r){return r.a.gaji<=B40}).length,oku=R.filter(function(r){return r.a.oku!="TIADA"}).length;
  var h='<div class="sp-kpis">'+[["👥","Calon unik",R.length],["🏠","B40",b40],["♿","OKU",oku],["🎗️","Anak yatim",R.filter(function(r){return r.a.yatim}).length],["🌾","Luar bandar",R.filter(function(r){return r.a.bandarLuar}).length]].map(function(k){return'<div class="px-card sp-kpi"><span>'+k[0]+"</span><b>"+k[2]+"</b><small>"+k[1]+"</small></div>"}).join("")+"</div>"+
  '<div class="px-card"><b class="sp-l">Faktor keutamaan</b> <span class="sp-mut">Tekan untuk hidup / matikan. Senarai disusun semula serta-merta.</span><div class="sp-try" style="margin-top:8px">'+[["b40","🏠 B40"],["per","👪 Pendapatan per kapita"],["oku","♿ OKU"],["yatim","🎗️ Anak yatim"],["luar","🌾 Luar bandar"]].map(function(f){return'<button type="button" class="px-chip'+(w[f[0]]?" on":"")+'" data-w="'+f[0]+'">'+f[1]+"</button>"}).join("")+"</div></div>"+
  '<div class="px-card sp-sum"><div class="sp-sum-top"><span class="px-ai">✨ Ringkasan AI</span></div><p>'+H(R[0].a.nama)+" paling perlu dibantu: "+H(R[0].why.join(", "))+". "+b40+" calon B40 dan "+oku+" calon OKU. Cadang semak tawaran asrama dan bantuan untuk 3 teratas dahulu.</p></div>"+
  '<div class="sp-tw"><table class="sp-tbl"><thead><tr><th>#</th><th>Calon</th><th>Skor</th><th>Sebab</th><th>Cadangan bantuan</th></tr></thead><tbody>'+R.map(function(r,i){return"<tr><td><b>"+(i+1)+"</b></td><td>"+H(r.a.nama)+'<br><small class="sp-mono sp-mut">'+maskIC(r.a.ic)+" · "+KAT[r.a.kat][0]+" · "+H(r.a.negeri)+'</small></td><td style="min-width:120px"><b>'+r.s+'</b><div class="px-bar am-bar"><i style="width:'+Math.round(r.s/mx*100)+'%"></i></div></td><td>'+r.why.map(function(x){return'<span class="am-tag">'+H(x)+"</span>"}).join("")+"</td><td>"+(r.bt.length?r.bt.map(function(x){return"• "+H(x)}).join("<br>"):'<span class="sp-mut">Tiada</span>')+"</td></tr>"}).join("")+"</tbody></table></div>"+
  '<div class="sp-acts"><button type="button" class="sp-primary" data-act="export">⬇️ Muat turun CSV</button><span class="sp-mut">Had B40 contoh: '+RM(B40)+" sebulan. Nama bantuan ialah contoh.</span></div>";
  E("am-body").innerHTML=h;
}
function csv(){var R=uniqApps().map(function(a){return prio(a,ST.w)}).sort(function(x,y){return y.s-x.s});
  var L=[["Kedudukan","Nama","MyKad","Negeri","Skor","Sebab","Bantuan"]].concat(R.map(function(r,i){return[i+1,r.a.nama,maskIC(r.a.ic),r.a.negeri,r.s,r.why.join("; "),r.bt.join("; ")]}));
  var t=L.map(function(r){return r.map(function(c){return'"'+String(c).replace(/"/g,'""')+'"'}).join(",")}).join("\r\n"),u=URL.createObjectURL(new Blob(["\ufeff"+t],{type:"text/csv"})),l=document.createElement("a");l.href=u;l.download="senarai-keutamaan-demo.csv";document.body.appendChild(l);l.click();l.remove();toast("CSV dimuat turun")}
function onClick(e){var b=e.target.closest("button");if(!b||!root.contains(b))return;var a=b.getAttribute("data-act");
  if(b.hasAttribute("data-tab"))return tab(b.getAttribute("data-tab"));
  if(b.hasAttribute("data-lf")){ST.lf=b.getAttribute("data-lf");return drawTapis()}
  if(b.hasAttribute("data-kat")){ST.kat=b.getAttribute("data-kat");ST.ov=null;drawKat();if(ST.tab=="tapis")drawTapis();else if(ST.tab=="padan")drawPadan(true);else drawUtama();return}
  if(b.hasAttribute("data-w")){var k=b.getAttribute("data-w");ST.w[k]=ST.w[k]?0:1;return drawUtama()}
  if(a=="notis")notis(+b.getAttribute("data-id"));
  else if(a=="padan"){ST.kic=b.getAttribute("data-ic");ST.ov=null;ST.tab="padan";[].forEach.call(root.querySelectorAll("[data-tab]"),function(x){x.setAttribute("aria-selected",x.getAttribute("data-tab")=="padan"?"true":"false")});drawPadan(true);window.scrollTo({top:root.offsetTop-20,behavior:reduced()?"auto":"smooth"})}
  else if(a=="copy"){var t=b.closest("div").previousElementSibling;t.select();try{navigator.clipboard.writeText(t.value)}catch(_){document.execCommand("copy")}toast("Draf disalin")}
  else if(a=="export")csv();
  else if(a=="demo"){ST.kat="all";drawKat();ST.kic="011021050975";ST.ov=null;tab("padan")}
}
function onChange(e){var t=e.target;if(t.id=="am-ic"){ST.kic=t.value;ST.ov=null;drawPadan(true)}else if(t.hasAttribute("data-sub")||t.hasAttribute("data-q")){if(t.hasAttribute("data-sub"))ST.ov.g[t.getAttribute("data-sub")]=t.value;else ST.ov.q[t.getAttribute("data-q")]=t.value;var y=window.scrollY;drawPadan(false);window.scrollTo(0,y)}}
function init(){root=E("am-root");if(!root)return;var m=location.search.match(/[?&]tab=(tapis|padan|utama)/);if(m)ST.tab=m[1];shell()}
if(document.readyState=="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();
