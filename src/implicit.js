// Shared sampled signed distance field for GPU preview and CPU export.
export function fieldFromCanvas(canvas,depth,rounding,shape={}){
 const w=160,h=Math.max(16,Math.round(w*canvas.height/canvas.width)), c=document.createElement('canvas');c.width=w;c.height=h;
 const ctx=c.getContext('2d');ctx.drawImage(canvas,0,0,w,h);const pixels=ctx.getImageData(0,0,w,h).data;
 const mask=Array.from({length:w*h},(_,i)=>pixels[i*4+3]>127);
 function distance(target){const a=new Float32Array(w*h);for(let i=0;i<a.length;i++)a[i]=mask[i]===target?0:1e5;
 for(let pass=0;pass<2;pass++){const step=pass?-1:1;for(let y=pass?h-1:0;y>=0&&y<h;y+=step)for(let x=pass?w-1:0;x>=0&&x<w;x+=step){const i=y*w+x;for(const [dx,dy] of [[-step,0],[0,-step],[-step,-step],[step,-step]]){const xx=x+dx,yy=y+dy;if(xx>=0&&xx<w&&yy>=0&&yy<h)a[i]=Math.min(a[i],a[yy*w+xx]+Math.hypot(dx,dy));}}}return a;}
 const inside=distance(true),outside=distance(false),data=new Float32Array(w*h);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;data[(h-1-y)*w+x]=(inside[i]-outside[i])/w;}
 const aspect=h/w;
 function sample(x,y){const u=x*w+w/2-.5,v=y*w+h/2-.5;if(u<0||v<0||u>=w-1||v>=h-1)return Math.max(.001,Math.abs(x)-.49,Math.abs(y)-aspect/2+.01);const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,k=j*w+i;return (data[k]*(1-a)+data[k+1]*a)*(1-b)+(data[k+w]*(1-a)+data[k+w+1]*a)*b;}
 function sdf(x,y,z){const a0=(shape.twist||0)*z/depth, c=Math.cos(a0),s=Math.sin(a0),k=Math.max(.55,1+(shape.taper||0)*z/depth);const xx=(c*x-s*y)/k,yy=(s*x+c*y)/k;const a=sample(xx,yy)*k+rounding,b=Math.abs(z-(shape.wave||0)*Math.sin(x*20))-depth/2+rounding;return Math.hypot(Math.max(a,0),Math.max(b,0))+Math.min(Math.max(a,b),0)-rounding;}
 return {w,h,data,aspect,depth,rounding,sdf};
}
export function meshField(f){
 const nx=144,ny=Math.ceil(nx*f.aspect),nz=Math.max(12,Math.ceil(nx*(f.depth+.24))+6),lo=[-.85,-f.aspect/2-.4,-f.depth/2-.12],hi=[.85,f.aspect/2+.4,f.depth/2+.12],step=hi.map((v,i)=>(v-lo[i])/[nx,ny,nz][i]);
 const pos=[],norm=[],corners=[[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]],tet=[[0,5,1,6],[0,1,2,6],[0,2,3,6],[0,3,7,6],[0,7,4,6],[0,4,5,6]];
 const normal=p=>{const e=.001,g=p.map((_,i)=>{const a=p.slice(),b=p.slice();a[i]+=e;b[i]-=e;return f.sdf(...a)-f.sdf(...b);});const l=Math.hypot(...g)||1;return g.map(v=>v/l);};
 function tri(a,b,c){const n=normal(a),u=b.map((v,i)=>v-a[i]),v=c.map((v,i)=>v-a[i]);if((u[1]*v[2]-u[2]*v[1])*n[0]+(u[2]*v[0]-u[0]*v[2])*n[1]+(u[0]*v[1]-u[1]*v[0])*n[2]<0)[b,c]=[c,b];for(const p of [a,b,c]){pos.push(...p);norm.push(...normal(p));}}
 for(let z=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){const p=corners.map(c=>c.map((v,i)=>lo[i]+([x,y,z][i]+v)*step[i])),d=p.map(q=>f.sdf(...q));if(d.every(v=>v>=0)||d.every(v=>v<0))continue;
 const edge=(a,b)=>p[a].map((v,i)=>v+(p[b][i]-v)*d[a]/(d[a]-d[b]));
 for(const t of tet){const a=t.filter(i=>d[i]<0),b=t.filter(i=>d[i]>=0);if(a.length===1)tri(...b.map(j=>edge(a[0],j)));else if(b.length===1)tri(...a.map(j=>edge(b[0],j)));else if(a.length===2){const p0=edge(a[0],b[0]),p1=edge(a[0],b[1]),p2=edge(a[1],b[0]),p3=edge(a[1],b[1]);tri(p0,p1,p2);tri(p1,p3,p2);}}}
 return {pos:new Float32Array(pos),norm:new Float32Array(norm)};
}
export function exportGLB(mesh,color){const {pos,norm}=mesh;if(!pos.length)throw Error('Empty volume');const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(let i=0;i<pos.length;i++){const j=i%3;min[j]=Math.min(min[j],pos[i]);max[j]=Math.max(max[j],pos[i]);}
 const json={asset:{version:'2.0',generator:'TypeLab'},scene:0,scenes:[{nodes:[0]}],nodes:[{mesh:0}],meshes:[{primitives:[{attributes:{POSITION:0,NORMAL:1},material:0}]}],materials:[{pbrMetallicRoughness:{baseColorFactor:[...color,1],metallicFactor:0,roughnessFactor:.5}}],buffers:[{byteLength:pos.byteLength+norm.byteLength}],bufferViews:[{buffer:0,byteOffset:0,byteLength:pos.byteLength,target:34962},{buffer:0,byteOffset:pos.byteLength,byteLength:norm.byteLength,target:34962}],accessors:[{bufferView:0,componentType:5126,count:pos.length/3,type:'VEC3',min,max},{bufferView:1,componentType:5126,count:norm.length/3,type:'VEC3'}]};
 const j=new TextEncoder().encode(JSON.stringify(json)),n=(j.length+3)&~3,buf=new ArrayBuffer(28+n+pos.byteLength+norm.byteLength),v=new DataView(buf),u=new Uint8Array(buf);[0x46546c67,2,buf.byteLength,n,0x4e4f534a].forEach((x,i)=>v.setUint32(i*4,x,true));u.fill(32,20,20+n);u.set(j,20);v.setUint32(20+n,pos.byteLength+norm.byteLength,true);v.setUint32(24+n,0x004e4942,true);u.set(new Uint8Array(pos.buffer),28+n);u.set(new Uint8Array(norm.buffer),28+n+pos.byteLength);return new Blob([buf],{type:'model/gltf-binary'});}
