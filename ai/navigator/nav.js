/* AI Admissions and Programme Navigator: tabs, application steps + document checklist, escalation, KPI strip.
   Cari & kelayakan = /ai/programmes/ (Cari Program). Banding = /ai/px/ (comparemap). Static demo, nothing is sent anywhere. */
(function(){
"use strict";
function E(i){return document.getElementById(i)}
function H(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function reduced(){return!!(window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches)}

/* ---------- Tabs ---------- */
var TABS=["cari","banding","mohon","rujuk"];
var HINT={cari:"Taip keputusan anda. Lihat program yang layak, syarat yang kurang dan kampus.",banding:"Banding 2 atau 3 program: yuran, gaji, peluang kerja dan kampus terdekat.",
  mohon:"Langkah memohon dan senarai dokumen ikut kategori anda.",rujuk:"Kelayakan anda kurang jelas? AI rujuk kes kepada pegawai ambilan."};
function show(name,focus){if(TABS.indexOf(name)<0)name="cari";
  [].forEach.call(document.querySelectorAll(".nv-tab"),function(t){var on=t.getAttribute("data-tab")==name;t.setAttribute("aria-selected",on?"true":"false");t.tabIndex=on?0:-1;E(t.getAttribute("aria-controls")).hidden=!on;if(on&&focus)t.focus()});
  E("nv-hint").textContent=HINT[name];
  try{var u=new URL(location.href);if(name=="cari")u.searchParams.delete("tab");else u.searchParams.set("tab",name);history.replaceState(null,"",u)}catch(e){}}
function tabs(){var T=[].slice.call(document.querySelectorAll(".nv-tab"));
  T.forEach(function(t,i){t.addEventListener("click",function(){show(t.getAttribute("data-tab"))});
    t.addEventListener("keydown",function(e){var n=T.length,k=e.key,j=k=="ArrowRight"?(i+1)%n:k=="ArrowLeft"?(i+n-1)%n:k=="Home"?0:k=="End"?n-1:-1;if(j<0)return;e.preventDefault();show(T[j].getAttribute("data-tab"),true)})});
  document.addEventListener("click",function(e){var a=e.target.closest("[data-goto]");if(!a)return;e.preventDefault();show(a.getAttribute("data-goto"));window.scrollTo({top:E("nv-tabs").offsetTop-20,behavior:reduced()?"auto":"smooth"})});
  show(new URLSearchParams(location.search).get("tab")||"cari")}

/* ---------- Cara mohon + dokumen ---------- */
var KAT=[["AA","SPM"],["AB","Sijil Politeknik"],["AD","Sijil Kolej Komuniti"],["AR","IKM / PERDA"],["AT","SKM Tahap 2 / 3"],["AQ","SVM"],["AC","Sijil Khas (OKU)"],["PV","PVMA"],["AZ","APEL"],["AI","IGCSE"],["ZA","Micro Credential"]];
var DOC={ic:"MyKad (depan & belakang)",foto:"Gambar berukuran pasport",spm:"Slip keputusan SPM",sbs:"Sijil berhenti sekolah",trans:"Transkrip akademik",sijil:"Sijil tamat pengajian",skm:"Sijil SKM",pvma:"Sijil PVMA",oku:"Kad OKU (JKM)",apel:"Sijil APEL / Penyata Pencapaian",majikan:"Surat pengesahan majikan",igcse:"Sijil IGCSE",spmbm:"Slip BM & Sejarah SPM",gaji:"Pengesahan pendapatan (jika B40)"};
var REQ={AA:["spm","sbs"],PV:["spm","pvma"],AB:["trans","sijil","spm"],AD:["trans","sijil","spm"],AR:["trans","sijil","spm"],AQ:["trans","sijil","spm"],AT:["skm","spm"],AC:["oku"],AZ:["apel","majikan"],AI:["igcse","spmbm"],ZA:[]};
var STEPS=[["🎯","Semak kelayakan","Guna tab Cari & Kelayakan. Pilih 3 program yang anda layak.","cari"],["📎","Sediakan dokumen","Imbas dokumen di bawah. PDF atau JPG, maksimum 2 MB setiap satu.",null],
  ["📝","Isi e-Borang","Log masuk dengan MyKad. Isi maklumat, pilih program, muat naik dokumen.","eborang"],["🔍","Semak status","Keputusan diumumkan melalui e-Semak. Simpan nombor MyKad anda.",null],
  ["✉️","Terima tawaran","Terima tawaran dalam tempoh yang ditetapkan. Jika tidak, tempat diberi kepada calon lain.",null],["🏫","Daftar","Bawa dokumen asal pada hari pendaftaran di kampus.",null]];
var NV={kat:"AA",tick:{}};
function mohon(){var el=E("nv-mohon");if(!el)return;
  var docs=["ic","foto"].concat(REQ[NV.kat]).concat(["gaji"]),done=docs.filter(function(d){return NV.tick[NV.kat+d]}).length,p=Math.round(done/docs.length*100);
  el.innerHTML='<div class="nv-card"><b class="nv-l">Kategori kemasukan anda</b><div class="nv-chips">'+KAT.map(function(k){return'<button type="button" class="nv-chip'+(NV.kat==k[0]?" on":"")+'" data-kat="'+k[0]+'">'+H(k[1])+"</button>"}).join("")+"</div></div>"+
  '<div class="nv-2col"><div class="nv-card"><h3>Langkah memohon</h3><ol class="nv-steps">'+STEPS.map(function(s,i){var link=s[3]=="cari"?' <a href="#" data-goto="cari">Buka →</a>':s[3]=="eborang"?' <a href="../eborang/">Buka replika →</a>':"";return'<li><span class="nv-ico">'+s[0]+'</span><div><b>'+(i+1)+". "+H(s[1])+"</b><p>"+H(s[2])+link+"</p></div></li>"}).join("")+"</ol></div>"+
  '<div class="nv-card"><h3>Senarai semak dokumen</h3><div class="nv-prog"><div class="nv-bar"><i style="width:'+p+'%"></i></div><span>'+done+"/"+docs.length+" sedia</span></div>"+
  '<ul class="nv-docs">'+docs.map(function(d){var k=NV.kat+d,on=!!NV.tick[k];return'<li><label><input type="checkbox" data-doc="'+d+'"'+(on?" checked":"")+"> "+H(DOC[d])+(d=="gaji"?' <small>pilihan</small>':"")+"</label></li>"}).join("")+"</ul>"+
  (p==100?'<p class="nv-ok">✓ Semua dokumen sedia. Anda boleh isi e-Borang.</p>':'<p class="nv-mut">Tanda dokumen yang sudah ada. Pilihan anda disimpan dalam pelayar sahaja.</p>')+
  '<a class="nv-btn" href="../eborang/">📝 Cuba Saringan Kendiri e-Borang</a></div></div>';
}

/* ---------- Rujuk pegawai (eskalasi) ---------- */
var CASE=[["setara","Sijil luar negara / setara","Kesetaraan sijil perlu disahkan oleh pegawai.","Unit Ambilan · Kesetaraan",2],
  ["oku","Calon OKU, syarat khas","Syarat boleh dilonggarkan ikut jenis kecacatan.","Unit Ambilan · OKU",1],
  ["hampir","Hampir layak (kurang 1 syarat)","Ada laluan lain, seperti program persediaan atau rayuan.","Unit Ambilan · Kelayakan",2],
  ["lama","SPM / sijil lebih 10 tahun","Pengalaman kerja mungkin dikira melalui APEL.","Unit APEL",3],
  ["dua","Dua kelayakan (cth SPM + SKM)","Kategori mana lebih baik perlu dinilai.","Unit Ambilan · Kelayakan",2],
  ["lain","Lain-lain","Pegawai akan baca dan jawab.","Unit Ambilan",3]];
var RJ={c:"hampir",list:[]};
function rujuk(){var el=E("nv-rujuk");if(!el)return;var c=CASE.filter(function(x){return x[0]==RJ.c})[0];
  el.innerHTML='<div class="nv-2col"><div class="nv-card"><h3>Kes kelayakan kurang jelas</h3><p class="nv-mut">AI tidak meneka bila syarat kabur. Kes dirujuk kepada pegawai, dengan ringkasan yang sudah disediakan.</p>'+
  '<b class="nv-l">Jenis kes</b><div class="nv-chips">'+CASE.map(function(x){return'<button type="button" class="nv-chip'+(RJ.c==x[0]?" on":"")+'" data-case="'+x[0]+'">'+H(x[1])+"</button>"}).join("")+"</div>"+
  '<label class="nv-l" for="nv-q">Terangkan situasi anda</label><textarea id="nv-q" rows="3" placeholder="cth: Saya dapat C untuk Matematik, kurang satu kredit Sains untuk Diploma Elektrik."></textarea>'+
  '<div class="nv-ai"><b>✨ Analisis AI</b><p>'+H(c[2])+'</p><p class="nv-mut">Dihantar ke: <b>'+H(c[3])+"</b> · Sasaran jawapan: <b>"+c[4]+" hari bekerja</b></p></div>"+
  '<button type="button" class="nv-btn" data-act="rujuk">📨 Rujuk kepada pegawai</button><p class="nv-mut">Demo: tiket disimpan dalam halaman ini sahaja.</p></div>'+
  '<div class="nv-card"><h3>Tiket saya</h3>'+(RJ.list.length?'<ul class="nv-tix">'+RJ.list.map(function(t){return'<li><div><b>'+t.id+"</b> · "+H(t.c)+"<br><small>"+H(t.to)+" · dijangka "+t.eta+'</small></div><span class="nv-pill">Dalam semakan</span></li>'}).join("")+"</ul>":'<p class="nv-mut">Belum ada tiket.</p>')+"</div></div>"}
function addDays(n){var d=new Date(2026,11,11),k=0;while(k<n){d.setDate(d.getDate()+1);if(d.getDay()%6)k++}return("0"+d.getDate()).slice(-2)+"/"+("0"+(d.getMonth()+1)).slice(-2)+"/"+d.getFullYear()}

/* ---------- Events ---------- */
function onClick(e){var b=e.target.closest("button");if(!b)return;
  if(b.hasAttribute("data-kat")){NV.kat=b.getAttribute("data-kat");mohon();return}
  if(b.hasAttribute("data-case")){RJ.c=b.getAttribute("data-case");var q=E("nv-q").value;rujuk();E("nv-q").value=q;return}
  if(b.getAttribute("data-act")=="rujuk"){var c=CASE.filter(function(x){return x[0]==RJ.c})[0];RJ.list.unshift({id:"AMB-"+(26120+RJ.list.length*7+41),c:c[1],to:c[3],eta:addDays(c[4])});rujuk()}}
function onChange(e){var t=e.target;if(t.hasAttribute("data-doc")){NV.tick[NV.kat+t.getAttribute("data-doc")]=t.checked;mohon()}}
function init(){if(!E("nv-tabs"))return;tabs();mohon();rujuk();
  ["nv-mohon","nv-rujuk"].forEach(function(id){E(id).addEventListener("click",onClick);E(id).addEventListener("change",onChange)})}
if(document.readyState=="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();
