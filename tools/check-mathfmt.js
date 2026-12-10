/* node tools/check-mathfmt.js : the OpenStax-style equation pass (shared games/brand/mathfmt.v1.js, MF in page-src.html)
   changes the look only. For every generator, topic, "Fix my mistakes" set, Step Map and the reference cards it runs the
   same transforms the page runs (MF.ts on prompts, options, hints, reasons, slips and step prompts; MF.disp on worked
   answers) and fails if ddMath.verify finds changed wording or broken tags, a centered line is empty, nested or inside an
   option, or a letter that is not a variable here is italic (the neutron n in ¹₀n or a drawn nuclide, an element, a unit). */
const fs=require('fs'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..',process.argv[2]||'index.html'),'utf8');
if (/\(\?<[=!]/.test(html)) { console.log('FAIL index.html has a regex lookbehind: iOS Safari before 16.4 cannot parse it and the whole script fails'); process.exit(1); }
const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
global.window={};global.matchMedia=()=>({matches:false});
const M=require('../../games/brand/mathfmt.v1.js');window.ddMath=M;
(0,eval)(scripts.slice(0,2).join('\n;\n').replace('const GEN={','var GEN={')+';Object.assign(globalThis,{GEN,TOPICS,topicQ,SLIPS,stepsOf,REFERENCE,MF})');
let n=0,fails=0,eqs=0,frs=0,its=0;const bad=m=>{if(fails++<30)console.log('FAIL',m)};
const VARS=['n','Z','A','E','m','c'];
function look(before,after,where,block){n++;
 const v=M.verify(before,after);if(v.length)bad(where+': '+v.join('; ')+' :: '+String(before).slice(0,160));
 if(/<span class="dd-eq">(?:<span class="dd-nw">)?\s*<\/span>/.test(after))bad(where+': empty centered line');
 if(!block&&after.includes('dd-eq'))bad(where+': centered line inside a short text/option');
 {const stack=[];let max=0;for(const t of after.match(/<span\b[^>]*>|<\/span>/g)||[]){if(t[1]==='/')stack.pop();else{stack.push(t.includes('dd-eq'));max=Math.max(max,stack.filter(Boolean).length)}}if(max>1)bad(where+': centered line inside a centered line')}
 for(const m of after.matchAll(/<i class="dd-v">([^<]*)<\/i>/g)){its++;const x=m[1],pre=after.slice(Math.max(0,m.index-60),m.index),post=after.slice(m.index+m[0].length,m.index+m[0].length+24);
  if(!VARS.includes(x))bad(where+': italic "'+x+'"');
  if(x==='n'&&(/[₀-₉]$|class="sy"[^>]*>$|p → $|\d p, \d+ $/.test(pre)||/^ Neutron|^ → p/.test(post)))bad(where+': neutron n in italic :: '+pre.slice(-30)+'|'+post);
  if(['A','E','m','c'].includes(x)&&!/^ [−+=]|^ stays|^ same|^\)|^<i class="dd-v">c|^²/.test(post))bad(where+': italic '+x+' outside A − Z / E = mc² :: '+post)}
 eqs+=(after.match(/class="dd-eq"/g)||[]).length;frs+=(after.match(/class="dd-fr"/g)||[]).length}
const gens=Object.assign({},GEN);delete gens.quiz;
Object.keys(TOPICS).forEach(t=>gens['topic:'+t]=()=>topicQ(t));Object.keys(SLIPS).forEach(k=>gens['fix:'+k]=SLIPS[k][1]);
for(const [k,g] of Object.entries(gens))for(let i=0;i<300;i++){let q;try{q=g()}catch(e){bad(k+' throws '+e.message);break}
 const all=[q,q.next].filter(Boolean);
 for(const x of all){
  for(const [f,t] of [['prompt',x.prompt],['hint',x.hint],...(x.options||[]).map(o=>['option',o]),...Object.values(x.whys||{}).map(o=>['reason',o]),...(x.slips||[]).map(s=>['slip',s[1]])])if(t&&typeof t==='string')look(t,MF.ts(t),k+' '+f,false);
  for(const f of ['why','why1'])if(x[f])look(x[f],MF.disp(x[f]),k+' '+f,true);
  const S=x.type==='num'&&stepsOf(x);if(S)S.steps.forEach((st,j)=>look(st.p,MF.ts(st.p),k+' step '+j,false))}}
REFERENCE.forEach(([t,d])=>look(d,MF.ts(d),'reference '+t,false));
/* hand-picked lines */
for(const [w,want] of [['n = 24.0 h ÷ 6.00 h = 4 half-lives. 16.0 mCi × (½)<sup>4</sup> = 1.00 mCi.',2],['For example ²₁H + ³₁H → ⁴₂He + ¹₀n. Fusion powers the Sun.',1],['Top: 237 = 233 + 4. Bottom: 93 = 91 + 2.',2]]){
 const o=MF.disp(w);look(w,o,'sample',true);const c=(o.match(/class="dd-eq"/g)||[]).length;if(c!==want)bad(`sample: ${c} centered lines, want ${want}: ${w}`)}
if(!/¹₀n<\/span>/.test(MF.disp('For example ²₁H + ³₁H → ⁴₂He + ¹₀n.')))bad('sample: neutron n in a nuclear equation must stay upright');
console.log(fails?`❌ ${fails} of ${n} mathfmt checks failed`:`✅ mathfmt: ${n} texts checked (${eqs} centered lines, ${frs} fractions, ${its} italic variables), wording unchanged`);
process.exit(fails?1:0);
