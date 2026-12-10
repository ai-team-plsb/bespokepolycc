/* Semak Permohonan PSH (alat dalaman staf) - prototaip statik.
   Semua data ialah contoh. Tiada sambungan ke ePSH. Mount: <section id="sp-root">. */
(function(){
"use strict";
var TODAY=new Date(2026,11,10);
function E(i){return document.getElementById(i)}
function H(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function hash(s){var x=7;for(var i=0;i<s.length;i++)x=(x*31+s.charCodeAt(i))>>>0;return x}
function rnd(seed){var s=seed>>>0||1;return function(){s=(s*1664525+1013904223)>>>0;return s/4294967296}}
function reduced(){return!!(window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches)}
var MON=["Jan","Feb","Mac","Apr","Mei","Jun","Jul","Ogo","Sep","Okt","Nov","Dis"];
function fd(d){return d.getDate()+" "+MON[d.getMonth()]+" "+d.getFullYear()}
function addDays(d,n){var x=new Date(d);x.setDate(x.getDate()+n);return x}
function fmtIC(ic){return ic.slice(0,6)+"-"+ic.slice(6,8)+"-"+ic.slice(8)}
function maskIC(ic){return ic.slice(0,6)+"-"+ic.slice(6,8)+"-••"+ic.slice(10)}

/* ---------- MyKad ---------- */
var PB={"01":"Johor","21":"Johor","22":"Johor","23":"Johor","24":"Johor","02":"Kedah","25":"Kedah","26":"Kedah","27":"Kedah","03":"Kelantan","28":"Kelantan","29":"Kelantan","04":"Melaka","30":"Melaka","05":"Negeri Sembilan","31":"Negeri Sembilan","59":"Negeri Sembilan","06":"Pahang","32":"Pahang","33":"Pahang","07":"Pulau Pinang","34":"Pulau Pinang","35":"Pulau Pinang","08":"Perak","36":"Perak","37":"Perak","38":"Perak","39":"Perak","09":"Perlis","40":"Perlis","10":"Selangor","41":"Selangor","42":"Selangor","43":"Selangor","44":"Selangor","11":"Terengganu","45":"Terengganu","46":"Terengganu","12":"Sabah","47":"Sabah","48":"Sabah","49":"Sabah","13":"Sarawak","50":"Sarawak","51":"Sarawak","52":"Sarawak","53":"Sarawak","14":"W.P. Kuala Lumpur","54":"W.P. Kuala Lumpur","55":"W.P. Kuala Lumpur","56":"W.P. Kuala Lumpur","57":"W.P. Kuala Lumpur","15":"W.P. Labuan","58":"W.P. Labuan","16":"W.P. Putrajaya"};
function parseIC(raw){
  var ic=String(raw||"").replace(/\D/g,"");
  if(ic.length!=12)return{err:"MyKad mesti 12 digit. Anda masukkan "+ic.length+" digit."};
  var yy=+ic.slice(0,2),mm=+ic.slice(2,4),dd=+ic.slice(4,6),y=yy<=26?2000+yy:1900+yy;
  var b=new Date(y,mm-1,dd);
  if(b.getFullYear()!=y||b.getMonth()!=mm-1||b.getDate()!=dd)return{err:"6 digit pertama bukan tarikh lahir yang sah ("+ic.slice(0,6)+")."};
  if(b>TODAY)return{err:"Tarikh lahir ("+fd(b)+") selepas hari ini."};
  var st=PB[ic.slice(6,8)],age=TODAY.getFullYear()-y-((TODAY.getMonth()<mm-1||(TODAY.getMonth()==mm-1&&TODAY.getDate()<dd))?1:0);
  return{ic:ic,born:b,age:age,state:st||"Luar negara / lain-lain",sex:(+ic.slice(11))%2?"Lelaki":"Perempuan",pbOk:!!st};
}

/* ---------- Data contoh ---------- */
function K(id,n,days,fee,min,docs,ic){return{id:id,n:n,days:days,fee:fee,min:min,docs:docs,ic:ic}}
var COURSES=[
  K("ELE","Pendawaian Elektrik Satu Fasa",5,150,18,["ic","spm"],"⚡"),
  K("BAR","Barista & Seni Latte",3,250,16,["ic"],"☕"),
  K("JHT","Jahitan Asas",5,120,16,["ic"],"🧵"),
  K("KIM","Kimpalan Arka (SMAW)",10,300,18,["ic","sihat"],"🔥"),
  K("AIR","Pemasangan Penghawa Dingin",5,280,18,["ic","spm"],"❄️"),
  K("DIG","Asas Pemasaran Digital",3,100,18,["ic"],"📱"),
  K("PAS","Kek & Pastri",4,200,16,["ic"],"🎂"),
  K("MOT","Penyelenggaraan Motosikal",5,180,16,["ic"],"🏍️")];
var CM={};COURSES.forEach(function(c){CM[c.id]=c});
var DOCN={ic:"Salinan MyKad",spm:"Sijil SPM / setara",sihat:"Pengesahan kesihatan",foto:"Gambar pasport"};
var CAMPUS={"Negeri Sembilan":["KK Jelebu","KK Port Dickson","KK Rembau"],"Selangor":["KK Selayang","KK Hulu Selangor"],"W.P. Kuala Lumpur":["KK Selayang"],"Johor":["KK Segamat","KK Bandar Penawar"],"Pahang":["KK Kuantan","KK Bentong"],"Pulau Pinang":["KK Bayan Baru"],"Kelantan":["KK Kota Bharu"],"Perak":["KK Gerik","KK Teluk Intan"],"Kedah":["KK Bandar Baharu"],"Melaka":["KK Masjid Tanah"],"Terengganu":["KK Kuala Terengganu"],"Sabah":["KK Tawau"],"Sarawak":["KK Miri"]};
var NM={L:["Muhammad Hafiz","Ahmad Faris","Amirul Hakim","Daniel Lee","Arun Kumar","Mohd Syafiq","Haziq Irfan","Wong Kah Wai"],P:["Nur Aisyah","Siti Hajar","Nurul Izzah","Tan Mei Ling","Priya Devi","Farah Nadia","Aina Sofea","Lim Hui Min"]};
var BIN={L:" bin ",P:" binti "},AY=["Rosli","Kamal","Ismail","Hashim","Yusof","Zakaria"];

function A(no,c,camp,start,docs,fill,quota,src){return{no:no,c:CM[c],camp:camp,start:start,docs:docs,fill:fill,quota:quota,src:src||"Portal ePSH"}}
var FIXED={"011021050975":{name:"Muhammad Hafiz bin Rosli",phone:"012-3•••• 418",mail:"hafiz.r•••@gmail.com",addr:"Taman Rasah Jaya, Seremban",
  hist:[{c:"Kimpalan Arka (SMAW)",camp:"KK Jelebu",y:"Mac 2025",att:100,ok:true}],
  apps:[A("PSH-2026-04817","ELE","KK Jelebu",new Date(2027,0,11),["ic","foto"],14,20),
        A("PSH-2026-04822","ELE","KK Port Dickson",new Date(2027,0,11),["ic","foto","spm"],9,20),
        A("PSH-2026-04830","BAR","KK Jelebu",new Date(2027,0,13),["ic","foto"],20,20,"Kaunter")]}};

function genProfile(p){
  if(FIXED[p.ic])return FIXED[p.ic];
  var r=rnd(hash(p.ic)),g=p.sex=="Lelaki"?"L":"P",pick=function(a){return a[Math.floor(r()*a.length)]};
  var first=pick(NM[g]),name=/Lee|Kumar|Wong|Tan|Priya|Lim/.test(first)?first:first+BIN[g]+pick(AY);
  var camps=CAMPUS[p.state]||["KK Selayang","KK Kuantan"],n=1+Math.floor(r()*3),apps=[],used={};
  var base=new Date(2027,0,4+Math.floor(r()*30));
  for(var i=0;i<n;i++){
    var c=pick(COURSES);if(i==1&&r()<.35)c=apps[0].c;
    var docs=["foto"];c.docs.forEach(function(d){if(r()>.25)docs.push(d)});
    var q=[15,20,25][Math.floor(r()*3)],f=Math.min(q,Math.floor(r()*(q+3)));
    apps.push(A("PSH-2026-0"+(4000+(hash(p.ic+i)%900)),c.id,pick(camps),addDays(base,i==0?0:Math.floor(r()*12)),docs,f,q,r()<.7?"Portal ePSH":"Kaunter"));
  }
  var hist=r()<.55?[{c:pick(COURSES).n,camp:camps[0],y:"2025",att:r()<.75?100:40,ok:true}]:[];
  if(hist[0]&&hist[0].att<60)hist[0].ok=false;
  return{name:name,phone:"01"+Math.floor(r()*9)+"-•••• "+(100+Math.floor(r()*899)),mail:name.split(" ")[0].toLowerCase()+"•••@gmail.com",addr:camps[0].replace("KK ","")+", "+p.state,hist:hist,apps:apps};
}

/* ---------- Enjin semakan ---------- */
function overlap(a,b){var ae=addDays(a.start,a.c.days-1),be=addDays(b.start,b.c.days-1);return a.start<=be&&b.start<=ae}
function check(p,prof){
  return prof.apps.map(function(a,i){
    var ck=[],flags=[];
    ck.push({k:"Format MyKad",ok:p.pbOk,t:p.pbOk?"Sah. Lahir "+fd(p.born)+", "+p.state+".":"Kod negeri tidak dikenali. Sahkan dengan dokumen asal."});
    var ageOk=p.age>=a.c.min;
    ck.push({k:"Syarat umur",ok:ageOk,t:"Umur "+p.age+" tahun. Minimum "+a.c.min+" tahun."});
    if(!ageOk)flags.push("umur");
    var miss=a.c.docs.concat(["foto"]).filter(function(d){return a.docs.indexOf(d)<0});
    ck.push({k:"Dokumen",ok:!miss.length,t:miss.length?"Tiada: "+miss.map(function(d){return DOCN[d]}).join(", ")+".":"Lengkap ("+a.docs.length+" fail)."});
    if(miss.length)flags.push("dok");
    var dup=prof.apps.filter(function(b,j){return j!=i&&b.c.id==a.c.id});
    var dupFirst=dup.length&&prof.apps.indexOf(dup[0])<i;
    ck.push({k:"Permohonan berganda",ok:!dup.length,warn:dup.length&&!dupFirst,t:dup.length?"Kursus sama di "+dup.map(function(b){return b.camp+" ("+b.no+")"}).join(", ")+".":"Tiada."});
    if(dup.length)flags.push(dupFirst?"dup":"dup0");
    var clash=prof.apps.filter(function(b,j){return j!=i&&b.c.id!=a.c.id&&overlap(a,b)});
    ck.push({k:"Jadual bertindih",ok:!clash.length,warn:!!clash.length,t:clash.length?"Bertindih dengan "+clash.map(function(b){return b.c.n+" ("+fd(b.start)+")"}).join(", ")+".":"Tiada."});
    if(clash.length)flags.push("clash");
    var full=a.fill>=a.quota;
    ck.push({k:"Kuota kelas",ok:!full,warn:full,t:a.fill+"/"+a.quota+" tempat diisi."+(full?" Kelas penuh.":"")});
    if(full)flags.push("full");
    var h=prof.hist[0];
    if(h)ck.push({k:"Sejarah kursus",ok:h.ok,warn:!h.ok,t:h.c+", "+h.camp+" ("+h.y+"). Kehadiran "+h.att+"%."});
    var v;
    if(flags.indexOf("umur")>=0)v={c:"red",l:"Tolak",why:"Tidak cukup umur untuk kursus ini.",act:"tolak"};
    else if(flags.indexOf("dup")>=0)v={c:"red",l:"Cadang batal",why:"Pendua kepada permohonan "+dup[0].no+".",act:"batal"};
    else if(flags.indexOf("dok")>=0)v={c:"amber",l:"Minta dokumen",why:"Dokumen wajib belum dihantar.",act:"dok"};
    else if(flags.indexOf("clash")>=0)v={c:"amber",l:"Semak jadual",why:"Pemohon tak boleh hadir dua kursus serentak.",act:"jadual"};
    else if(flags.indexOf("full")>=0)v={c:"amber",l:"Senarai menunggu",why:"Kelas penuh. Masukkan ke senarai menunggu.",act:"tunggu"};
    else v={c:"green",l:"Sedia lulus",why:flags.indexOf("dup0")>=0?"Semua syarat lulus. Permohonan lain ialah pendua.":"Semua syarat lulus.",act:"lulus"};
    var bad=ck.filter(function(x){return!x.ok}).length;
    return{a:a,ck:ck,v:v,flags:flags,conf:Math.max(72,97-bad*6-(hash(a.no)%5))};
  });
}

/* ---------- Paparan ---------- */
var ST={tab:"semak",res:null,p:null,prof:null,done:{},log:[],qf:"all"};
var root;
function shell(){
  root.innerHTML='<div class="px-head"><div><span class="px-badge">Alat dalaman · Staf PSH Kolej Komuniti · data contoh</span><h1>🔍 Semak Permohonan</h1><p class="px-lead">Masukkan MyKad pemohon. AI semak umur, dokumen, permohonan berganda, jadual bertindih dan kuota kelas, kemudian beri cadangan tindakan.</p></div><button type="button" class="px-demo-btn" data-act="demo">▶ Main demo</button></div>'+
  '<div class="sp-bar"><span class="sp-lock">🔒 Log masuk (tiruan): <b>'+fmtIC(ST.me)+' · Pegawai PSH, KK Jelebu</b> <button type="button" class="px-link" data-act="out">Log keluar</button></span><span class="px-demo">DATA DEMO · Tiada sambungan ke ePSH</span></div>'+
  '<div class="sp-tabs" role="tablist"><button type="button" role="tab" data-tab="semak">🔍 Semak MyKad</button><button type="button" role="tab" data-tab="queue">📋 Baris Gilir Hari Ini <i id="sp-qn"></i></button></div>'+
  '<div id="sp-body"></div>';
  root.addEventListener("click",onClick);
  root.addEventListener("keydown",function(e){if(e.target.id=="sp-ic"&&e.key=="Enter"){e.preventDefault();run()}});
  root.addEventListener("input",function(e){if(e.target.id=="sp-ic"){var d=e.target.value.replace(/\D/g,"").slice(0,12),o=d.slice(0,6)+(d.length>6?"-"+d.slice(6,8):"")+(d.length>8?"-"+d.slice(8):"");e.target.value=o}});
  tab(ST.tab);
}
function tab(t){ST.tab=t;[].forEach.call(root.querySelectorAll("[data-tab]"),function(b){b.setAttribute("aria-selected",b.getAttribute("data-tab")==t?"true":"false")});
  var q=queue();E("sp-qn").textContent=q.length;
  if(t=="semak")drawSemak();else drawQueue(q)}
function drawSemak(){
  E("sp-body").innerHTML='<div class="px-form sp-form"><label class="sp-l" for="sp-ic">No. MyKad pemohon</label>'+
  '<div class="sp-in"><span class="sp-ico">🪪</span><input id="sp-ic" inputmode="numeric" autocomplete="off" placeholder="contoh: 011021-05-0975" value="'+(ST.p?fmtIC(ST.p.ic):"")+'"><button type="button" class="px-go" data-act="run">Semak dengan AI</button></div>'+
  '<div class="sp-try"><span>Cuba:</span><button type="button" class="px-chip" data-ic="011021050975">🎲 011021-05-0975</button><button type="button" class="px-chip" data-ic="120305101234">Bawah umur</button><button type="button" class="px-chip" data-ic="980231051111">MyKad tak sah</button></div></div><div id="sp-out"></div>';
  if(ST.res)drawResult(false);
}
function think(steps,cb){
  var out=E("sp-out");out.innerHTML='<div class="px-think"><div class="px-think-h"><span class="px-pulse"></span>AI sedang menyemak permohonan...</div><ul>'+steps.map(function(s){return"<li>"+H(s)+"</li>"}).join("")+"</ul></div>";
  if(reduced()){cb();return}
  var li=out.querySelectorAll("li"),i=0;
  (function step(){if(i>0)li[i-1].className="done";if(i>=li.length){setTimeout(cb,200);return}li[i].className="run";i++;setTimeout(step,260)})();
}
function run(ic){
  var el=E("sp-ic");if(ic&&el)el.value=fmtIC(ic);
  var p=parseIC(el?el.value:ic);
  if(p.err){ST.res=null;ST.p=null;E("sp-out").innerHTML='<div class="px-card sp-err"><h4>⚠️ MyKad tidak sah</h4><p>'+H(p.err)+'</p><p class="sp-mut">Format: YYMMDD-PB-###G. Contoh: 011021-05-0975.</p></div>';return}
  var prof=genProfile(p);ST.p=p;ST.prof=prof;
  think(["Sahkan format dan tarikh lahir MyKad","Cari profil pemohon","Tarik "+prof.apps.length+" permohonan aktif","Semak syarat umur dan dokumen","Kesan permohonan berganda dan jadual bertindih","Semak kuota kelas dan sejarah kursus","Susun cadangan tindakan"],function(){ST.res=check(p,prof);drawResult(true)});
}
function chip(v){return'<span class="sp-v sp-'+v.c+'">'+H(v.l)+'</span>'}
function drawResult(anim){
  var p=ST.p,prof=ST.prof,res=ST.res,cnt={green:0,amber:0,red:0};
  res.forEach(function(r){cnt[ST.done[r.a.no]?"green":r.v.c]+=0;cnt[r.v.c]++});
  var sum="AI semak "+res.length+" permohonan untuk "+prof.name.split(" ")[0]+". ";
  var parts=res.map(function(r){return r.a.c.n+" di "+r.a.camp+": "+r.v.l.toLowerCase()+"."});
  sum+=parts.join(" ");
  var h='<div class="sp-grid'+(anim?" sp-anim":"")+'">'+
  '<div class="px-card sp-prof"><div class="sp-av">'+(p.sex=="Lelaki"?"👨":"👩")+'</div><h4>'+H(prof.name)+' <small>(nama contoh)</small></h4><div class="sp-ic">'+fmtIC(p.ic)+'</div>'+
  '<dl><dt>Tarikh lahir</dt><dd>'+fd(p.born)+'</dd><dt>Umur</dt><dd>'+p.age+' tahun</dd><dt>Negeri lahir</dt><dd>'+H(p.state)+'</dd><dt>Jantina</dt><dd>'+p.sex+'</dd><dt>Telefon</dt><dd>'+H(prof.phone)+'</dd><dt>Emel</dt><dd>'+H(prof.mail)+'</dd><dt>Alamat</dt><dd>'+H(prof.addr)+'</dd></dl>'+
  '<p class="sp-mut">Umur, negeri dan jantina dibaca terus dari nombor MyKad.</p>'+
  (prof.hist.length?'<h5>Sejarah kursus</h5>'+prof.hist.map(function(x){return'<div class="sp-hist">'+(x.ok?"✅":"⚠️")+" "+H(x.c)+"<br><small>"+H(x.camp)+" · "+x.y+" · hadir "+x.att+"%</small></div>"}).join(""):'<h5>Sejarah kursus</h5><p class="sp-mut">Pemohon baru.</p>')+'</div>'+
  '<div class="sp-main"><div class="px-card sp-sum"><div class="sp-sum-top"><span class="px-ai">✨ Ringkasan AI</span><span class="sp-stats"><b class="sp-green">'+cnt.green+'</b> sedia <b class="sp-amber">'+cnt.amber+'</b> perlu tindakan <b class="sp-red">'+cnt.red+'</b> tolak/batal</span></div><p>'+H(sum)+'</p></div>'+
  res.map(function(r,i){var a=r.a,d=ST.done[a.no];return'<div class="px-card sp-app sp-b-'+(d?"done":r.v.c)+'" style="animation-delay:'+(i*.1+.1).toFixed(2)+'s">'+
    '<div class="sp-app-h"><div><span class="sp-no">'+a.no+'</span> <span class="sp-src">'+H(a.src)+'</span><h4>'+a.c.ic+" "+H(a.c.n)+'</h4><div class="sp-meta">📍 '+H(a.camp)+' · 📅 '+fd(a.start)+' – '+fd(addDays(a.start,a.c.days-1))+' · 💵 RM'+a.c.fee+'</div></div>'+
    '<div class="sp-vbox">'+(d?'<span class="sp-v sp-done">✓ '+H(d)+'</span>':chip(r.v))+'<small>Keyakinan AI '+r.conf+'%</small></div></div>'+
    '<ul class="sp-ck">'+r.ck.map(function(c){return'<li class="'+(c.ok?"ok":c.warn?"warn":"bad")+'"><b>'+(c.ok?"✓":c.warn?"!":"✕")+'</b><span><strong>'+H(c.k)+'</strong> '+H(c.t)+'</span></li>'}).join("")+'</ul>'+
    '<div class="sp-why">💡 <b>Cadangan AI:</b> '+H(r.v.why)+'</div>'+
    (d?'':'<div class="sp-acts">'+acts(r,i)+'</div>')+'</div>'}).join("")+
  '<div class="px-card"><h5 style="margin-top:0">✉️ Draf notis kepada pemohon</h5><textarea class="sp-msg" id="sp-msg" rows="7">'+H(draft())+'</textarea><div class="sp-acts"><button type="button" class="px-link" data-act="copy">📋 Salin</button><span class="sp-mut">AI tulis draf ikut cadangan di atas. Semak sebelum hantar.</span></div></div>'+
  (ST.log.length?'<div class="px-card"><h5 style="margin-top:0">🧾 Log tindakan</h5><ul class="sp-log">'+ST.log.map(function(l){return"<li>"+H(l)+"</li>"}).join("")+"</ul></div>":"")+
  '</div></div>';
  E("sp-out").innerHTML=h;
}
function acts(r,i){var m={lulus:[["lulus","✅ Luluskan"]],dok:[["dok","📎 Minta dokumen"],["lulus","Lulus bersyarat"]],batal:[["batal","🗑️ Batal pendua"]],jadual:[["jadual","📅 Tawar tarikh lain"],["lulus","Luluskan juga"]],tunggu:[["tunggu","⏳ Masuk senarai menunggu"]],tolak:[["tolak","❌ Tolak"]]}[r.v.act];
  return m.map(function(x,j){return'<button type="button" class="'+(j?"px-link":"sp-primary")+'" data-act="do" data-i="'+i+'" data-k="'+x[0]+'">'+x[1]+'</button>'}).join("")+'<button type="button" class="px-link" data-act="do" data-i="'+i+'" data-k="manual">Semak manual</button>'}
var DONE={lulus:"Diluluskan",dok:"Notis dokumen dihantar",batal:"Dibatalkan (pendua)",jadual:"Tarikh lain ditawarkan",tunggu:"Dalam senarai menunggu",tolak:"Ditolak",manual:"Ditanda untuk semakan manual"};
function draft(){
  var prof=ST.prof,res=ST.res,L=["Salam sejahtera "+prof.name+",","","Terima kasih atas permohonan kursus pendek di Kolej Komuniti. Status permohonan anda:",""];
  res.forEach(function(r){var a=r.a,t;
    if(r.v.act=="lulus")t="DILULUSKAN. Sila hadir pada "+fd(a.start)+", 8.30 pagi.";
    else if(r.v.act=="dok")t="Hampir lengkap. Sila hantar "+r.ck[2].t.replace("Tiada: ","").replace(/\.$/,"")+" sebelum "+fd(addDays(TODAY,7))+".";
    else if(r.v.act=="batal")t="Dibatalkan kerana sama dengan permohonan lain bagi kursus yang sama.";
    else if(r.v.act=="jadual")t="Tarikh bertindih dengan kursus lain. Kami akan tawarkan tarikh baru.";
    else if(r.v.act=="tunggu")t="Kelas penuh. Anda dalam senarai menunggu.";
    else t="Tidak berjaya. Umur minimum ialah "+a.c.min+" tahun.";
    L.push("• "+a.c.n+" ("+a.camp+"): "+t)});
  L.push("","Pertanyaan: Unit PSH, KK Jelebu.","Terima kasih.");return L.join("\n");
}
function queue(){
  var ics=["011021050975","030714101182","950208086544","870519145236","040101031127","000823125540","120305101234","990617072215","020430136678","850912016631"];
  var rows=[];ics.forEach(function(ic){var p=parseIC(ic);if(p.err)return;var prof=genProfile(p);check(p,prof).forEach(function(r){rows.push({ic:ic,name:prof.name,r:r})})});
  var rank={red:0,amber:1,green:2};rows.sort(function(a,b){return rank[a.r.v.c]-rank[b.r.v.c]});return rows;
}
var QF=[["all","Semua"],["green","✅ Sedia lulus"],["dok","📎 Tak lengkap"],["dup","🔁 Berganda"],["umur","🚫 Luar syarat"],["clash","📅 Bertindih"]];
function qmatch(row,f){if(f=="all")return true;if(f=="green")return row.r.v.c=="green";return row.r.flags.indexOf(f)>=0}
function drawQueue(rows){
  var c=function(f){return rows.filter(function(r){return qmatch(r,f)}).length};
  var sh=rows.filter(function(r){return qmatch(r,ST.qf)});
  E("sp-body").innerHTML='<div class="sp-kpis">'+[["📥","Permohonan baru",rows.length],["✅","Sedia lulus",c("green")],["📎","Tak lengkap",c("dok")],["🔁","Berganda",c("dup")],["🚫","Luar syarat",c("umur")]].map(function(k){return'<div class="px-card sp-kpi"><span>'+k[0]+'</span><b>'+k[2]+'</b><small>'+k[1]+'</small></div>'}).join("")+'</div>'+
  '<div class="px-card sp-sum"><div class="sp-sum-top"><span class="px-ai">✨ Ringkasan AI</span></div><p>'+c("green")+' permohonan boleh terus diluluskan. '+(rows.length-c("green"))+' perlu tindakan. Mula dengan yang bertanda merah. AI susun ikut keutamaan, merah dahulu.</p><div class="sp-acts"><button type="button" class="sp-primary" data-act="bulk">✅ Luluskan semua '+c("green")+' yang sedia</button></div></div>'+
  '<div class="sp-try">'+QF.map(function(f){return'<button type="button" class="px-chip'+(ST.qf==f[0]?" on":"")+'" data-qf="'+f[0]+'">'+f[1]+' ('+c(f[0])+')</button>'}).join("")+'</div>'+
  '<div class="sp-tw"><table class="sp-tbl"><thead><tr><th>No.</th><th>Pemohon</th><th>MyKad</th><th>Kursus</th><th>Kampus</th><th>Cadangan AI</th><th></th></tr></thead><tbody>'+
  sh.map(function(x){var d=ST.done[x.r.a.no];return'<tr><td class="sp-no">'+x.r.a.no+'</td><td>'+H(x.name)+'</td><td class="sp-mono">'+maskIC(x.ic)+'</td><td>'+x.r.a.c.ic+" "+H(x.r.a.c.n)+'</td><td>'+H(x.r.a.camp)+'</td><td>'+(d?'<span class="sp-v sp-done">✓ '+H(d)+'</span>':chip(x.r.v))+'<br><small class="sp-mut">'+H(x.r.v.why)+'</small></td><td><button type="button" class="px-link" data-act="open" data-ic="'+x.ic+'">Buka</button></td></tr>'}).join("")+
  '</tbody></table></div><p class="sp-mut">MyKad disorok separa dalam senarai. Nama dan nombor ialah contoh.</p>';
}
function toast(t){var el=document.createElement("div");el.className="sp-toast";el.textContent=t;document.body.appendChild(el);setTimeout(function(){el.classList.add("out")},1800);setTimeout(function(){el.remove()},2300)}
function stamp(){var d=new Date();return("0"+d.getHours()).slice(-2)+":"+("0"+d.getMinutes()).slice(-2)}
function onClick(e){
  var b=e.target.closest("button");if(!b||!root.contains(b))return;
  var a=b.getAttribute("data-act");
  if(b.hasAttribute("data-tab")){tab(b.getAttribute("data-tab"));return}
  if(b.hasAttribute("data-qf")){ST.qf=b.getAttribute("data-qf");drawQueue(queue());return}
  if(b.hasAttribute("data-ic")&&!a){run(b.getAttribute("data-ic"));return}
  if(a=="out"){ST={tab:"semak",res:null,p:null,prof:null,done:{},log:[],qf:"all"};var f2=root.cloneNode(false);root.parentNode.replaceChild(f2,root);root=f2;login(false);return}
  if(a=="demo"){tab("semak");run("011021050975");return}
  if(a=="run")run();
  else if(a=="open"){var ic=b.getAttribute("data-ic");tab("semak");run(ic);window.scrollTo({top:root.offsetTop-20,behavior:reduced()?"auto":"smooth"})}
  else if(a=="do"){var r=ST.res[+b.getAttribute("data-i")],k=b.getAttribute("data-k");ST.done[r.a.no]=DONE[k];ST.log.unshift(stamp()+" · "+r.a.no+" · "+DONE[k]+" · "+maskIC(ST.me));toast(r.a.no+": "+DONE[k]);drawResult(false)}
  else if(a=="copy"){var t=E("sp-msg");t.select();try{navigator.clipboard.writeText(t.value)}catch(_){document.execCommand("copy")}toast("Draf disalin")}
  else if(a=="bulk"){var n=0;queue().forEach(function(x){if(x.r.v.c=="green"&&!ST.done[x.r.a.no]){ST.done[x.r.a.no]=DONE.lulus;n++}});ST.log.unshift(stamp()+" · "+n+" permohonan diluluskan pukal · "+maskIC(ST.me));toast(n+" permohonan diluluskan");drawQueue(queue())}
}
function login(auto){
  root.innerHTML='<div class="sp-login"><div class="px-card sp-lcard"><div class="sp-lico">🪪</div><small>ePSH KOLEJ KOMUNITI · PROTOTAIP</small><h2>Log Masuk</h2><p>Masukkan No. MyKad untuk teruskan.</p>'+
  '<div class="sp-in"><input id="sp-lic" inputmode="numeric" autocomplete="off" placeholder="011021-05-0975" value="011021-05-0975"><button type="button" class="px-go" id="sp-lgo">Log masuk</button></div>'+
  '<div id="sp-lerr"></div><p class="sp-mut">Tiruan sahaja. Tiada data dihantar ke sistem ePSH sebenar.</p></div></div>';
  var go=function(){var p=parseIC(E("sp-lic").value);if(p.err){E("sp-lerr").innerHTML='<p class="sp-lerr">⚠️ '+H(p.err)+'</p>';return}
    ST.me=p.ic;root.innerHTML="";var fresh=root.cloneNode(false);root.parentNode.replaceChild(fresh,root);root=fresh;shell();run(p.ic)};
  E("sp-lgo").onclick=go;
  E("sp-lic").addEventListener("keydown",function(e){if(e.key=="Enter")go()});
  E("sp-lic").addEventListener("input",function(e){var d=e.target.value.replace(/\D/g,"").slice(0,12);e.target.value=d.slice(0,6)+(d.length>6?"-"+d.slice(6,8):"")+(d.length>8?"-"+d.slice(8):"")});
  if(auto)setTimeout(go,500);
}
function init(){root=E("sp-root");if(!root)return;var m=location.search.match(/[?&]ic=(\d{12})/);login(/[?&]demo=1/.test(location.search)||!!m);if(m)E("sp-lic").value=fmtIC(m[1])}
if(document.readyState=="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();
