/* Micro-C courses for Kursus Pendek (POLYCC AI): ranking and college lookup over window.PX_MICROC_DATA
   (real data copied from the Micro-C portal by tools/microc_extract.mjs). Load after microc-data.js, before px.js. */
(function(){
"use strict";
var D=window.PX_MICROC_DATA;if(!D)return;
var FEE=200,PORTAL="https://ambilan.mypolycc.edu.my/MCV2/";
function url(id){return PORTAL+"course_detail.asp?id="+id+"#senarai_pakej"}
// Same scale as the demo courses in px.js runPsh, so both lists can be merged and sorted together.
// The open-to-all (+2) and real-course (+1) bonuses only apply when the course matches an interest,
// so with no interest picked the demo courses that suit the profile still come first.
function rank(a){return D.courses.map(function(c){var fit=a.tt[c.field]||0,s=fit;if(a.has&&!fit)s=-1;if(fit>0)s+=(a.profile!="oku"?2:0)+1;var over=FEE>a.budget;s+=over?-2:1;var inState=!!(a.state&&c.states[a.state]);if(inState)s+=1;return{course:c,s:s,over:over,inState:inState}}).sort(function(x,y){return y.s-x.s})}
function flat(c,states){var out=[];states.forEach(function(st){c.states[st].forEach(function(p){out.push({state:st,college:p.college,pakej:p.pakej,modules:p.modules})})});return out}
function collegesIn(c,st,nb){var all=Object.keys(c.states);
 if(st&&c.states[st])return{mode:"same",states:[st],colleges:flat(c,[st])};
 var near=st?(nb[st]||[]).filter(function(s){return c.states[s]}):[];
 if(near.length)return{mode:"near",states:near,colleges:flat(c,near)};
 return{mode:"any",states:all,colleges:flat(c,all)}}
window.PXMicroC={data:D,FEE:FEE,url:url,rank:rank,collegesIn:collegesIn};
})();
