/* Replika e-Borang PolyCC + AI (prototaip statik).
   Pemohon: saringan kendiri (data, dokumen, umur, kelayakan). Staf: pautan ke alat dalaman.
   Semua semakan berlaku dalam pelayar. Fail yang dipilih tidak dimuat naik ke mana-mana. */
(function(){
"use strict";
var TODAY=new Date(2026,11,10),CLOSE=new Date(2026,11,31);
function E(i){return document.getElementById(i)}
function H(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function reduced(){return!!(window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches)}
function dmy(d){return("0"+d.getDate()).slice(-2)+"/"+("0"+(d.getMonth()+1)).slice(-2)+"/"+d.getFullYear()}
function kb(n){return n>1048576?(n/1048576).toFixed(1)+" MB":Math.max(1,Math.round(n/1024))+" KB"}
function toast(t){var el=document.createElement("div");el.className="eb-toast";el.textContent=t;document.body.appendChild(el);setTimeout(function(){el.classList.add("out")},1800);setTimeout(function(){el.remove()},2300)}

/* ---------- MyKad ---------- */
var PB={"01":"JOHOR","21":"JOHOR","22":"JOHOR","23":"JOHOR","24":"JOHOR","02":"KEDAH","25":"KEDAH","26":"KEDAH","27":"KEDAH","03":"KELANTAN","28":"KELANTAN","29":"KELANTAN","04":"MELAKA","30":"MELAKA","05":"NEGERI SEMBILAN","31":"NEGERI SEMBILAN","59":"NEGERI SEMBILAN","06":"PAHANG","32":"PAHANG","33":"PAHANG","07":"PULAU PINANG","34":"PULAU PINANG","35":"PULAU PINANG","08":"PERAK","36":"PERAK","37":"PERAK","38":"PERAK","39":"PERAK","09":"PERLIS","40":"PERLIS","10":"SELANGOR","41":"SELANGOR","42":"SELANGOR","43":"SELANGOR","44":"SELANGOR","11":"TERENGGANU","45":"TERENGGANU","46":"TERENGGANU","12":"SABAH","47":"SABAH","48":"SABAH","49":"SABAH","13":"SARAWAK","50":"SARAWAK","51":"SARAWAK","52":"SARAWAK","53":"SARAWAK","14":"KUALA LUMPUR","54":"KUALA LUMPUR","55":"KUALA LUMPUR","56":"KUALA LUMPUR","57":"KUALA LUMPUR","15":"LABUAN","58":"LABUAN","16":"PUTRAJAYA"};
function parseIC(raw){var ic=String(raw||"").replace(/\D/g,"");if(ic.length!=12)return{err:"No. MyKad mesti 12 digit tanpa tanda (-)."};
  var yy=+ic.slice(0,2),mm=+ic.slice(2,4),dd=+ic.slice(4,6),y=yy<=26?2000+yy:1900+yy,b=new Date(y,mm-1,dd);
  if(b.getFullYear()!=y||b.getMonth()!=mm-1||b.getDate()!=dd)return{err:"6 digit pertama bukan tarikh lahir yang sah."};
  if(b>TODAY)return{err:"Tarikh lahir dalam MyKad selepas hari ini."};
  var age=TODAY.getFullYear()-y-((TODAY.getMonth()<mm-1||(TODAY.getMonth()==mm-1&&TODAY.getDate()<dd))?1:0);
  return{ic:ic,born:b,age:age,sex:(+ic.slice(11))%2?"L":"P",state:PB[ic.slice(6,8)]||""}}
var POS=[["PERLIS",1,2],["KEDAH",5,9],["PULAU PINANG",10,14],["KELANTAN",15,18],["TERENGGANU",20,24],["PAHANG",25,28],["PAHANG",39,39],["PAHANG",49,49],["PAHANG",69,69],["PERAK",30,36],["SELANGOR",40,48],["SELANGOR",63,64],["SELANGOR",68,68],["KUALA LUMPUR",50,60],["PUTRAJAYA",62,62],["NEGERI SEMBILAN",70,73],["MELAKA",75,78],["JOHOR",79,86],["LABUAN",87,87],["SABAH",88,91],["SARAWAK",93,98]];
function posState(p){if(!/^\d{5}$/.test(p))return null;var n=+p.slice(0,2);for(var i=0;i<POS.length;i++)if(n>=POS[i][1]&&n<=POS[i][2])return POS[i][0];return null}
var NEG=["PERAK","SELANGOR","PAHANG","KELANTAN","JOHOR","KEDAH","LABUAN","MELAKA","NEGERI SEMBILAN","PULAU PINANG","SARAWAK","PERLIS","SABAH","TERENGGANU","PUTRAJAYA","KUALA LUMPUR"];

/* ---------- Kategori (ikut dropdown e-Borang) ---------- */
var KAT=[["AA","Lulusan Sijil Pelajaran Malaysia (SPM)","g"],["AB","Lulusan Sijil Politeknik","c"],["AD","Lulusan Sijil Kolej Komuniti","c"],["AR","Lulusan Institut Pertanian/IKM/PERDA","c"],["AT","Lulusan SKM (Tahap 2 @ Tahap 3)","s"],["AQ","Lulusan Sijil Vokasional Malaysia (SVM)","c"],["AC","Sijil Khas Kemahiran (OKU)","o"],["PV","Lulusan Program Vokasional Menengah Atas (PVMA)","g"],["AZ","Lulusan APEL","x"],["AI","Lulusan IGCSE","g"],["ZA","Permohonan Pensijilan Micro Credential (MC)","m"]];
var KM={};KAT.forEach(function(k){KM[k[0]]={n:k[1],t:k[2]}});
var BID={elek:"Elektrik / Elektronik",mek:"Mekanikal",it:"Teknologi Maklumat",awam:"Awam / Binaan",akaun:"Akaun",niaga:"Perniagaan",makan:"Makanan / Hospitaliti",tani:"Pertanian"};

/* ---------- Dokumen wajib ikut kategori ---------- */
var DOC={ic:["🪪","MyKad (depan & belakang)","PDF / JPG"],foto:["🧑","Gambar berukuran pasport","JPG / PNG, potret"],spm:["📄","Slip keputusan SPM","PDF / JPG"],sbs:["🏫","Sijil berhenti sekolah","PDF / JPG"],
  trans:["📑","Transkrip akademik","PDF"],sijil:["🎓","Sijil tamat pengajian","PDF / JPG"],skm:["🛠️","Sijil SKM","PDF / JPG"],pvma:["🔧","Sijil PVMA","PDF / JPG"],oku:["♿","Kad OKU (JKM)","PDF / JPG"],
  apel:["📋","Sijil APEL / Penyata Pencapaian","PDF"],majikan:["🏢","Surat pengesahan majikan","PDF"],igcse:["🌍","Sijil IGCSE","PDF / JPG"],spmbm:["📝","Slip BM & Sejarah SPM","PDF / JPG"],gaji:["💰","Pengesahan pendapatan keluarga","PDF / JPG"]};
function reqDocs(kat,f){var r={AA:["spm","sbs"],PV:["spm","pvma"],AB:["trans","sijil","spm"],AD:["trans","sijil","spm"],AR:["trans","sijil","spm"],AQ:["trans","sijil","spm"],AT:["skm","spm"],AC:["oku"],AZ:["apel","majikan"],AI:["igcse","spmbm"],ZA:[]}[kat]||[];
  var L=["ic","foto"].concat(r).map(function(k){return{k:k,req:true}});
  if(+f.gaji>0&&+f.gaji<=5250)L.push({k:"gaji",req:false,why:"Disyorkan untuk bantuan B40"});
  if(kat=="AC")L.push({k:"spm",req:false,why:"Jika ada"});
  return L}

/* ---------- Program (syarat contoh, bukan rasmi) ---------- */
var SUBJ={BM:"Bahasa Melayu",BI:"Bahasa Inggeris",SEJ:"Sejarah",MAT:"Matematik",AM:"Matematik Tambahan",SN:"Sains",FIZ:"Fizik",KIM:"Kimia",BIO:"Biologi",PI:"Pend. Islam / Moral",PERN:"Prinsip Perakaunan",RBT:"Reka Cipta / RBT"};
var GR=["-","A+","A","A-","B+","B","C+","C","D","E","G"];
function cr(g){return!!g&&["A+","A","A-","B+","B","C+","C"].indexOf(g)>=0}
function ps(g){return!!g&&g!="-"&&g!="G"}
var PROG=[{k:"DET",n:"Diploma Kejuruteraan Elektrik",b:"elek",any:["SN","FIZ","AM","RBT"]},{k:"DKM",n:"Diploma Kejuruteraan Mekanikal",b:"mek",any:["SN","FIZ","AM","RBT"]},{k:"DEE",n:"Diploma Kejuruteraan Elektronik",b:"elek",any:["SN","FIZ","AM"]},{k:"DSK",n:"Diploma Teknologi Maklumat",b:"it",any:["BI","SN","FIZ","AM"]},{k:"DKA",n:"Diploma Kejuruteraan Awam",b:"awam",any:["SN","FIZ","KIM","AM"]},{k:"DAK",n:"Diploma Akauntansi",b:"akaun",any:["PERN","BI"]},{k:"DPM",n:"Diploma Pengurusan Perniagaan",b:"niaga",any:[],nomat:true},
  {k:"SKB",n:"Sijil Kemahiran Khas Bakeri & Pastri",b:"makan",oku:true},{k:"SKJ",n:"Sijil Kemahiran Khas Jahitan",b:"niaga",oku:true},{k:"SKH",n:"Sijil Kemahiran Khas Hortikultur",b:"tani",oku:true},
  {k:"MC1",n:"MC Analitik Data dengan Excel",b:"it",mc:true},{k:"MC3",n:"MC Pemasangan Solar PV",b:"elek",mc:true},{k:"MC4",n:"MC Pemasaran Digital",b:"niaga",mc:true},{k:"MC5",n:"MC Kopi & Barista",b:"makan",mc:true}];
var PM={};PROG.forEach(function(p){PM[p.k]=p});
function progsFor(t){return PROG.filter(function(p){return t=="o"?p.oku:t=="m"?p.mc:!p.oku&&!p.mc})}
function elig(f,p,P){
  var t=KM[f.kat].t,miss=[];
  if(t=="g"){var g=f.g;if(f.kat!="AI"&&(!ps(g.BM)||!ps(g.SEJ)))miss.push("Lulus BM dan Sejarah");
    if(!p.nomat&&!cr(g.MAT))miss.push("Kredit Matematik");
    if(p.any.length&&!p.any.some(function(s){return cr(g[s])}))miss.push("Kredit 1 dari: "+p.any.map(function(s){return SUBJ[s]}).join(", "));
    var c=Object.keys(g).filter(function(s){return cr(g[s])}).length;if(c<3)miss.push("Minimum 3 kredit (ada "+c+")")}
  else if(t=="c"){if(!(+f.pngk>=2))miss.push("PNGK minimum 2.00");if(f.bidang!=p.b)miss.push("Sijil bidang lain")}
  else if(t=="s"){if(+f.tahap<3)miss.push("Perlu SKM Tahap 3");if(f.bidang!=p.b)miss.push("SKM bidang lain")}
  else if(t=="x"){if(P.age<20)miss.push("Umur minimum 20");if(+f.exp<2)miss.push("Pengalaman minimum 2 tahun");if(f.bidang!=p.b)miss.push("Pengalaman bidang lain")}
  else if(t=="o"){if(f.oku=="TIADA")miss.push("Status OKU dalam borang: TIADA")}
  return{p:p,ok:!miss.length,near:miss.length==1&&!/BM dan Sejarah|OKU/.test(miss[0]),miss:miss};
}

/* ---------- Semakan fail (dalam pelayar sahaja) ---------- */
function fileCheck(k,file){
  if(!file)return null;var ext=(file.name.split(".").pop()||"").toLowerCase(),out={lv:"ok",t:"Diterima · "+kb(file.size)};
  var okExt=k=="foto"?["jpg","jpeg","png"]:k=="trans"||k=="apel"||k=="majikan"?["pdf"]:["pdf","jpg","jpeg","png"];
  if(okExt.indexOf(ext)<0)return{lv:"bad",t:"Format ."+ext+" tidak diterima. Guna "+okExt.join(" / ").toUpperCase()+"."};
  if(file.size>2097152)return{lv:"bad",t:"Saiz "+kb(file.size)+" melebihi had 2 MB. Kecilkan fail."};
  if(file.size<15360)return{lv:"warn",t:"Fail sangat kecil ("+kb(file.size)+"). Mungkin kabur atau kosong."};
  if(k=="foto"&&file.w){if(file.w>file.h)return{lv:"warn",t:"Gambar melintang ("+file.w+"×"+file.h+"). Perlu potret."};if(file.w<300)return{lv:"warn",t:"Resolusi rendah ("+file.w+"×"+file.h+"). Minimum 300 piksel lebar."}}
  return out}

/* ---------- Keadaan ---------- */
var ST={role:"pemohon",P:null,f:null,files:{}};
function blank(P,kat){return{kat:kat,nama:"",poskod:"",negeri:"",tel:"",emel:"",jan:P.sex,oku:"TIADA",tang:"",gaji:"",thn:"",g:{},pngk:"",bidang:"elek",tahap:"3",exp:"",pil:["","",""]}}
var root;

/* ---------- Log masuk (replika) ---------- */
function top(){return'<div class="eb-top"><div class="eb-logo">e-B</div><h1>Sistem Permohonan Kemasukan ke Politeknik dan Kolej Komuniti</h1><h2>Kementerian Pendidikan Tinggi</h2><span class="eb-sesi">PENGAMBILAN SESI II : 2026/2027</span></div>'}
function login(){
  var p=ST.role=="pemohon";
  root.innerHTML=top()+'<div class="eb-card eb-login"><div class="eb-role" role="group" aria-label="Log masuk sebagai"><button type="button" data-role="pemohon" aria-pressed="'+p+'">🎓 Pemohon</button><button type="button" data-role="staf" aria-pressed="'+!p+'">🗂️ Staf (Dalaman)</button></div>'+
  (p?'<h3>Log Masuk E-Borang</h3><p class="eb-sub">Sila masukkan No. MyKad tanpa tanda (-)</p>'+
   '<div class="eb-f"><label class="eb-lbl" for="eb-ic">Nombor MyKad</label><input class="eb-in eb-ic" id="eb-ic" maxlength="12" inputmode="numeric" placeholder="Contoh: 111225030607" value="011021050975"></div>'+
   '<div class="eb-f"><label class="eb-lbl" for="eb-kat">Kategori Kemasukan</label><select class="eb-sel" id="eb-kat"><option value="">-- Pilih Kategori --</option>'+KAT.map(function(k){return'<option value="'+k[0]+'"'+(k[0]=="AA"?" selected":"")+">"+H(k[1])+"</option>"}).join("")+"</select></div>"+
   '<div id="eb-lerr"></div><button type="button" class="eb-btn" data-act="masuk">MASUK</button>'+
   '<div class="eb-ai-note"><span>✨</span><span><b>Baharu: Saringan Kendiri AI.</b> Isi maklumat dan pilih dokumen. AI terus beritahu apa yang kurang, sebelum anda hantar.</span></div>'
  :'<h3>Portal Staf Ambilan</h3><p class="eb-sub">Log masuk tiruan untuk demo. Tiada kata laluan diperlukan.</p><div class="eb-f"><label class="eb-lbl" for="eb-sid">ID Staf</label><input class="eb-in" id="eb-sid" value="STAF-AMB-0142"></div><button type="button" class="eb-btn" data-act="staf">MASUK SEBAGAI STAF</button>'+
   '<div class="eb-ai-note"><span>🗂️</span><span><b>Alat AI dalaman.</b> Pra-tapis permohonan, padan kelayakan, senarai keutamaan dan semakan permohonan PSH.</span></div>')+"</div>";
}
function doLogin(){var P=parseIC(E("eb-ic").value),kat=E("eb-kat").value;
  if(P.err){E("eb-lerr").innerHTML='<p class="eb-err">⚠️ '+H(P.err)+"</p>";return}
  if(!kat){E("eb-lerr").innerHTML='<p class="eb-err">⚠️ Sila pilih Kategori Kemasukan.</p>';return}
  ST.P=P;ST.f=blank(P,kat);ST.files={};form()}

/* ---------- Staf ---------- */
function staff(){
  root.innerHTML=top()+'<div class="eb-bar"><div><b>Portal Staf Ambilan</b> <small>· '+H(E("eb-sid")?E("eb-sid").value:"STAF")+" · Sesi II 2026/2027</small></div><button type=\"button\" data-act=\"keluar\">Keluar</button></div>"+
  '<div class="eb-staff">'+
  '<a class="eb-card eb-tool" href="../ambilan/"><span class="ic">🗂️</span><h3>Pembantu AI Ambilan</h3><p>Untuk semakan permohonan e-Borang, semua 11 kategori.</p><ul><li>Pra-tapis data salah dan pendua</li><li>Padan kelayakan dengan program</li><li>Senarai keutamaan B40, OKU, yatim</li></ul><span class="go">Buka →</span></a>'+
  '<a class="eb-card eb-tool" href="../semak-permohonan/?ic=011021050975"><span class="ic">🔍</span><h3>Semak Permohonan PSH</h3><p>Untuk pegawai kursus pendek Kolej Komuniti.</p><ul><li>Semak umur, dokumen, kuota</li><li>Kesan pendua dan jadual bertindih</li><li>Draf notis dan baris gilir harian</li></ul><span class="go">Buka →</span></a>'+
  "</div>";
}

/* ---------- Borang pemohon + panel AI ---------- */
function opt(list,v,ph){return(ph?'<option value="">'+ph+"</option>":"")+list.map(function(x){var val=x[0]!=null&&Array.isArray(x)?x[0]:x,lab=Array.isArray(x)?x[1]:x;return'<option value="'+H(val)+'"'+(String(val)==String(v)?" selected":"")+">"+H(lab)+"</option>"}).join("")}
function inp(id,lab,v,o){o=o||{};return'<div><label class="eb-lbl" for="'+id+'">'+lab+(o.tag?'<span class="eb-tag">'+o.tag+"</span>":"")+'</label><input class="eb-in'+(o.ro?" eb-auto":"")+'" id="'+id+'" data-k="'+(o.k||"")+'" value="'+H(v)+'"'+(o.ro?" readonly":"")+(o.ph?' placeholder="'+H(o.ph)+'"':"")+(o.num?' inputmode="decimal"':"")+"></div>"}
function sel(id,lab,html,k){return'<div><label class="eb-lbl" for="'+id+'">'+lab+'</label><select class="eb-sel" id="'+id+'" data-k="'+k+'">'+html+"</select></div>"}
function qual(){var f=ST.f,t=KM[f.kat].t,bid=opt(Object.keys(BID).map(function(k){return[k,BID[k]]}),f.bidang);
  if(t=="g")return'<p class="eb-sub">'+(f.kat=="AI"?"Masukkan gred IGCSE setara SPM. Slip BM dan Sejarah SPM dimuat naik berasingan.":"Pilih gred untuk setiap subjek yang diambil.")+'</p><div class="eb-row" style="margin-bottom:12px">'+inp("eb-thn","Tahun peperiksaan",f.thn,{k:"thn",ph:"cth: 2019",num:1})+(f.kat=="PV"?sel("eb-bid","Bidang PVMA",bid,"bidang"):"")+'</div><div class="eb-grades">'+Object.keys(SUBJ).map(function(s){return'<label><span>'+SUBJ[s]+'</span><select data-g="'+s+'">'+opt(GR,f.g[s]||"-")+"</select></label>"}).join("")+"</div>";
  if(t=="c")return'<div class="eb-row">'+inp("eb-pngk","PNGK sijil",f.pngk,{k:"pngk",ph:"cth: 3.20",num:1})+sel("eb-bid","Bidang sijil",bid,"bidang")+inp("eb-thn","Tahun tamat",f.thn,{k:"thn",ph:"cth: 2024",num:1})+"</div>";
  if(t=="s")return'<div class="eb-row">'+sel("eb-tah","Tahap SKM",opt([["2","Tahap 2"],["3","Tahap 3"]],f.tahap),"tahap")+sel("eb-bid","Bidang SKM",bid,"bidang")+"</div>";
  if(t=="x")return'<div class="eb-row">'+inp("eb-exp","Pengalaman kerja (tahun)",f.exp,{k:"exp",ph:"cth: 5",num:1})+sel("eb-bid","Bidang pengalaman",bid,"bidang")+"</div>";
  if(t=="o")return'<p class="eb-sub">Kategori ini untuk calon OKU. Pastikan status kecacatan diisi di atas.</p>';
  return'<p class="eb-sub">Micro Credential terbuka kepada semua. Tiada syarat akademik.</p>'}
function form(){
  var P=ST.P,f=ST.f,t=KM[f.kat].t,progs=progsFor(t);
  root.innerHTML='<div class="eb-bar"><div><b>PERMOHONAN '+H(KM[f.kat].n.toUpperCase())+'</b><br><small>No. MyKad: '+P.ic+' · Sesi II 2026/2027 · Tarikh tutup '+dmy(CLOSE)+'</small></div><button type="button" data-act="keluar">Keluar</button></div>'+
  '<div class="eb-grid"><div>'+
  '<div class="eb-card eb-sec"><h4><i>1</i>Maklumat Peribadi</h4><p class="eb-sub">Medan bertanda AUTO diisi oleh AI dari nombor MyKad.</p><div class="eb-row">'+
    inp("eb-ic2","No. MyKad",P.ic,{ro:1})+inp("eb-tl","Tarikh lahir",dmy(P.born),{ro:1,tag:"AUTO"})+inp("eb-umur","Umur",P.age+" tahun",{ro:1,tag:"AUTO"})+
    inp("eb-nama","Nama (mengikut MyKad)",f.nama,{k:"nama",ph:"HURUF BESAR"})+sel("eb-jan","Jantina",opt([["L","Lelaki"],["P","Perempuan"]],f.jan),"jan")+
    inp("eb-pos","Poskod",f.poskod,{k:"poskod",ph:"cth: 70400",num:1})+sel("eb-neg","Negeri",opt(NEG,f.negeri,"-- Pilih Negeri --"),"negeri")+
    inp("eb-tel","No. telefon bimbit",f.tel,{k:"tel",ph:"cth: 0123456789",num:1})+inp("eb-emel","Emel",f.emel,{k:"emel",ph:"nama@contoh.com"})+
    sel("eb-oku","Kecacatan anggota",opt(["TIADA","PENDENGARAN","PENGLIHATAN","FIZIKAL","PEMBELAJARAN","PERTUTURAN"],f.oku),"oku")+
    inp("eb-tang","Tanggungan keluarga",f.tang,{k:"tang",ph:"cth: 5",num:1})+inp("eb-gaji","Pendapatan keluarga sebulan (RM)",f.gaji,{k:"gaji",ph:"cth: 2500",num:1})+
  "</div></div>"+
  '<div class="eb-card eb-sec"><h4><i>2</i>Kelayakan</h4>'+qual()+"</div>"+
  '<div class="eb-card eb-sec"><h4><i>3</i>Pilihan Program</h4><p class="eb-sub">AI semak setiap pilihan dengan kelayakan anda.</p><div class="eb-row">'+[0,1,2].map(function(i){return sel("eb-p"+i,"Pilihan "+(i+1),opt(progs.map(function(p){return[p.k,p.n]}),f.pil[i],"-- Pilih --"),"pil"+i)}).join("")+"</div></div>"+
  '<div class="eb-card eb-sec"><h4><i>4</i>Dokumen Sokongan</h4><p class="eb-sub">Fail disemak dalam pelayar sahaja. Tiada fail dihantar ke mana-mana.</p><div class="eb-docs" id="eb-docs"></div></div>'+
  '<div id="eb-rep"></div></div>'+
  '<aside class="eb-card eb-ai" aria-live="polite"><div class="eb-ai-h"><span class="av">✨</span><div><b>Pembantu Saringan AI</b><small>Semak secara langsung semasa anda mengisi</small></div></div><div id="eb-live"></div>'+
  '<button type="button" class="eb-go" data-act="semak">🔍 Semak penuh dengan AI</button><button type="button" class="eb-ghost" data-act="contoh">🎲 Isi dengan data contoh</button></aside></div>';
  docs();live();
}
function docs(){var f=ST.f,L=reqDocs(f.kat,f);
  E("eb-docs").innerHTML=L.map(function(d){var D=DOC[d.k],fl=ST.files[d.k],c=fileCheck(d.k,fl),cls=c?c.lv:"";
    return'<div class="eb-doc '+cls+'"><span class="ico">'+D[0]+'</span><div><b>'+H(D[1])+(d.req?"":'<span class="eb-opt">'+H(d.why||"Pilihan")+"</span>")+'</b><small>'+H(fl?fl.name:D[2]+" · maksimum 2 MB")+'</small>'+(c?'<div class="st">'+(c.lv=="ok"?"✓ ":c.lv=="warn"?"! ":"✕ ")+H(c.t)+"</div>":"")+'</div><label class="eb-up">'+(fl?"Tukar":"Pilih fail")+'<input type="file" data-doc="'+d.k+'" accept="'+(d.k=="foto"?"image/*":".pdf,image/*")+'"></label></div>'}).join("")}

/* ---------- Enjin saringan ---------- */
function screen(){
  var P=ST.P,f=ST.f,t=KM[f.kat].t,R={data:[],umur:[],dok:[],lay:[],todo:[]};
  function add(g,lv,txt,todo){R[g].push({lv:lv,t:txt});if(todo)R.todo.push(todo)}
  /* data peribadi */
  if(!f.nama)add("data","bad","Nama belum diisi.","Isi nama penuh mengikut MyKad.");
  else if(f.nama!=f.nama.toUpperCase())add("data","warn","Nama perlu huruf besar seperti dalam MyKad.","Tulis nama dalam HURUF BESAR.");
  else add("data","ok","Nama lengkap.");
  if(f.jan!=P.sex)add("data","bad","Jantina tidak sama dengan MyKad (digit akhir menunjukkan "+(P.sex=="L"?"Lelaki":"Perempuan")+").","Betulkan jantina.");
  var ps1=posState(f.poskod);
  if(!f.poskod||!f.negeri)add("data","bad","Poskod atau negeri belum lengkap.","Lengkapkan poskod dan negeri.");
  else if(!ps1)add("data","bad","Poskod "+f.poskod+" tidak sah.","Semak semula poskod.");
  else if(ps1!=f.negeri)add("data","bad","Poskod "+f.poskod+" milik "+ps1+", bukan "+f.negeri+".","Betulkan poskod atau negeri.");
  else add("data","ok","Poskod sepadan dengan negeri.");
  if(!/^01\d{8,9}$/.test(String(f.tel).replace(/\D/g,"")))add("data","bad","No. telefon tidak sah. Format: 01XXXXXXXX.","Betulkan no. telefon.");else add("data","ok","No. telefon sah.");
  if(!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(f.emel))add("data","bad","Emel tidak lengkap atau salah format.","Betulkan alamat emel.");else add("data","ok","Emel sah.");
  if(f.gaji===""||f.tang==="")add("data","warn","Pendapatan atau tanggungan belum diisi.","Isi pendapatan dan tanggungan keluarga.");
  else if(+f.gaji==0&&+f.tang>=4)add("data","warn","Pendapatan RM0 dengan "+f.tang+" tanggungan. Sediakan surat pengesahan.","Sediakan pengesahan pendapatan.");
  else if(+f.gaji>30000)add("data","warn","RM"+f.gaji+" sebulan nampak tinggi. Pastikan ini pendapatan sebulan, bukan setahun.",null);
  else if(+f.gaji<=5250)add("data","info","Pendapatan dalam kumpulan B40. Anda mungkin layak bantuan.",null);
  /* umur */
  add("umur","info","Umur anda "+P.age+" tahun (dari MyKad).");
  if((f.kat=="AA"||f.kat=="PV")&&P.age<17)add("umur","bad","Bawah 17 tahun. Belum layak sebagai lepasan SPM.","Semak kategori kemasukan.");
  if(f.kat=="AZ"&&P.age<20)add("umur","bad","APEL perlukan umur 20 tahun ke atas.","Tukar kategori kemasukan.");
  if(f.kat=="AC"&&P.age>40)add("umur","warn","Sijil Khas OKU biasanya untuk umur 15 hingga 40.",null);
  if(t=="g"&&f.thn){var gap=+f.thn-P.born.getFullYear();if(gap<16||gap>40)add("umur","bad","Tahun peperiksaan "+f.thn+" tidak sepadan dengan tahun lahir "+P.born.getFullYear()+".","Semak tahun peperiksaan.");else if(gap!=17)add("umur","warn","Tahun peperiksaan "+f.thn+": anda berumur "+gap+" tahun ketika itu. Biasanya 17. Pastikan betul.",null);else add("umur","ok","Tahun peperiksaan sepadan dengan umur.")}
  if((f.kat=="AA")&&P.age>21)add("umur","info","Tiada had umur maksimum untuk diploma. Pastikan tahun SPM betul.",null);
  if(R.umur.length==1)add("umur","ok","Umur memenuhi syarat kategori.");
  /* kelayakan kategori */
  if(t=="c"){if(f.pngk==="")add("lay","bad","PNGK belum diisi.","Isi PNGK sijil.");else if(+f.pngk>4)add("lay","bad","PNGK "+f.pngk+" melebihi 4.00.","Betulkan PNGK.");else if(+f.pngk<2)add("lay","warn","PNGK "+(+f.pngk).toFixed(2)+" bawah minimum 2.00.",null)}
  if(t=="x"&&f.exp==="")add("lay","bad","Tahun pengalaman belum diisi.","Isi tahun pengalaman kerja.");
  if(t=="o"&&f.oku=="TIADA")add("lay","bad","Kategori OKU tetapi kecacatan anggota: TIADA.","Kemas kini status kecacatan atau tukar kategori.");
  if(t=="g"){var c=Object.keys(f.g).filter(function(s){return cr(f.g[s])}).length,n=Object.keys(f.g).filter(function(s){return ps(f.g[s])||f.g[s]=="G"}).length;
    if(!n)add("lay","bad","Keputusan peperiksaan belum diisi.","Isi gred subjek.");else add("lay","info",n+" subjek diisi, "+c+" kredit.")}
  var chosen=f.pil.filter(Boolean),okAlt=progsFor(t).map(function(p){return elig(f,p,P)}).filter(function(r){return r.ok});
  if(!chosen.length)add("lay","bad","Belum pilih program.","Pilih sekurang-kurangnya 1 program.");
  if(chosen.length&&chosen.length<3&&t!="m")add("lay","info","Anda pilih "+chosen.length+" program. Pilih 3 untuk peluang lebih baik.",null);
  var dup=chosen.filter(function(k,i){return chosen.indexOf(k)!=i});if(dup.length)add("lay","warn","Program sama dipilih lebih dari sekali.","Tukar pilihan yang berulang.");
  var bad=[];f.pil.forEach(function(k,i){if(!k)return;var r=elig(f,PM[k],P);
    if(r.ok)add("lay","ok","Pilihan "+(i+1)+": "+r.p.n+" · layak.");
    else if(r.near)add("lay","warn","Pilihan "+(i+1)+": "+r.p.n+" · hampir layak. Kurang: "+r.miss[0]+".",null);
    else{add("lay","bad","Pilihan "+(i+1)+": "+r.p.n+" · tidak layak. Kurang: "+r.miss.join("; ")+".",null);bad.push(i+1)}});
  if(bad.length){var alt=okAlt.filter(function(r){return chosen.indexOf(r.p.k)<0}).slice(0,2);R.todo.push("Tukar pilihan "+bad.join(" & ")+(alt.length?". Cadangan AI: "+alt.map(function(r){return r.p.n}).join(" atau "):"")+".")}
  /* dokumen */
  var seen={};reqDocs(f.kat,f).forEach(function(d){var fl=ST.files[d.k],D=DOC[d.k];
    if(!fl){if(d.req)add("dok","bad",D[1]+" belum dimuat naik.","Muat naik "+D[1]+".");else add("dok","info",D[1]+" ("+(d.why||"pilihan")+") belum ada.",null);return}
    var c=fileCheck(d.k,fl);add("dok",c.lv=="ok"?"ok":c.lv,D[1]+": "+c.t,c.lv=="ok"?null:"Betulkan "+D[1]+": "+c.t);
    var sig=fl.name+"|"+fl.size;if(seen[sig])add("dok","warn",D[1]+" ialah fail yang sama dengan "+seen[sig]+".","Muat naik fail yang betul untuk "+D[1]+".");seen[sig]=D[1]});
  /* skor */
  var all=R.data.concat(R.umur,R.lay,R.dok),nb=all.filter(function(x){return x.lv=="bad"}).length,nw=all.filter(function(x){return x.lv=="warn"}).length;
  var req=reqDocs(f.kat,f).filter(function(d){return d.req}),up=req.filter(function(d){var fl=ST.files[d.k];return fl&&fileCheck(d.k,fl).lv!="bad"}).length;
  var score=Math.max(5,Math.min(100,Math.round(100-nb*9-nw*3)));
  R.score=score;R.nb=nb;R.nw=nw;R.up=up;R.req=req.length;R.days=Math.ceil((CLOSE-TODAY)/864e5);
  R.lv=nb?"bad":nw?"warn":"ok";return R;
}
function ring(p){var r=26,c=2*Math.PI*r,o=c*(1-p/100),col=p>=85?"#16a34a":p>=60?"#d97706":"#dc2626";
  return'<svg class="eb-ring" width="64" height="64" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="'+r+'" fill="none" stroke="#e2e8f0" stroke-width="7"/><circle cx="32" cy="32" r="'+r+'" fill="none" stroke="'+col+'" stroke-width="7" stroke-linecap="round" stroke-dasharray="'+c.toFixed(1)+'" stroke-dashoffset="'+o.toFixed(1)+'" transform="rotate(-90 32 32)"/><text x="32" y="37" text-anchor="middle">'+p+"%</text></svg>"}
function li(x){return'<li class="'+x.lv+'"><i>'+({ok:"✓",warn:"!",bad:"✕",info:"i"})[x.lv]+"</i><span>"+H(x.t)+"</span></li>"}
function live(){var R=screen(),top=R.data.concat(R.umur,R.lay,R.dok).filter(function(x){return x.lv=="bad"||x.lv=="warn"}).slice(0,5);
  E("eb-live").innerHTML='<div class="eb-meter">'+ring(R.score)+'<p><b>'+(R.lv=="ok"?"Sedia untuk dihantar":R.lv=="warn"?"Hampir sedia":"Belum sedia")+"</b>Dokumen wajib "+R.up+"/"+R.req+" · "+R.nb+" isu · "+R.nw+" amaran<br>Tarikh tutup dalam "+R.days+" hari</p></div>"+
  (top.length?'<ul class="eb-live">'+top.map(li).join("")+"</ul>":'<ul class="eb-live"><li class="ok"><i>✓</i><span>Tiada isu dikesan setakat ini.</span></li></ul>')}
function report(){var out=E("eb-rep"),steps=["Sahkan MyKad dan umur","Semak maklumat peribadi","Semak syarat kategori "+KM[ST.f.kat].n.split("(")[0].replace("Lulusan ","").trim(),"Padan pilihan program","Semak "+reqDocs(ST.f.kat,ST.f).length+" slot dokumen","Sediakan senarai tindakan"];
  out.innerHTML='<div class="eb-card eb-rep"><b>✨ AI sedang menyemak permohonan anda...</b><ul class="eb-think">'+steps.map(function(s){return"<li>"+H(s)+"</li>"}).join("")+"</ul></div>";
  out.scrollIntoView({behavior:reduced()?"auto":"smooth",block:"start"});
  var go=function(){var R=screen(),lab={ok:"Sedia untuk dihantar",warn:"Hampir sedia",bad:"Belum sedia"}[R.lv];
    var blk=function(t,ic,L,d){var b=L.filter(function(x){return x.lv=="bad"}).length,w=L.filter(function(x){return x.lv=="warn"}).length;return'<div class="eb-blk" style="animation-delay:'+d+'s"><h5><span>'+ic+" "+t+'</span><span class="eb-pill '+(b?"bad":w?"warn":"ok")+'">'+(b?b+" isu":w?w+" amaran":"OK")+"</span></h5><ul>"+L.map(li).join("")+"</ul></div>"};
    var sum=R.lv=="ok"?"Semua semakan lulus. Permohonan anda lengkap.":"AI jumpa "+R.nb+" isu dan "+R.nw+" amaran. Betulkan "+(R.nb?"yang bertanda merah":"amaran")+" sebelum hantar.";
    out.innerHTML='<div class="eb-card eb-rep"><div class="eb-rep-h">'+ring(R.score)+'<div><h3>Laporan Saringan AI <span class="eb-pill '+R.lv+'">'+lab+"</span></h3><p>"+H(sum)+" Tarikh tutup "+dmy(CLOSE)+" ("+R.days+" hari lagi).</p></div></div>"+
    '<div class="eb-blks">'+blk("Dokumen","📎",R.dok,.05)+blk("Kelayakan & pilihan","🎯",R.lay,.12)+blk("Maklumat peribadi","👤",R.data,.19)+blk("Umur","🎂",R.umur,.26)+"</div>"+
    (R.todo.length?'<div class="eb-todo"><h5>✅ Apa perlu dibuat ('+R.todo.length+")</h5><ol>"+R.todo.map(function(t){return"<li>"+H(t)+"</li>"}).join("")+"</ol></div>":"")+
    '<div class="eb-final"><button type="button" disabled>HANTAR PERMOHONAN</button><span>Dimatikan dalam prototaip. Tiada data dihantar ke e-Borang.</span></div></div>';live()};
  if(reduced()){go();return}var L=out.querySelectorAll(".eb-think li"),i=0;(function st(){if(i>0)L[i-1].className="done";if(i>=L.length){setTimeout(go,200);return}L[i].className="run";i++;setTimeout(st,260)})();
}

/* ---------- Data contoh ---------- */
function fake(name,size,w,h){return{name:name,size:size,w:w,h:h,fake:true}}
function sample(){var f=ST.f,t=KM[f.kat].t;
  Object.assign(f,{nama:"Muhammad Hafiz bin Rosli",poskod:"70400",negeri:"NEGERI SEMBILAN",tel:"0123456418",emel:"hafiz.rosli@gmail",tang:"6",gaji:"1800"});
  if(t=="g"){f.thn=String(ST.P.born.getFullYear()+17+1);f.g={BM:"A-",BI:"D",SEJ:"B",MAT:"B+",SN:"B",PI:"A",RBT:"A-"};if(f.kat=="AI")f.g={BI:"A",MAT:"A",FIZ:"B+",KIM:"B"};f.bidang="mek"}
  if(t=="c"){f.pngk="1.85";f.bidang="elek";f.thn="2024"}if(t=="s"){f.tahap="2";f.bidang="elek"}if(t=="x"){f.exp="1";f.bidang="elek"}
  var ps=progsFor(t);f.pil=t=="g"?["DET","DAK","DKM"]:[ps[0].k,ps[1].k,ps[2]?ps[2].k:""];
  ST.files={ic:fake("mykad_hafiz.pdf",412000),foto:fake("selfie_raya.jpg",880000,1200,800)};
  var first=reqDocs(f.kat,f).filter(function(d){return d.req&&d.k!="ic"&&d.k!="foto"})[0];if(first)ST.files[first.k]=fake("slip_"+first.k+"_scan.pdf",3400000);
  form();toast("Data contoh diisi. Lihat panel AI di kanan.")}

/* ---------- Peristiwa ---------- */
function onClick(e){var b=e.target.closest("button");if(!b)return;var a=b.getAttribute("data-act");
  if(b.hasAttribute("data-role")){ST.role=b.getAttribute("data-role");login();return}
  if(a=="masuk")doLogin();else if(a=="staf")staff();else if(a=="keluar"){ST.P=null;login()}
  else if(a=="semak")report();else if(a=="contoh")sample()}
function onInput(e){var t=e.target;if(!ST.f)return;var k=t.getAttribute("data-k");
  if(t.hasAttribute("data-g"))ST.f.g[t.getAttribute("data-g")]=t.value;
  else if(k&&/^pil\d$/.test(k))ST.f.pil[+k.slice(3)]=t.value;
  else if(k){ST.f[k]=t.value;if(k=="gaji")docs()}
  else return;live()}
function onFile(e){var t=e.target;if(!t.hasAttribute||!t.hasAttribute("data-doc"))return;var k=t.getAttribute("data-doc"),fl=t.files&&t.files[0];if(!fl)return;
  var rec={name:fl.name,size:fl.size,type:fl.type};ST.files[k]=rec;
  if(/^image\//.test(fl.type)){var u=URL.createObjectURL(fl),im=new Image();im.onload=function(){rec.w=im.naturalWidth;rec.h=im.naturalHeight;URL.revokeObjectURL(u);docs();live()};im.onerror=function(){URL.revokeObjectURL(u)};im.src=u}
  docs();live()}
function init(){root=E("eb-root");if(!root)return;
  root.addEventListener("click",onClick);root.addEventListener("input",onInput);root.addEventListener("change",function(e){if(e.target.type=="file")onFile(e);else onInput(e)});
  root.addEventListener("keydown",function(e){if(e.key=="Enter"&&(e.target.id=="eb-ic"))doLogin()});
  var q=location.search;if(/[?&]staf=1/.test(q))ST.role="staf";login();
  if(/[?&]demo=1/.test(q)){setTimeout(function(){doLogin();sample();setTimeout(report,300)},400)}}
if(document.readyState=="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();
