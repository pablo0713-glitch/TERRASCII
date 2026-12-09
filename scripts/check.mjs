/* node scripts/check.mjs [--browser]; browser checks expect localhost:3000. */
import {readdirSync,readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
function run(command,args){const result=spawnSync(command,args,{cwd:root,stdio:'inherit'});if(result.error)throw result.error;if(result.status!==0)process.exit(result.status||1);}
for(const file of readdirSync(root+'src').filter(file=>file.endsWith('.js')))run(process.execPath,['--check','src/'+file]);
for(const file of readdirSync(root+'tests').filter(file=>file.endsWith('.test.cjs')).sort())run(process.execPath,['tests/'+file]);
run(process.execPath,['scripts/build.mjs']);
const html=readFileSync(root+'dist/TERRASCII.html','utf8');
if(/<script\s+src=|<link[^>]+href=["'](?:src|styles)\//i.test(html))throw Error('Portable build has unresolved local dependencies');
if(process.argv.includes('--browser'))for(const file of readdirSync(root+'tests').filter(file=>file.endsWith('_smoke.py')).sort())run('python3',['tests/'+file]);
console.log('All requested checks passed.');
