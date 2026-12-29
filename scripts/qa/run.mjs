import { spawn } from 'node:child_process'
import { realpathSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { tmpdir } from 'node:os'
import { randomBytes } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { createRequire, isBuiltin } from 'node:module'
const repo = realpathSync(join(dirname(fileURLToPath(import.meta.url)), '../..'))
const requireFromRepo = createRequire(join(repo,'package.json'))
const resolvePackages = {name:'compose-qa-native-deps',setup(build){
  // Production IPC imports this helper at module load; the QA-only bundle
  // never needs to spawn PowerShell or touch the desktop clipboard.
  build.onResolve({filter:/powershell$/},args=>{
    if(args.path.startsWith('.'))return {path:'qa-no-powershell',namespace:'qa-blocked'}
  })
  build.onLoad({filter:/.*/,namespace:'qa-blocked'},()=>({contents:
    'const denied=()=>{throw new Error("QA PowerShell blocked")}; export const psHost={run:denied,dispose:()=>{}}; export const getSystemPowerShellPath=denied; export const getWritableCwd=denied;'
    ,loader:'js'}))
  build.onResolve({filter:/^[^./]/},args=>{
    if(args.kind==='entry-point')return;
    if(args.path==='electron'||isBuiltin(args.path))return {path:args.path,external:true}
    return {path:requireFromRepo.resolve(args.path),external:true}
  })
}}
const token = randomBytes(16).toString('hex')
const root = join(realpathSync(tmpdir()), 'PLIUM-QA-' + token)
mkdirSync(root)
writeFileSync(join(root, 'qa-marker.txt'), token)
writeFileSync(join(root, 'package.json'), JSON.stringify({name:'plium-qa',version:'1.0.0',main:'main.cjs'}))
writeFileSync(join(root, 'qa.html'), '<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'"><title>PLIUM isolated QA</title>')
await build({entryPoints:[join(repo,'electron/main/qaHarness.ts')],outfile:join(root,'main.cjs'),bundle:true,platform:'node',format:'cjs',plugins:[resolvePackages],external:['electron'],logLevel:'warning'})
await build({entryPoints:[join(repo,'electron/preload/index.ts')],outfile:join(root,'preload.cjs'),bundle:true,platform:'node',format:'cjs',external:['electron'],logLevel:'warning'})
console.log('QA directory:',root)
if(process.argv.includes('--build-only'))process.exit(0)
const exe=join(repo,'node_modules/electron/dist/electron.exe')
for(const phase of ['write','read']){
  const env={...process.env,PLIUM_QA_ROOT:root,PLIUM_QA_TOKEN:token,PLIUM_QA_PHASE:phase,NODE_PATH:join(repo,'node_modules')}
  delete env.ELECTRON_RUN_AS_NODE
  const code=await new Promise((resolve,reject)=>{
    const child=spawn(exe,[root],{env,windowsHide:true,stdio:'inherit'})
    const timer=setTimeout(()=>{child.kill();reject(new Error('QA timed out: '+phase))},60000)
    child.once('error',e=>{clearTimeout(timer);reject(e)})
    child.once('exit',c=>{clearTimeout(timer);resolve(c)})
  })
  const receipt=JSON.parse(readFileSync(join(root,phase+'-receipt.json'),'utf8'))
  console.log(JSON.stringify(receipt,null,2))
  if(code!==0||!receipt.ok)throw new Error('QA failed: '+phase)
}
console.log('PASS: isolated two-process PLIUM QA; synthetic receipt directory retained.')
