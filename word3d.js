/* STARSHOPPING 3D үг. Зураг (word.webp) → үсэг бүрийн хавтгайг хөөлгөж жинхэнэ гүнтэй тор болгоно → WebGL-ээр эргүүлнэ.
   Гадны сан байхгүй. WebGL ажиллахгүй бол доорх <img> хэвээрээ үлдэнэ. */
(function(){
var B=[[4,105.5],[117,95.3],[219.8,108.1],[335.4,95.3],[438.2,85.6],[531.3,95],[633.8,97.6],[738.9,87.8],[834.2,91.2],[932.9,51.4],[991.8,99.5],[1098.8,97.2]];
var VS='attribute vec3 p;attribute vec3 n;attribute vec2 c;uniform vec2 V;uniform float A[12];uniform float T;varying vec2 u;varying vec3 N,N0;varying float lx;'+
'void main(){u=p.xy/V;float a=A[int(c.y+.5)],s=sin(a),k=cos(a);vec3 q=vec3(p.x-c.x,p.y-V.y*.5,p.z);q=vec3(q.x*k+q.z*s,q.y,q.z*k-q.x*s);'+
'float t=cos(T),r=sin(T);q=vec3(q.x,q.y*t-q.z*r,q.z*t+q.y*r);float w=1.-q.z/900.;N0=n;N=vec3(n.x*k+n.z*s,n.y,n.z*k-n.x*s);lx=c.x/V.x;'+
'vec2 o=vec2(c.x-V.x*.5,0.)+q.xy/w;gl_Position=vec4(o.x/(V.x*.5),-o.y/(V.y*.5),-q.z/200.,1.);}';
var FS='precision highp float;uniform sampler2D X;uniform float S,K;varying vec2 u;varying vec3 N,N0;varying float lx;'+
'float b(float v,float a,float c,float s){return smoothstep(a-s,a+s,v)*(1.-smoothstep(c-s,c+s,v));}'+
'vec3 env(vec3 n){vec3 r=vec3(2.*n.z*n.x,-2.*n.z*n.y,2.*n.z*n.z-1.);float y=r.y+.12*sin(3.*r.x),x=r.x;'+
'vec3 c=mix(vec3(.42,.40,.60),vec3(.80,.78,.88),smoothstep(-.8,.8,y));c=mix(c,vec3(.42,.86,.82),smoothstep(.25,.8,-x)*.8);c=mix(c,vec3(.98,.80,.68),smoothstep(.25,.8,x)*.8);'+
'c=mix(c,vec3(.36,.22,.95),b(x+y*.5,-.28,.02,.12)*.8);c=mix(c,vec3(.98,.25,.85),b(x+y*.5,.06,.24,.10)*.8);return c;}'+
'void main(){vec3 n=normalize(N),m=normalize(N0);m.z=abs(m.z);vec4 t=texture2D(X,u-m.xy*pow(1.-m.z,2.)*vec2(5./1200.,5./213.));vec3 f=n;if(f.z<0.)f.z=-f.z;'+
'vec3 c=t.rgb/max(t.a,.001);vec3 e=env(f)-env(m);e*=min(1.,.22/max(.001,-min(e.r,min(e.g,e.b))));e=mix(vec3(dot(e,vec3(.3,.59,.11))),e,.4);c+=e*.7;c=mix(c,env(f)*.95+.03,smoothstep(.12,.5,f.z-m.z)*.9);float g=f.x*.75-f.y*.35-S;c+=vec3(1.,.97,.95)*exp(-g*g*60.)*.38*smoothstep(.2,.7,f.z);'+
'c*=mix(1.,mix(.5,1.,smoothstep(.0,.45,f.z)),K);float L=dot(c,vec3(.3,.59,.11));c=mix(vec3(L),c,1.+.15*K);c=mix(c,c*c*(1.9-.9*c),K*.6);gl_FragColor=vec4(clamp(c,0.,1.),1.);}';
var M=null;
function mesh(img){
  var W=img.naturalWidth,H=img.naturalHeight,g=2,w=Math.floor(W/g),h=Math.floor(H/g),c=document.createElement('canvas');c.width=w;c.height=h;
  var x=c.getContext('2d',{willReadFrequently:true});x.drawImage(img,0,0,w,h);var d=x.getImageData(0,0,w,h).data,U=new Float32Array(w*h),a=new Float32Array(w*h),i,k,X,Y;
  for(i=0;i<w*h;i++)U[i]=d[i*4+3]/255;
  for(k=0;k<5;k++){for(Y=1;Y<h-1;Y++)for(X=1;X<w-1;X++){i=Y*w+X;a[i]=(4*U[i]+2*(U[i-1]+U[i+1]+U[i-w]+U[i+w])+U[i-w-1]+U[i-w+1]+U[i+w-1]+U[i+w+1])/16}if(k<4)U.set(a)}U.fill(0);
  for(k=0;k<170;k++)for(Y=1;Y<h-1;Y++)for(X=1;X<w-1;X++){i=Y*w+X;if(a[i]<.5)continue;U[i]+=1.86*((U[i-1]+U[i+1]+U[i-w]+U[i+w]+4)/4-U[i]);if(U[i]<0)U[i]=0;}
  var P=[],I=[],f=.78;
  B.forEach(function(b,L){var x0=Math.max(1,Math.floor((b[0]-3)/g)),x1=Math.min(w-2,Math.ceil((b[0]+b[1]+3)/g)),cx=b[0]+b[1]/2,id={};
    function put(px,py,z,gx,gy,nz){var l=Math.hypot(gx,gy,nz)||1;P.push((px+.5)*g,(py+.5)*g,z,gx/l,gy/l,nz/l,cx,L);return P.length/8-1}
    function v(q,s){var key=s+'_'+q;if(key in id)return id[key];var z=Math.sqrt(U[q])*f*g;return id[key]=put(q%w,q/w|0,z*s,(U[q-1]-U[q+1])/2*f*f*g,(U[q-w]-U[q+w])/2*f*f*g,2*z*s)}
    function e(p,q,s){var key=s+'_'+Math.min(p,q)+'e'+Math.max(p,q);if(key in id)return id[key];var t=(.5-a[p])/(a[q]-a[p]),G=function(r){return[a[r-1]-a[r+1],a[r-w]-a[r+w]]},m=G(p),n=G(q); /* хүрээний яг цэг */
      return id[key]=put((p%w)*(1-t)+(q%w)*t,(p/w|0)*(1-t)+(q/w|0)*t,0,m[0]*(1-t)+n[0]*t,m[1]*(1-t)+n[1]*t,0)}
    for(Y=2;Y<h-3;Y++)for(X=Math.max(2,x0);X<Math.min(w-3,x1);X++){i=Y*w+X;var c4=[i,i+1,i+w+1,i+w];if(Math.max(a[i],a[i+1],a[i+w],a[i+w+1])<.5)continue;
      for(var s=-1;s<2;s+=2){var y=[];for(k=0;k<4;k++){var A=c4[k],C=c4[(k+1)%4],iA=a[A]>=.5,iC=a[C]>=.5;if(iA)y.push(v(A,s));if(iA!==iC)y.push(e(A,C,s))}for(k=1;k<y.length-1;k++)I.push(y[0],y[k],y[k+1])}}});
  return{P:new Float32Array(P),I:new Uint32Array(I),W:W,H:H};
}
/* өнгийг үсгийн ирмэгээс гадагш тэлнэ (эргэхэд хар толбо гарахгүй), хэмжээг 2-ын зэрэгт (mipmap) */
function tex(img){var c=document.createElement('canvas');c.width=1024;c.height=256;var x=c.getContext('2d'),r,k;x.imageSmoothingQuality='high';x.drawImage(img,0,0,1024,256);x.globalCompositeOperation='destination-over';
  for(r=1;r<=8;r*=2)for(k=0;k<8;k++)x.drawImage(c,Math.cos(k*.785)*r,Math.sin(k*.785)*r);x.fillStyle='#b9a7b6';x.fillRect(0,0,1024,256);return c}
function start(el){
  var img=el.querySelector('img'),cv=document.createElement('canvas'),gl=cv.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:false,preserveDrawingBuffer:!!el.dataset.keep});
  if(!gl||!gl.getExtension('OES_element_index_uint'))return;
  var m;try{m=M||(M=mesh(img))}catch(e){return}
  function sh(t,s){var o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw gl.getShaderInfoLog(o);return o}
  var p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,VS));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(p);gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,m.P,gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,m.I,gl.STATIC_DRAW);
  [['p',3,0],['n',3,12],['c',2,24]].forEach(function(q){var l=gl.getAttribLocation(p,q[0]);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,q[1],gl.FLOAT,false,32,q[2])});
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,tex(img));gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  var uA=gl.getUniformLocation(p,'A[0]'),uT=gl.getUniformLocation(p,'T'),uS=gl.getUniformLocation(p,'S'),uK=gl.getUniformLocation(p,'K');gl.uniform2f(gl.getUniformLocation(p,'V'),m.W,m.H);
  gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);
  function size(k){var r=el.getBoundingClientRect(),w=Math.max(60,Math.min(1600,Math.round((k||r.width*(window.devicePixelRatio||1)*2))));if(cv.width!==w){cv.width=w;cv.height=Math.round(w*m.H/m.W);gl.viewport(0,0,cv.width,cv.height)}var cw=k?k/2:r.width;gl.uniform1f(uK,Math.max(0,Math.min(1,(620-cw)/320)));}
  var A=new Float32Array(12),spin=-1;
  function draw(t){for(var i=0;i<12;i++){var a=Math.sin(t*.9-i*.42)*.44;if(spin>=0){var q=(t-spin-i*.07)/1.25;if(q>0&&q<1){q=q<.5?4*q*q*q:1-Math.pow(2-2*q,3)/2;a+=q*Math.PI*2}}A[i]=a}
    if(spin>=0&&t-spin>2.3)spin=-1;gl.uniform1fv(uA,A);gl.uniform1f(uT,Math.sin(t*.6)*.10);gl.uniform1f(uS,((t*.28)%3.2)-1.6);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.drawElements(gl.TRIANGLES,m.I.length,gl.UNSIGNED_INT,0)}
  size();var t0=0,last=0,on=true,still=matchMedia('(prefers-reduced-motion: reduce)').matches,raf=0;
  function loop(n){raf=0;if(!on||document.hidden)return;if(!t0)t0=n;if(spin>=0||n-last>30){last=n;draw((n-t0)/1000)}raf=requestAnimationFrame(loop)}
  function go(){if(!raf&&!still&&on&&!document.hidden)raf=requestAnimationFrame(loop)}
  cv.setAttribute('aria-hidden','true');draw(0);el.appendChild(cv);el.classList.add('live');
  if(!still){spin=.25;el.addEventListener('pointerenter',function(){if(spin<0&&t0)spin=(performance.now()-t0)/1000})}
  cv.addEventListener('webglcontextlost',function(e){e.preventDefault();on=false;el.classList.remove('live');cv.remove()});
  if('IntersectionObserver'in window)new IntersectionObserver(function(e){on=e[0].isIntersecting;go()}).observe(el);
  document.addEventListener('visibilitychange',go);addEventListener('resize',function(){size();if(still)draw(0)});go();
  el.word3d={draw:draw,size:size,canvas:cv,tris:m.I.length/3,spin:function(t){spin=t}};
}
window.ssWord=function(el){var i=el.querySelector('img');if(i.complete&&i.naturalWidth)start(el);else i.addEventListener('load',function(){start(el)},{once:true})};
})();
