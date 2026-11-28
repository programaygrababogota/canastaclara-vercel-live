const {test}=require('node:test');const assert=require('node:assert/strict');const vm=require('node:vm');const fs=require('node:fs');
test('menu locks background, traps focus, closes with Escape/link and resets at desktop width',()=>{
 const events={},media={};let doc;
 function node(){const classes=new Set();return {events:{},attrs:{},dataset:{},classList:{toggle(k,on){on??=!classes.has(k);on?classes.add(k):classes.delete(k);return on;},contains:k=>classes.has(k)},addEventListener(k,fn){this.events[k]=fn;},setAttribute(k,v){this.attrs[k]=v;},focus(){doc.activeElement=this;}};}
 const view=node(),nav=node(),toggle=node(),footer=node(),theme=node(),link=node(),body=node();nav.querySelector=()=>link;nav.querySelectorAll=()=>[link];
 doc={body,getElementById:id=>({view,mainNav:nav,navToggle:toggle,themeToggle:theme})[id],querySelector:()=>footer,addEventListener:(k,fn)=>events[k]=fn};
 const ctx=vm.createContext({document:doc,window:{matchMedia:()=>({addEventListener:(k,fn)=>media[k]=fn}),addEventListener(){},scrollTo(){}},location:{hash:''},initNewsBanner(){},updateNewsBanner(){},setInterval(){},URLSearchParams,Views:{home:async()=>{}},console});
 vm.runInContext(fs.readFileSync(require.resolve('../js/app.js'),'utf8'),ctx);
 toggle.events.click();assert.equal(view.inert,true);assert.equal(footer.inert,true);assert.equal(toggle.attrs['aria-expanded'],'true');assert.equal(body.classList.contains('menu-open'),true);assert.equal(doc.activeElement,link);
 let prevented=false;events.keydown({key:'Tab',shiftKey:true,preventDefault(){prevented=true;}});assert.equal(prevented,true);assert.equal(doc.activeElement,toggle);
 events.keydown({key:'Escape'});assert.equal(view.inert,false);assert.equal(toggle.attrs['aria-expanded'],'false');assert.equal(doc.activeElement,toggle);
 toggle.events.click();nav.events.click({target:{closest:()=>link}});assert.equal(nav.classList.contains('open'),false);assert.equal(toggle.attrs['aria-label'],'Abrir menú');
 toggle.events.click();media.change({matches:false});assert.equal(body.classList.contains('menu-open'),false);assert.equal(footer.inert,false);
});
