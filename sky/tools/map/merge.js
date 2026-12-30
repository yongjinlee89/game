/* 2. 조각을 이어 붙인다: node sky/tools/map/merge.js [받은 폴더] */
const fs=require('fs'),DIR=process.argv[2]||require('os').tmpdir()+'/sky_dem',P=require('./png.js'),W=11*256,H=new Float32Array(W*W);let mn=1e9,mx=-1e9;for(let x=433;x<=443;x++)for(let y=196;y<=206;y++){const t=P.read(fs.readFileSync(`${DIR}/${x}_${y}.png`));for(let j=0;j<256;j++)for(let i=0;i<256;i++){const k=(j*256+i)*t.c,v=t.d[k]*256+t.d[k+1]+t.d[k+2]/256-32768;H[((y-196)*256+j)*W+(x-433)*256+i]=v;mn=Math.min(mn,v);mx=Math.max(mx,v)}}
fs.writeFileSync(DIR+'/dem.f32',Buffer.from(H.buffer));console.log(W,'x',W,'최저',mn,'최고',mx);
