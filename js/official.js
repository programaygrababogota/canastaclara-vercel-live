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
 return `<div class="ext-links"><a class="ext-link" href="${OFFICIAL_LINKS.eu}" target="_blank" rel="noopener noreferrer">Unión Europea: condiciones de uso ↗</a><a class="ext-link" href="${OFFICIAL_LINKS.co}" target="_blank" rel="noopener noreferrer">Colombia: marco general ↗</a><a class="ext-link" href="https://www.efsa.europa.eu/en/data-report/chemical-hazards-database-openfoodtox" target="_blank" rel="noopener noreferrer">EFSA OpenFoodTox ↗</a>${studyLink(key)?`<a class="ext-link" href="${esc(studyLink(key))}">Consultar estudios</a><a class="ext-link" href="${esc('https://www.sciencedirect.com/search?'+new URLSearchParams({qs:researchTerm(key)+' food safety'}))}" target="_blank" rel="noopener noreferrer">ScienceDirect ↗</a>`:''}</div>`;
}
function researchUrl(value){try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password&&['doi.org','www.invima.gov.co'].includes(u.hostname)?u.href:null;}catch{return null;}}
function verifiedResearchSummary(query,key){
 const name=String(query).toLowerCase();
 const code=key||({'sucralose':'e955','sucralosa':'e955','aspartame':'e951','aspartamo':'e951','aspartame/aspartamo':'e951'}[name]);
 const entries={
  e955:{date:'16 de febrero de 2026',url:'https://www.efsa.europa.eu/en/plain-language-summary/re-evaluation-sucralose-e-955-food-additive',summary:'La EFSA mantuvo la ingesta diaria admisible de sucralosa en 15 mg por kg de peso corporal al día y no encontró motivos de preocupación en los usos y niveles autorizados en la Unión Europea. No pudo confirmar la seguridad de la ampliación propuesta a productos de panadería fina por la posible formación de compuestos clorados cuando se calienta durante mucho tiempo a altas temperaturas. Esta incertidumbre también aplica al horneado y a la fritura domésticos.'},
  e951:{date:'evaluación de 2013',url:'https://www.efsa.europa.eu/en/topics/topic/aspartame',summary:'La evaluación de la EFSA de 2013 consideró adecuada para la población general una ingesta diaria admisible de aspartamo de 40 mg por kg de peso corporal al día. Este valor no se aplica a personas con fenilcetonuria, que requieren un control estricto de la fenilalanina de la dieta.'}
 };
 const entry=entries[code];
 return `<section class="news-item"><h3>Resumen de la evaluación</h3>${entry?`<p>${esc(entry.summary)}</p><p class="field-hint">Resumen propio de una evaluación oficial de la Unión Europea (${esc(entry.date)}). Última revisión: 28 de noviembre de 2026.</p><a class="ext-link" href="${entry.url}" target="_blank" rel="noopener noreferrer">Leer la evaluación completa de la EFSA ↗</a>`:'<p>No hay un resumen disponible para este ingrediente. Consulte las referencias que aparecen a continuación.</p>'}<p class="field-hint">Una evaluación europea no equivale a una autorización en Colombia; para el caso colombiano se deben revisar los conceptos del INVIMA y la norma de cada categoría de alimento. La ingesta diaria admisible no es una recomendación de consumo y no permite evaluar un producto sin conocer la concentración del ingrediente y la exposición total.</p></section>`;
}
async function renderResearch(target,query,key=''){
 if(!target)return;
 const code=componentCode(key),alias=code?ADDITIVES[code]?.nombre||'':'';
 const summary=verifiedResearchSummary(query,code);
 target.innerHTML=summary+'<p>Consultando referencias…</p>';
 const params=new URLSearchParams({q:query,...(alias?{alias}:{}),...(code?{code}:{})});
 try{
  const data=await fetchJSON('/api/research?'+params,{timeout:25000});if(!target.isConnected)return;
  const labels={efsa:'Referencias de la EFSA',doi:'Publicaciones internacionales con DOI',co:'Sala Especializada de Alimentos y Bebidas del INVIMA'};
  const count=id=>data.sources.find(s=>s.id===id)?.references.length||0;
  target.innerHTML=summary+`<h3>Referencias encontradas</h3><p>Para «${esc(query)}» se encontraron ${count('efsa')} referencias de la EFSA, ${count('doi')} publicaciones internacionales con DOI y ${count('co')} enlaces en el portal del INVIMA. Una misma publicación puede aparecer en las dos primeras listas.</p><p class="notice">Las referencias se seleccionan por su título; su contenido, su calidad y los conflictos de interés no se han evaluado. El DOI no garantiza la independencia de un estudio. Si no aparecen resultados, puede haber evidencia en otras fuentes, y tampoco debe interpretarse como ausencia de riesgo.</p><p class="field-hint">Esta búsqueda no es una revisión sistemática. Fecha de consulta: ${esc(timeLabel(data.checkedAt))}</p>${data.sources.map(source=>`<section class="news-item"><h3>${esc(labels[source.id]||source.id)}</h3><p>${source.status!=='ok'?'La fuente no está disponible en este momento.':source.references.length?'Referencias encontradas:':'No se encontraron referencias en esta consulta.'}</p>${source.references.map(ref=>researchUrl(ref.url)?`<article class="news-item"><h4><a href="${esc(researchUrl(ref.url))}" target="_blank" rel="noopener noreferrer">${esc(ref.title)} ↗</a></h4><p class="field-hint">${esc(ref.journal||'')} ${esc(ref.year||'')}. ${esc(ref.scope)}</p>${ref.doi?`<p class="mono">DOI: ${esc(ref.doi)}</p><p class="field-hint">Editorial: ${esc(ref.publisher||'No indicada')}. Entidades financiadoras: ${esc(ref.funders?.join('; ')||'no informados')}.</p>`:''}</article>`:'').join('')}${source.id==='co'?'<p>El portal reúne conceptos y actas oficiales. El contenido de cada documento debe consultarse directamente.</p><a class="ext-link" href="https://www.invima.gov.co/productos-vigilados/alimentos/sala-especializada" target="_blank" rel="noopener noreferrer">Consultar conceptos oficiales INVIMA ↗</a>':''}</section>`).join('')}<p class="field-hint">Los datos bibliográficos provienen de Crossref.</p>`;
 }catch{if(target.isConnected)target.innerHTML=summary+errorBox('No se pudo completar la consulta de investigación.','Mientras se restablece la consulta, use los enlaces a las fuentes originales.');}
}
function jurisdictionDisclosure(){return '<p class="field-hint"><span class="badge src">Unión Europea y Colombia</span> Documentos de cada jurisdicción. No constituyen una aprobación conjunta ni una clasificación oficial del riesgo.</p>';}
function componentEvidence(key){
 const code=componentCode(key);if(!code)return '';
 const base=code.replace(/[a-z]+$/,'');
 const ref=ADDITIVES[code]?.officialReference;
 return `<div class="official-component"><h4>${esc(code.toUpperCase())}: ${esc(ADDITIVES[code]?.nombre||SCIENCE_NAMES[code]||SCIENCE_NAMES[base]||'Sin ficha específica')}</h4>${ADDITIVES[code]?.nota?`<p>${esc(ADDITIVES[code].nota)}</p>`:''}${ref?`<blockquote class="official-extract">${esc(ref.title)}<br><span class="field-hint">EFSA, ${esc(ref.region)}</span></blockquote>`:'<p class="field-hint">No hay una referencia oficial específica registrada.</p>'}<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Unión Europea</th><th>Colombia</th></tr></thead><tbody><tr><td>La EFSA evalúa los aditivos y la Comisión Europea autoriza sus usos y límites.</td><td>Aplican la Resolución 2606 de 2009 y las normas de cada tipo de alimento.</td></tr></tbody></table></div><p class="field-hint">Para saber si un producto cumple la norma se necesitan la dosis y las condiciones de uso.</p>${referenceLinks(code)}</div>`;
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
   if(!ADDITIVES[key]){ADDITIVES[key]={nombre:match[2]||key.toUpperCase(),funcion:'Función no registrada',riesgo:'desconocido',nota:'Aditivo incluido a partir de una referencia de la EFSA. No tiene un grado de precaución asignado.',fuente:ref.url};added++;}
   ADDITIVES[key].officialReference={region:source.region,title:ref.title,url:ref.url,checkedAt:source.checkedAt};
  }
 }
 if(added&&typeof Catalog!=='undefined')Catalog.version++;
 return added;
}
function timeLabel(value){if(!value)return 'Fecha no indicada';const date=new Date(value);return Number.isFinite(date.getTime())?date.toLocaleString('es-CO'):'Fecha no indicada';}
function officialUrl(value){try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password&&['www.efsa.europa.eu','efsa.onlinelibrary.wiley.com','food.ec.europa.eu','normograma.invima.gov.co','www.invima.gov.co'].includes(u.hostname)?u.href:null;}catch{return null;}}
async function renderOfficialDocuments(target, keys=[]){
 if(!target)return;
 try{
  const data=await loadOfficial('documents');integrateOfficialComponents(data);if(!target.isConnected)return;
  target.innerHTML=`<p class="field-hint">Fecha de consulta: ${esc(timeLabel(data.fetchedAt))}</p>${data.sources.map(source=>`<div class="news-item"><h5>${esc(source.authority)} (${esc(source.region)})</h5><p>${source.status==='ok'?esc(source.title):'La fuente no está disponible en este momento.'}</p>${source.excerpt?`<blockquote class="official-extract">${esc(source.excerpt)}</blockquote>`:""}<p class="field-hint">${source.status==='ok'?'Documento consultado':'No se pudo consultar el documento'}</p>${officialUrl(source.url)?`<a class="ext-link" href="${esc(officialUrl(source.url))}" target="_blank" rel="noopener noreferrer">Consultar original ↗</a>`:''}${(source.references||[]).filter(ref=>keys.some(key=>new RegExp('\\bE\\s*'+key.slice(1)+'(?![\\da-z])','i').test(ref.title))).slice(0,8).map(ref=>officialUrl(ref.url)?`<p><a href="${esc(officialUrl(ref.url))}" target="_blank" rel="noopener noreferrer">${esc(ref.title)}</a></p>`:'').join('')}</div>`).join('')}<p class="notice">${esc(data.coverage)} La falta de referencias no indica que un aditivo esté autorizado ni que carezca de riesgo.</p>`;
 }catch{if(target.isConnected)target.innerHTML=errorBox('No se pudieron actualizar los documentos oficiales.','Los enlaces originales están disponibles en cada componente.');}
}
async function renderOfficialNews(target){
 try{
  const data=await loadOfficial('news');if(!target.isConnected)return;
  target.innerHTML=`<p class="field-hint">Fecha de consulta: ${esc(timeLabel(data.fetchedAt))}</p>${[...data.sources].sort((a,b)=>Number(b.id==='alerts')-Number(a.id==='alerts')).map(source=>`<section class="panel"><h3>${esc(source.authority)} (${esc(source.region)})</h3>${source.status!=='ok'?'<p class="error-box">Actualización pendiente. La fuente no está disponible en este momento.</p>':!(source.items||[]).length?'<p class="muted">No hay publicaciones sobre alimentos en esta consulta. Revise la fuente completa.</p>':source.items.slice(0,10).map(item=>`<article class="news-item"><h4>${officialUrl(item.url)?`<a href="${esc(officialUrl(item.url))}" target="_blank" rel="noopener noreferrer">${esc(item.title)} ↗</a>`:esc(item.title)}</h4><p class="field-hint">${esc(timeLabel(item.publishedAt))}, ${esc(item.region)}</p><p>${esc(item.summary)}</p><p class="field-hint">${esc(item.type)}</p></article>`).join('')}${officialUrl(source.url)?`<a class="ext-link" href="${esc(officialUrl(source.url))}" target="_blank" rel="noopener noreferrer">Fuente completa ↗</a>`:''}</section>`).join('')}`;
  clearTimeout(target.refreshTimer);target.refreshTimer=setTimeout(()=>{if(target.isConnected)renderOfficialNews(target);},900000);
 }catch{if(target.isConnected)target.innerHTML=errorBox('No se pudieron actualizar las noticias.','Consulte los portales oficiales en los enlaces de esta página.');}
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
 const entries=items.length?items:[{url:'#/noticias',title:'Noticias oficiales de alimentación de la EFSA y el INVIMA',region:''}];
 for(const item of entries){
  const link=document.createElement('a'),li=document.createElement('li');
  link.href=item.url==='#/noticias'?item.url:officialUrl(item.url);
  if(item.url!=='#/noticias'){link.target='_blank';link.rel='noopener noreferrer';}
  link.textContent=(item.region?item.region+': ':'')+item.title;link.title=link.textContent;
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
