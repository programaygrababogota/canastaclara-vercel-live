const {load}=require('cheerio');
const CO_URL='https://www.invima.gov.co/productos-vigilados/alimentos/sala-especializada';
const normalize=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
function validTerm(value){return typeof value==='string'&&value.trim().length>=2&&value.length<=120&&!/[\x00-\x1f<>]/.test(value);}
function text(value,max=500){const $=load(String(value||''));$('script,style').remove();return $.text().replace(/\s+/g,' ').trim().slice(0,max);}
function matches(title,terms){const hay=' '+normalize(title)+' ';return terms.some(term=>{const needle=normalize(term);return needle.length>=2&&hay.includes(' '+needle+' ');});}
async function retrieve(url,json=false){
 const response=await fetch(url,{headers:{Accept:json?'application/json':'text/html','User-Agent':'CanastaClara/1.5 (food research references)'},redirect:'error',signal:AbortSignal.timeout(7000)});
 if(!response.ok)throw new Error('upstream');
 let size=0,body='';const decoder=new TextDecoder();
 for await(const chunk of response.body){size+=chunk.byteLength;if(size>2000000)throw new Error('size');body+=decoder.decode(chunk,{stream:true});}
 body+=decoder.decode();return json?JSON.parse(body):body;
}
function parseWorks(data,terms,efsa=false){
 if(!Array.isArray(data?.message?.items))throw new Error('Invalid metadata');
 const seen=new Set();return data.message.items.flatMap(work=>{
  const title=text(work.title?.[0]);const doi=work.DOI;
  if(work.type!=='journal-article'||!matches(title,terms)||typeof doi!=='string'||!/^10\.\d{4,9}\/\S+$/i.test(doi)||/[<>"\x00-\x1f]/.test(doi)||seen.has(doi.toLowerCase())||(efsa&&!doi.startsWith('10.2903/'))||work['update-to']?.some(update=>/retract|withdraw/i.test(update.type||'')))return [];
  seen.add(doi.toLowerCase());
  return [{title,doi,url:'https://doi.org/'+encodeURI(doi).replace(/[?#]/g,encodeURIComponent),publisher:text(work.publisher,160),journal:text(work['container-title']?.[0],160),year:work.published?.['date-parts']?.[0]?.[0]||null,scope:efsa?'Evaluación EFSA · UE':'Publicación internacional · origen e independencia no verificados',funders:(work.funder||[]).map(f=>text(f.name,160)).slice(0,5)}];
 }).slice(0,6);
}
function parseColombia(html,terms){
 const $=load(html);const title=text($('h1').first().text());if(!title||/access denied|just a moment/i.test(title))throw new Error('Invalid official page');
 const refs=[],seen=new Set();$('main a[href],article a[href]').each((_,a)=>{
  const label=text($(a).text());let url;try{url=new URL($(a).attr('href'),CO_URL);}catch{return;}
  if(!matches(label,terms)||url.protocol!=='https:'||url.hostname!=='www.invima.gov.co'||url.username||url.password||seen.has(url.href))return;
  seen.add(url.href);refs.push({title:label,url:url.href,scope:'Enlace coincidente en INVIMA; contenido del documento no analizado'});
 });return refs.slice(0,6);
}
const cache=new Map();
async function collectResearch(query,alias='',code=''){
 const key=JSON.stringify([query,alias,code]);const old=cache.get(key);if(old&&Date.now()-old.time<900000)return old.value;
 const terms=[query,alias,code,code.replace(/^e/i,'E ')].filter(Boolean);
 async function works(efsa){
  const url=new URL('https://api.crossref.org/works');url.search=new URLSearchParams({'query.title':query+' food safety',rows:'20',filter:'type:journal-article'+(efsa?',prefix:10.2903':''),select:'DOI,title,type,publisher,container-title,published,funder,update-to'}).toString();
  try{return {id:efsa?'efsa':'doi',status:'ok',references:parseWorks(await retrieve(url.href,true),terms,efsa)};}catch{return {id:efsa?'efsa':'doi',status:'unavailable',references:[]};}
 }
 // Crossref's public pool allows one concurrent request. Keep these sequential.
 const coPromise=retrieve(CO_URL).then(html=>({id:'co',status:'ok',url:CO_URL,references:parseColombia(html,terms)})).catch(()=>({id:'co',status:'unavailable',url:CO_URL,references:[]}));
 const efsa=await works(true);await new Promise(resolve=>setTimeout(resolve,1100));const doi=await works(false);const co=await coPromise;
 const value={query,checkedAt:new Date().toISOString(),sources:[efsa,doi,co]};
 if(cache.size>=100)cache.delete(cache.keys().next().value);if(value.sources.every(source=>source.status==='ok'))cache.set(key,{time:Date.now(),value});return value;
}
module.exports={validTerm,parseWorks,parseColombia,collectResearch};
