/** CPU regression: actual distant silhouette paw trajectories and settling. */
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{buildSync}=createRequire(import.meta.resolve('vite'))('esbuild');
const code=buildSync({entryPoints:['src/scene-fauna-silhouettes.ts','src/scene-fauna-motion.ts'],bundle:true,platform:'node',format:'cjs',packages:'external',write:false,outdir:'qa',logLevel:'silent'}).outputFiles;
const load=name=>{const mod={exports:{}};new Function('require','module','exports',code.find(f=>f.path.endsWith(name+'.js')).text)(require,mod,mod.exports);return mod.exports};
const {faunaMapFallback,animateFallbackFauna}=load('scene-fauna-silhouettes'),{faunaProfiles}=load('scene-fauna-motion'),{Box3}=require('three');
for(const [species,p] of Object.entries(faunaProfiles)){
 const m=faunaMapFallback(species,0),rest=new Box3().setFromObject(m.root,true),baseHeight=p.height;
 assert.equal(m.legs.length,4);const stats={};
 let t=0,z=0;const inner=m.root.children[0],restY=inner.position.y;
 for(const clip of ['walk','trot','run']){
  const errors=[],angleChanges=[];let last=null;
  for(let i=0;i<180;i++){
   t+=1/60;const relative=p[clip]*.85;z+=relative*baseHeight/60;m.root.position.z=z;
   animateFallbackFauna(m,species,0,t,clip,relative);m.root.updateMatrixWorld(true);
   const ground=Math.min(...m.legs.map(l=>new Box3().setFromObject(l.shin,true).min.y)),angles=m.legs.flatMap(l=>[l.pivot.rotation.x,l.shin.rotation.x]);
   if(i>30){errors.push(Math.abs(ground-rest.min.y)/baseHeight);if(last)angleChanges.push(Math.max(...angles.map((a,k)=>Math.abs(a-last[k]))))}
   last=angles;
  }
  stats[clip]={meanGround:errors.reduce((a,b)=>a+b,0)/errors.length,maxGround:Math.max(...errors),maxAngleDelta:Math.max(...angleChanges)};
  assert(stats[clip].maxGround<.14,[species,clip,stats[clip]]);
  assert(stats[clip].maxAngleDelta<.48,[species,clip,stats[clip]]);
 }
 for(let i=0;i<120;i++){t+=1/60;animateFallbackFauna(m,species,0,t,'idle',0)}
 const settle=Math.max(...m.legs.flatMap(l=>[Math.abs(l.pivot.rotation.x),Math.abs(l.shin.rotation.x)]));
 assert(settle<1e-5&&Math.abs(inner.position.y-restY)<1e-6,[species,settle,inner.position.y-restY]);
 assert.equal(m.root.position.z,z);
 console.log(JSON.stringify({species,stats,settledAngle:settle}));
}
