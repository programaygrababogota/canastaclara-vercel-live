"use strict";
const OFFICIAL_LINKS={
 eu:'https://food.ec.europa.eu/food-safety/food-improvement-agents/additives/database_en',
 efsa:'https://www.efsa.europa.eu/en/topics/topic/food-additives',
 co:'https://normograma.invima.gov.co/compilacion/docs/resolucion_minproteccion_2606_2009.htm',
};
const SCIENCE_NAMES={e100:'curcumin',e102:'tartrazine',e104:'quinoline yellow',e110:'sunset yellow FCF',e120:'carmine',e122:'carmoisine',e124:'ponceau 4R',e129:'allura red',e133:'brilliant blue FCF',e150d:'ammonia caramel',e202:'potassium sorbate',e211:'sodium benzoate',e220:'sulfur dioxide',e250:'sodium nitrite',e251:'sodium nitrate',e300:'ascorbic acid',e320:'butylated hydroxyanisole',e321:'butylated hydroxytoluene',e322:'lecithin',e330:'citric acid',e338:'phosphoric acid',e407:'carrageenan',e412:'guar gum',e415:'xanthan gum',e420:'sorbitol',e421:'mannitol',e433:'polysorbate 80',e450:'diphosphates',e451:'triphosphates',e452:'polyphosphates',e471:'mono diglycerides fatty acids',e475:'polyglycerol esters fatty acids',e476:'polyglycerol polyricinoleate',e500:'sodium carbonates',e621:'monosodium glutamate',e627:'disodium guanylate',e631:'disodium inosinate',e635:'disodium ribonucleotides',e950:'acesulfame potassium',e951:'aspartame',e952:'cyclamate',e954:'saccharin',e955:'sucralose',e960:'steviol glycosides',e967:'xylitol',e1442:'hydroxypropyl distarch phosphate'};
function componentCode(key){return /^e\d{3,4}[a-z]{0,3}$/i.test(key||'')?key.toLowerCase():null;}
function researchTerm(key){const code=componentCode(key);return code?(SCIENCE_NAMES[code]||SCIENCE_NAMES[code.replace(/[a-z]+$/,'')]||code.toUpperCase()):key;}
function studyLink(key){return componentCode(key)?ingredientStudyLink(researchTerm(key)):null;}
function ingredientStudyLink(name){return '#/investigar?'+new URLSearchParams({q:String(name||'').slice(0,120)}).toString();}
function referenceLinks(key){
 return `<div class="ext-links"><a class="ext-link" href="${OFFICIAL_LINKS.eu}" target="_blank" rel="noopener noreferrer">UE · condiciones de uso ↗</a><a class="ext-link" href="${OFFICIAL_LINKS.co}" target="_blank" rel="noopener noreferrer">Colombia · marco general ↗</a><a class="ext-link" href="https://www.efsa.europa.eu/en/data-report/chemical-hazards-database-openfoodtox" target="_blank" rel="noopener noreferrer">EFSA · OpenFoodTox ↗</a>${studyLink(key)?`<a class="ext-link" href="${esc(studyLink(key))}">Investigar este componente →</a><a class="ext-link" href="${esc('https://www.sciencedirect.com/search?'+new URLSearchParams({qs:researchTerm(key)+' food safety'}))}" target="_blank" rel="noopener noreferrer">ScienceDirect · búsqueda externa ↗</a>`:''}</div>`;
}
function researchUrl(value){try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password&&['doi.org','www.invima.gov.co'].includes(u.hostname)?u.href:null;}catch{return null;}}
function verifiedResearchSummary(query,key){
 const name=String(query).toLowerCase();
 const code=key||({'sucralose':'e955','sucralosa':'e955','aspartame':'e951','aspartamo':'e951','aspartame/aspartamo':'e951'}[name]);
 const entries={
  e955:{date:'16 de febrero de 2026',url:'https://www.efsa.europa.eu/en/plain-language-summary/re-evaluation-sucralose-e-955-food-additive',summary:'EFSA mantuvo la ingesta diaria admisible de sucralosa en 15 mg por kg de peso corporal al día y no encontró preocupación de seguridad para los usos y niveles evaluados actualmente autorizados en la UE. No pudo confirmar la seguridad de la ampliación propuesta a productos de panadería fina por la posible formación de compuestos clorados al calentar durante mucho tiempo a altas temperaturas. Esa incertidumbre también alcanza al horneado o fritura domésticos.'},
  e951:{date:'evaluación de 2013, descrita en el portal de EFSA',url:'https://www.efsa.europa.eu/en/topics/topic/aspartame',summary:'La evaluación de EFSA de 2013 consideró protectora para la población general una ingesta diaria admisible de aspartamo de 40 mg por kg de peso corporal al día. Este valor no se aplica a personas con fenilcetonuria, que requieren un control estricto de la fenilalanina de la dieta.'}
 };
 const entry=entries[code];
 return `<section class="news-item"><h3>Qué dice la fuente, en lenguaje claro</h3>${entry?`<p>${esc(entry.summary)}</p><p class="field-hint">Síntesis editorial de una evaluación oficial · UE · ${esc(entry.date)}. Revisada para esta versión el 28 de noviembre de 2026; no se actualiza automáticamente.</p><a class="ext-link" href="${entry.url}" target="_blank" rel="noopener noreferrer">Leer la evaluación EFSA y sus límites ↗</a>`:'<p>No hay una síntesis científica revisada para este ingrediente. Se muestran referencias para consultar; no se generan conclusiones a partir de sus títulos.</p>'}<p class="field-hint">Colombia: los conceptos de INVIMA y el marco general deben contrastarse con la categoría, dosis y uso concreto. No se ha verificado una conclusión colombiana específica para este ingrediente. Una evaluación europea no equivale a autorización en Colombia. La ingesta admisible no es una recomendación de consumo ni permite evaluar este producto sin conocer su concentración y exposición total.</p></section>`;
}
async function renderResearch(target,query,key=''){
 if(!target)return;
 const code=componentCode(key),alias=code?ADDITIVES[code]?.nombre||'':'';
 const summary=verifiedResearchSummary(query,code);
 target.innerHTML=summary+'<p>Consultando referencias actualizadas…</p>';
 const params=new URLSearchParams({q:query,...(alias?{alias}:{}),...(code?{code}:{})});
 try{
  const data=await fetchJSON('/api/research?'+params,{timeout:25000});if(!target.isConnected)return;
  const labels={efsa:'Unión Europea · EFSA (metadatos vía Crossref)',doi:'Literatura con DOI · Crossref (internacional)',co:'Colombia · INVIMA / Sala Especializada de Alimentos y Bebidas'};
  const count=id=>data.sources.find(s=>s.id===id)?.references.length||0;
  target.innerHTML=summary+`<h3>Referencias encontradas</h3><p>Para «${esc(query)}» se recuperaron ${count('efsa')} referencias EFSA, ${count('doi')} publicaciones internacionales con DOI y ${count('co')} enlaces coincidentes en el portal colombiano consultado. Puede haber duplicados entre EFSA y literatura internacional.</p><p class="notice">Este resumen describe referencias, no conclusiones de seguridad. No se han leído los textos completos ni verificado dosis, calidad metodológica o conflictos de interés. Un DOI o una editorial no garantizan independencia. Sin coincidencias no significa sin evidencia ni sin riesgo.</p><p class="field-hint">Consulta: ${esc(timeLabel(data.checkedAt))}. Coincidencia por nombre o código en el título; cobertura limitada, no revisión sistemática.</p>${data.sources.map(source=>`<section class="news-item"><h3>${esc(labels[source.id]||source.id)}</h3><p>${source.status!=='ok'?'Fuente temporalmente no disponible; consulta no verificada.':source.references.length?'Referencias coincidentes para revisar:':'Sin coincidencias específicas en esta consulta limitada.'}</p>${source.references.map(ref=>researchUrl(ref.url)?`<article class="news-item"><h4><a href="${esc(researchUrl(ref.url))}" target="_blank" rel="noopener noreferrer">${esc(ref.title)} ↗</a></h4><p class="field-hint">${esc(ref.journal||'')} ${esc(ref.year||'')} · ${esc(ref.scope)}</p>${ref.doi?`<p class="mono">DOI: ${esc(ref.doi)}</p><p class="field-hint">Editorial: ${esc(ref.publisher||'No indicada')}. Financiadores declarados en metadatos: ${esc(ref.funders?.join('; ')||'No informados; no implica ausencia de financiación')}.</p>`:''}</article>`:'').join('')}${source.id==='co'?'<p>El portal reúne conceptos y actas oficiales; no es una base de ensayos clínicos. No se han analizado los PDF ni verificado una autorización individual.</p><a class="ext-link" href="https://www.invima.gov.co/productos-vigilados/alimentos/sala-especializada" target="_blank" rel="noopener noreferrer">Consultar conceptos oficiales INVIMA ↗</a>':''}</section>`).join('')}<p class="field-hint">Crossref aporta metadatos, no texto completo. Las referencias internacionales no se atribuyen a la UE ni a Colombia sin verificar su procedencia.</p>`;
 }catch{if(target.isConnected)target.innerHTML=summary+errorBox('No se pudo completar la consulta de investigación.','Las fuentes originales siguen disponibles en los enlaces. No se infiere ausencia de evidencia.');}
}
function jurisdictionDisclosure(){return '<p class="field-hint"><span class="badge src">UE + Colombia · marcos de referencia</span> Procedencia de los documentos, no una aprobación conjunta ni una clasificación oficial del riesgo. EFSA evalúa; Comisión Europea/Estados miembros autorizan. Colombia aplica su propio marco y condiciones.</p>';}
function componentEvidence(key){
 const code=componentCode(key);if(!code)return '';
 const base=code.replace(/[a-z]+$/,'');
 return `<div class="official-component"><h4>${esc(code.toUpperCase())} · ${esc(ADDITIVES[code]?.nombre||SCIENCE_NAMES[code]||SCIENCE_NAMES[base]||'Componente sin ficha específica')}</h4>${jurisdictionDisclosure()}${ADDITIVES[code]?.officialReference?`<p class="field-hint">Extracción específica · ${esc(ADDITIVES[code].officialReference.region)} · EFSA</p><blockquote class="official-extract">${esc(ADDITIVES[code].officialReference.title)}</blockquote>`:'<p class="field-hint">Referencia específica del componente: no verificada en ambas jurisdicciones.</p>'}<p class="muted">Presencia declarada por Open Food Facts; faltan concentración, exposición y condiciones de uso para evaluar seguridad o cumplimiento de este producto.</p><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Unión Europea</th><th>Colombia</th></tr></thead><tbody><tr><td>Evaluación científica: EFSA. Autorización y usos: Comisión Europea / Estados miembros; lista de la Unión y condiciones por alimento.</td><td>Marco general: Resolución 2606 de 2009. Deben comprobarse las condiciones y dosis aplicables en las normas específicas.</td></tr><tr><td>Estado de este producto: no evaluado por CanastaClara; consultar categoría y límites.</td><td>Estado de este producto: no evaluado por CanastaClara; coincidencias INVIMA por marca no acreditan este componente.</td></tr></tbody></table></div>${referenceLinks(code)}</div>`;
}
let officialRequests={};
function loadOfficial(mode){
 const cached=officialRequests[mode];
 if(!cached || Date.now()-cached.time>=900000){
  const promise=fetchJSON('/api/official?mode='+mode).catch(error=>{delete officialRequests[mode];throw error;});
  officialRequests[mode]={time:Date.now(),promise};
 }
 return officialRequests[mode].promise;
}
function integrateOfficialComponents(data){
 let added=0;
 for(const source of data.sources||[]){
  if(source.id!=='efsa'||source.status!=='ok')continue;
  for(const ref of source.references||[]){
   const match=ref.title.match(/^E\s*(\d{3,4}[a-z]?)\b[\s–—:-]*(.*)$/i);
   if(!match)continue;
   const key='e'+match[1].toLowerCase();
   if(!ADDITIVES[key]){ADDITIVES[key]={nombre:match[2]||key.toUpperCase(),funcion:'Referencia detectada en EFSA; función pendiente de revisión',riesgo:'desconocido',nota:'Referencia oficial recuperada dinámicamente; no se infiere riesgo ni autorización.',fuente:ref.url};added++;}
   ADDITIVES[key].officialReference={region:source.region,title:ref.title,url:ref.url,checkedAt:source.checkedAt};
  }
 }
 return added;
}
function timeLabel(value){if(!value)return 'Fecha no indicada';const date=new Date(value);return Number.isFinite(date.getTime())?date.toLocaleString('es-CO'):'Fecha no indicada';}
function officialUrl(value){try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password&&['www.efsa.europa.eu','efsa.onlinelibrary.wiley.com','food.ec.europa.eu','normograma.invima.gov.co','www.invima.gov.co'].includes(u.hostname)?u.href:null;}catch{return null;}}
async function renderOfficialDocuments(target, keys=[]){
 if(!target)return;
 try{
  const data=await loadOfficial('documents');integrateOfficialComponents(data);if(!target.isConnected)return;
  target.innerHTML=`<p class="field-hint">Consulta del servidor: ${esc(timeLabel(data.fetchedAt))}. Revalidación nominal cada 15 minutos (puede haber desfase de caché); no es fecha de entrada en vigor de una norma.</p>${data.sources.map(source=>`<div class="news-item"><h5>${esc(source.region)} · ${esc(source.authority)}</h5><p>${source.status==='ok'?esc(source.title):'Fuente temporalmente no disponible.'}</p>${source.excerpt?`<blockquote class="official-extract">${esc(source.excerpt)}</blockquote>`:""}<p class="field-hint">${source.status==='ok'?'Documento recuperado · huella '+esc(source.fingerprint):'Actualización no verificada'}</p>${officialUrl(source.url)?`<a class="ext-link" href="${esc(officialUrl(source.url))}" target="_blank" rel="noopener noreferrer">Consultar original ↗</a>`:''}${(source.references||[]).filter(ref=>keys.some(key=>new RegExp('\\bE\\s*'+key.slice(1)+'(?![\\da-z])','i').test(ref.title))).slice(0,8).map(ref=>officialUrl(ref.url)?`<p><a href="${esc(officialUrl(ref.url))}" target="_blank" rel="noopener noreferrer">${esc(ref.title)}</a> · referencia coincidente; revisar su alcance</p>`:'').join('')}</div>`).join('')}<p class="notice">${esc(data.coverage)} Una huella identifica el texto recuperado; no interpreta cambios legales. La ausencia de referencias no prueba autorización ni ausencia de riesgo.</p>`;
 }catch{if(target.isConnected)target.innerHTML=errorBox('No se pudieron actualizar los documentos oficiales.','Los enlaces originales están disponibles en cada componente.');}
}
async function renderOfficialNews(target){
 try{
  const data=await loadOfficial('news');if(!target.isConnected)return;
  target.innerHTML=`<p class="field-hint">Consultado: ${esc(timeLabel(data.fetchedAt))}. Revalidación del servidor cada 15 minutos.</p><p class="notice">${esc(data.coverage)} Las noticias no actualizan automáticamente las conclusiones de seguridad de un producto.</p>${[...data.sources].sort((a,b)=>Number(b.id==='alerts')-Number(a.id==='alerts')).map(source=>`<section class="panel"><h3>${esc(source.region)} · ${esc(source.authority)}</h3>${source.status!=='ok'?'<p class="error-box">Actualización pendiente: fuente temporalmente no disponible.</p>':!(source.items||[]).length?'<p class="muted">Listado alimentario sin entradas recuperadas en esta consulta. Fuente completa disponible debajo.</p>':source.items.slice(0,10).map(item=>`<article class="news-item"><h4>${officialUrl(item.url)?`<a href="${esc(officialUrl(item.url))}" target="_blank" rel="noopener noreferrer">${esc(item.title)} ↗</a>`:esc(item.title)}</h4><p class="field-hint">${esc(timeLabel(item.publishedAt))} · ${esc(item.region)}</p><p>${esc(item.summary)}</p><p class="field-hint">${esc(item.type)}</p></article>`).join('')}${officialUrl(source.url)?`<a class="ext-link" href="${esc(officialUrl(source.url))}" target="_blank" rel="noopener noreferrer">Fuente completa ↗</a>`:''}</section>`).join('')}`;
  clearTimeout(target.refreshTimer);target.refreshTimer=setTimeout(()=>{if(target.isConnected)renderOfficialNews(target);},900000);
 }catch{if(target.isConnected)target.innerHTML=errorBox('No se pudieron actualizar noticias.','Los portales oficiales siguen disponibles en los enlaces inferiores.');}
}

