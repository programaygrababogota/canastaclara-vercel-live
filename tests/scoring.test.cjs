const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm'),path=require('path');
function load(){
 const ctx=vm.createContext({console,URL,URLSearchParams,AbortController,setTimeout,clearTimeout,Date,Blob,localStorage:{getItem(){return null},setItem(){}}});
 const read=f=>fs.readFileSync(path.join(__dirname,'..','js',f),'utf8');
 vm.runInContext(read('data.js')+read('api.js')+';this.api={computeSellos,productScore,sancionesFor,reactive,watch,CompareStore,Catalog}',ctx);
 return ctx.api;
}
const ids=(api,p)=>Array.from(api.computeSellos(p).filter(s=>s.aplica===true).map(s=>s.id));
test('sellos use Res. 2492/2022 relative thresholds',()=>{
 const api=load();
 // 100 kcal, 6 g azúcar = 24 % energía -> azúcares
 assert.deepEqual(ids(api,{categories:'en:biscuits',nutriments:{'energy-kcal_100g':100,sugars_100g:6,'saturated-fat_100g':0,'trans-fat_100g':0,sodium_100g:0.05}}),['azucares']);
 // 9 g = 9 % de la energía (bajo el umbral)
 assert.deepEqual(ids(api,{nutriments:{'energy-kcal_100g':400,sugars_100g:9,'saturated-fat_100g':1,'trans-fat_100g':0,sodium_100g:0.1}}),[]);
 // sodio: 300 mg/100 g en sólido aunque sea <1 mg/kcal
 assert.deepEqual(ids(api,{nutriments:{'energy-kcal_100g':500,sugars_100g:0,'saturated-fat_100g':0,'trans-fat_100g':0,sodium_100g:0.3}}),['sodio']);
 // energía en kJ
 assert.deepEqual(ids(api,{nutriments:{energy_100g:418.4,sugars_100g:6,'saturated-fat_100g':0,'trans-fat_100g':0,sodium_100g:0}}),['azucares']);
 // bebida sin energía: 40 mg/100 ml
 assert.deepEqual(ids(api,{categories:'en:beverages',nutriments:{'energy-kcal_100g':0,sugars_100g:0,'saturated-fat_100g':0,'trans-fat_100g':0,sodium_100g:0.04}}),['sodio']);
 // no existen sellos de calorías ni cafeína
 assert.ok(!api.computeSellos({nutriments:{}}).some(s=>/calor|cafe/i.test(s.id)));
 assert.equal(api.computeSellos({nutriments:{}}).find(s=>s.id==='azucares').aplica,null);
});
test('edulcorantes por ingrediente o aditivo',()=>{
 const api=load();
 assert.ok(ids(api,{nutriments:{},ingredients_text:'agua, sucralosa'}).includes('edulcorantes'));
 assert.ok(ids(api,{nutriments:{},additives_tags:['en:e951']}).includes('edulcorantes'));
});
test('semáforo: niveles, datos insuficientes y componentes del puntaje',()=>{
 const api=load();
 const good=api.productScore({nutriscore_grade:'a',nova_group:1,nutriments:{'energy-kcal_100g':50,sugars_100g:1}});
 assert.equal(good.level,'verde');assert.ok(good.score>=70&&good.score<=100);
 const bad=api.productScore({nutriscore_grade:'e',nova_group:4,nutriments:{'energy-kcal_100g':500,sugars_100g:40,'saturated-fat_100g':20,'trans-fat_100g':0,sodium_100g:1},additives_tags:['en:e102']});
 assert.equal(bad.level,'rojo');assert.ok(bad.score<45);
 assert.equal(api.productScore({}).level,'nd');assert.equal(api.productScore({}).score,null);
 assert.ok(api.productScore({nutriscore_grade:'<b>',nova_group:9,nutriments:{}}).level==='nd');
});
test('sanciones se asocian por palabra completa y nombre normalizado',()=>{
 const api=load();
 assert.equal(api.sancionesFor('ALPINA PRODUCTOS ALIMENTICIOS S.A. BIC')[0].id,'alpina-2013');
 assert.equal(api.sancionesFor('Hacienda San Mateo')[0].id,'lactosuero-2025');
 assert.equal(api.sancionesFor('Alpinas Express').length,0);
 assert.equal(api.sancionesFor('').length,0);
 for(const s of api.sancionesFor('gloria'))assert.match(s.url,/^https:\/\//);
});
test('estado reactivo notifica cambios y se desuscribe al salir del DOM',()=>{
 const api=load();let calls=0;
 const node={isConnected:true};
 api.watch(api.CompareStore,()=>calls++,node);
 api.CompareStore.a={code:'1'};assert.equal(calls,1);
 api.CompareStore.a=api.CompareStore.a;assert.equal(calls,1);
 node.isConnected=false;api.CompareStore.b={code:'2'};assert.equal(calls,1);
 api.CompareStore.b={code:'3'};assert.equal(calls,1);
});
