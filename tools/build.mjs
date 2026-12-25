// 建置：node tools/build.mjs（--watch 監看）
import * as esbuild from 'esbuild';import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');process.chdir(root);
fs.rmSync('assets/js',{recursive:true,force:true});
const o={entryPoints:{app:'src/app.js'},bundle:true,format:'esm',splitting:true,minify:true,target:'es2022',outdir:'assets/js',chunkNames:'[name]-[hash]',loader:{'.css':'css'},alias:{tone:'./node_modules/tone/build/esm/index.js'},legalComments:'eof',logLevel:'warning'};
if(process.argv.includes('--watch')){const c=await esbuild.context(o);await c.watch();}
else{await esbuild.build(o);sw();}
function walk(d){return fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(d+'/'+e.name):[d+'/'+e.name]);}
function sw(){const files=['index.html','manifest.webmanifest',...walk('assets'),...walk('css')].sort(),h=crypto.createHash('sha1');files.forEach(f=>h.update(fs.readFileSync(f)));const v=h.digest('hex').slice(0,10);
fs.writeFileSync('sw.js',fs.readFileSync('tools/sw.template.js','utf8').replace('__VERSION__',v).replace('__FILES__',JSON.stringify(['./',...files.map(f=>'./'+f)],null,1)));const t=files.reduce((a,f)=>a+fs.statSync(f).size,0);console.log('版本',v,'檔案',files.length,(t/1e6).toFixed(2)+' MB');}