function headlineItems(data){
 const all=(data.sources||[]).filter(s=>s.status==='ok').flatMap(s=>(s.items||[]).map(item=>({...item,sourceId:s.id})));
 const sorted=all.filter(item=>officialUrl(item.url)).sort((a,b)=>Number(b.sourceId==='alerts')-Number(a.sourceId==='alerts')||(Date.parse(b.publishedAt)||0)-(Date.parse(a.publishedAt)||0));
 const seen=new Set();return sorted.filter(item=>{if(seen.has(item.url))return false;seen.add(item.url);return true;}).slice(0,5);
}
function renderNewsBanner(target,items){
 const ticker=document.getElementById('newsTicker');
 const signature=items.map(item=>item.url+'|'+item.title).join('\n');
 if(target.dataset.signature===signature)return;
 target.dataset.signature=signature;
 const group=document.createElement('ul');group.className='ticker-group';
 const entries=items.length?items:[{url:'#/noticias',title:'Noticias oficiales de alimentación · EFSA e INVIMA',region:''}];
 for(const item of entries){
  const link=document.createElement('a'),li=document.createElement('li');
  link.href=item.url==='#/noticias'?item.url:officialUrl(item.url);
  if(item.url!=='#/noticias'){link.target='_blank';link.rel='noopener noreferrer';}
  link.textContent=(item.region?item.region+' · ':'')+item.title;link.title=link.textContent;
  li.append(link);group.append(li);
 }
 // Visual duplicate keeps pointer links usable; only the original is in keyboard/AT order.
 const copy=group.cloneNode(true);copy.classList.add('ticker-copy');copy.setAttribute('aria-hidden','true');
 copy.querySelectorAll('a').forEach(link=>link.setAttribute('tabindex','-1'));
 target.replaceChildren(group,copy);
 // Identical group widths give a seamless 50% translation. Keep readable speed.
 target.style.setProperty('--ticker-duration',Math.max(40,group.scrollWidth/32)+'s');
 ticker.dataset.ready=items.length>0?'true':'false';
}
function initNewsBanner(){
 const ticker=document.getElementById('newsTicker'),button=document.getElementById('tickerPause');
 if(!ticker||!button)return;
 button.addEventListener('click',()=>{
  const paused=ticker.dataset.paused!=='true';ticker.dataset.paused=String(paused);
  button.setAttribute('aria-pressed',String(paused));
  button.setAttribute('aria-label',paused?'Reanudar titulares animados':'Pausar titulares animados');
  button.textContent=paused?'Seguir':'Pausa';
 });
}
async function updateNewsBanner(){
 const target=document.getElementById('tickerTrack');if(!target)return;
 try{const data=await loadOfficial('news');renderNewsBanner(target,headlineItems(data));}
 catch{renderNewsBanner(target,[]);}
}
