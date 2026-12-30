const {test}=require('node:test');const assert=require('node:assert/strict');
const {validTerm,parseWorks,parseColombia}=require('../lib/research');
const handler=require('../api/research');
const item={type:'journal-article',title:['Safety of sucralose (E 955) in food'],DOI:'10.2903/j.efsa.2026.9854',publisher:'EFSA',published:{'date-parts':[[2026]]},funder:[{name:'Example funder'}]};
test('metadata uses exact ingredient words, fixed DOI destinations, type and EFSA prefix',()=>{
 const data={message:{items:[item,{...item,DOI:'10.1000/example'},{...item,title:['Safety of neosucralose'],DOI:'10.1000/other'},{...item,DOI:'https://evil.example'},{...item,type:'posted-content',DOI:'10.1000/preprint'},item]}};
 const refs=parseWorks(data,['sucralose']);assert.equal(refs.length,2);assert.equal(refs[0].url,'https://doi.org/10.2903/j.efsa.2026.9854');assert.equal(refs[0].year,2026);assert.deepEqual(refs[0].funders,['Example funder']);assert.equal(parseWorks(data,['sucralose'],true).length,1);
 assert.throws(()=>parseWorks({},['sucralose']));
 assert.equal(parseWorks({message:{items:[{...item,'update-to':[{type:'retraction'}]}]}},['sucralose']).length,0);
});
test('Colombian links match a component title and stay on official HTTPS host',()=>{
 const refs=parseColombia('<h1>SEAB</h1><main><a href="/biblioteca/sucralosa">Concepto sucralosa</a><a href="https://evil.example">sucralosa</a><a href="http://www.invima.gov.co/x">sucralosa</a><a href="/generic">Actas generales</a></main>',['sucralosa']);assert.equal(refs.length,1);assert.match(refs[0].url,/^https:\/\/www.invima.gov.co\//);assert.match(refs[0].scope,/Documento del INVIMA/);
 assert.throws(()=>parseColombia('<h1>Access denied</h1>',[]));
});
test('research API validates repeated, oversized, control and malformed terms and read-only methods',async()=>{
 for(const query of [{q:['sugar','salt']},{q:'x'},{q:'a'.repeat(121)},{q:'salt\n'},{q:'salt',alias:['x']},{q:'salt',code:'../../x'}]){
  const res={setHeader(){},status(code){this.code=code;return this;},json(data){this.data=data;return this;}};await handler({method:'GET',query},res);assert.equal(res.code,400);
 }
 const res={setHeader(){},status(code){this.code=code;return this;},json(){return this;}};await handler({method:'POST',query:{}},res);assert.equal(res.code,405);assert.equal(validTerm('ácido cítrico'),true);
});
test('provider failures are not reported as empty successful research',async()=>{
 const original=global.fetch;global.fetch=async()=>{throw new Error('offline');};
 try{const {collectResearch}=require('../lib/research');const result=await collectResearch('sucralose','sucralosa','e955');assert.equal(result.sources.length,3);assert.ok(result.sources.every(s=>s.status==='unavailable'));}finally{global.fetch=original;}
});
test('research renderer escapes titles, rejects hostile destinations and keeps summaries on outage',async()=>{
 const fs=require('node:fs'),vm=require('node:vm');const target={isConnected:true,innerHTML:''};const ctx=vm.createContext({URL,URLSearchParams,ADDITIVES:{},esc:v=>String(v).replace(/</g,'&lt;').replace(/>/g,'&gt;'),fetchJSON:async()=>({checkedAt:new Date().toISOString(),sources:[{id:'doi',status:'ok',references:[{title:'<script>bad</script>',url:'https://doi.org/10.1000/example',funders:[]},{title:'evil',url:'javascript:alert(1)'}]}]}),errorBox:()=>'<p>Fuente no disponible</p>'});
 vm.runInContext(fs.readFileSync(require.resolve('../js/official.js'),'utf8'),ctx);ctx.target=target;
 await vm.runInContext('renderResearch(target,"sucralose")',ctx);assert.match(target.innerHTML,/&lt;script&gt;/);assert.ok(!target.innerHTML.includes('javascript:'));assert.match(target.innerHTML,/15 mg/);assert.match(target.innerHTML,/no garantiza la independencia/);
 ctx.fetchJSON=async()=>{throw new Error('offline');};await vm.runInContext('renderResearch(target,"aspartame")',ctx);assert.match(target.innerHTML,/fenilcetonuria/);assert.match(target.innerHTML,/Fuente no disponible/);
});
