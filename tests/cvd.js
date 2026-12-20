'use strict';
// Sight simulations for the colourblind test (Machado, Oliveira and Fernandes 2009, full strength) and a CIE Lab distance.
const M={
 protan:[[0.152286,1.052583,-0.204868],[0.114503,0.786281,0.099216],[-0.003882,-0.048116,1.051998]],
 deutan:[[0.367322,0.860646,-0.227968],[0.280085,0.672501,0.047413],[-0.011820,0.042940,0.968881]],
 tritan:[[1.255528,-0.076749,-0.178779],[-0.078411,0.930809,0.147602],[0.004733,0.691367,0.303900]],
};
const lin=v=>{v/=255;return v<=0.04045?v/12.92:Math.pow((v+0.055)/1.055,2.4);};
const gam=v=>{v=Math.max(0,Math.min(1,v));return 255*(v<=0.0031308?v*12.92:1.055*Math.pow(v,1/2.4)-0.055);};
function sim(rgb,kind){ if(kind==='normal') return rgb.slice(); const m=M[kind], l=rgb.map(lin); return m.map(r=>gam(r[0]*l[0]+r[1]*l[1]+r[2]*l[2])); }
function lab(rgb){ const l=rgb.map(lin);
 let x=(0.4124*l[0]+0.3576*l[1]+0.1805*l[2])/0.95047, y=0.2126*l[0]+0.7152*l[1]+0.0722*l[2], z=(0.0193*l[0]+0.1192*l[1]+0.9505*l[2])/1.08883;
 const f=t=>t>0.008856?Math.cbrt(t):7.787*t+16/116; x=f(x);y=f(y);z=f(z); return [116*y-16,500*(x-y),200*(y-z)]; }
function dist(a,b,kind){ const p=lab(sim(a,kind)), q=lab(sim(b,kind)); return Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]); }
module.exports={sim,lab,dist,KINDS:['protan','deutan','tritan']};
