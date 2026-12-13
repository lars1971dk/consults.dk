// Native Node.js smoke and regression tests. Run: node tests/consults-site-check.mjs
// No dependencies, paid services, credentials or network requests.
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { Script } from 'node:vm';

const read = path => readFileSync(path,'utf8');
const pages = [
 'index.html','en/index.html',
 'plc-programmering/index.html','en/plc-programming/index.html',
 'hmi-scada/index.html','en/hmi-scada/index.html',
 'plc-fejlfinding/index.html','en/plc-troubleshooting/index.html',
 'viden/index.html','en/insights/index.html',
 'viden/forbered-plc-opgave/index.html','en/insights/prepare-plc-project/index.html',
 'pharma-medico-automation/index.html','en/pharma-medical-automation/index.html',
 'viden/hvorfor-freelance-plc-konsulent/index.html','en/insights/why-hire-a-freelance-plc-engineer/index.html',
 'viden/samarbejde-med-consults/index.html','en/insights/working-with-consults/index.html',
 'viden/saadan-forloeber-samarbejdet/index.html','en/insights/how-we-work-together/index.html',
 'viden/ekstra-kapacitet-automation/index.html','en/insights/extra-automation-capacity/index.html',
 'softwareudvikling/index.html','en/software-development/index.html',
 'viden/software-der-fjerner-manuelt-arbejde/index.html','en/insights/software-that-removes-manual-work/index.html'
];
// Fjernede tekniske artikler: kun videresendelse, ikke indekseret, ikke i sitemap.
const redirects = {
 'viden/wincc-alarmer/index.html':'/hmi-scada/','en/insights/wincc-alarm-review/index.html':'/en/hmi-scada/',
 'viden/beckhoff-twincat-softwareaendringer/index.html':'/plc-programmering/','en/insights/beckhoff-twincat-software-changes/index.html':'/en/plc-programming/',
 'viden/plc-aendringsstyring-gmp/index.html':'/pharma-medico-automation/','en/insights/plc-change-control-gmp/index.html':'/en/pharma-medical-automation/',
 'viden/validering-plc-hmi-urs-fs-iq-oq/index.html':'/pharma-medico-automation/','en/insights/plc-hmi-validation-documents/index.html':'/en/pharma-medical-automation/',
 'viden/plc-dokumentation/index.html':'/viden/saadan-forloeber-samarbejdet/','en/insights/plc-documentation-handover/index.html':'/en/insights/how-we-work-together/'
};
const sitemap = read('sitemap.xml');
const locations = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);
assert.equal(locations.length,26,'Sitemap must contain 26 URLs');
assert.equal(new Set(locations).size,26,'Sitemap URLs must be unique');
const expectedUrl = path=>'https://consults.dk/'+path.replace(/index\.html$/,'');
for(const path of pages){
 const html=read(path),url=expectedUrl(path);
 assert.equal((html.match(/<h1\b/g)||[]).length,1,path+' must have one H1');
 assert.equal((html.match(/rel="canonical"/g)||[]).length,1,path+' canonical');
 assert(html.includes('rel="canonical" href="'+url+'"'),path+' canonical URL');
 assert(html.includes('hreflang="da"')&&html.includes('hreflang="en"'),path+' alternate languages');
 assert(html.includes('logo-clean.svg'),path+' clean SVG logo');
 assert(!html.includes('assets/logo.png'),path+' obsolete glowing PNG reference');
 assert(locations.includes(url),path+' must appear in sitemap');
}
const pixelSlug = {'index.html':'da-forside','en/index.html':'en-home','plc-programmering/index.html':'da-plc-programmering','en/plc-programming/index.html':'en-plc-programming','hmi-scada/index.html':'da-hmi-scada','en/hmi-scada/index.html':'en-hmi-scada','plc-fejlfinding/index.html':'da-plc-fejlfinding','en/plc-troubleshooting/index.html':'en-plc-troubleshooting','viden/index.html':'da-viden','en/insights/index.html':'en-insights','viden/forbered-plc-opgave/index.html':'da-forbered-plc-opgave','en/insights/prepare-plc-project/index.html':'en-prepare-plc-project','pharma-medico-automation/index.html':'da-pharma-medico','en/pharma-medical-automation/index.html':'en-pharma-medical','viden/hvorfor-freelance-plc-konsulent/index.html':'da-hvorfor-freelance','en/insights/why-hire-a-freelance-plc-engineer/index.html':'en-why-freelance','viden/samarbejde-med-consults/index.html':'da-samarbejde-consults','en/insights/working-with-consults/index.html':'en-working-with-consults','viden/saadan-forloeber-samarbejdet/index.html':'da-saadan-forloeber','en/insights/how-we-work-together/index.html':'en-how-we-work','viden/ekstra-kapacitet-automation/index.html':'da-ekstra-kapacitet','en/insights/extra-automation-capacity/index.html':'en-extra-capacity','softwareudvikling/index.html':'da-softwareudvikling','en/software-development/index.html':'en-software-development','viden/software-der-fjerner-manuelt-arbejde/index.html':'da-software-manuelt-arbejde','en/insights/software-that-removes-manual-work/index.html':'en-software-manual-work'};
for(const [path,target] of Object.entries(redirects)){
 const html=read(path),url=expectedUrl(path);
 assert(html.includes('noindex'),path+' redirect must be noindex');
 assert(html.includes('url='+target+'"'),path+' must redirect to '+target);
 assert(existsSync(target.slice(1)+'index.html'),path+' redirect target exists');
 assert(!locations.includes(url),path+' must not be in sitemap');
}
// Interne links må kun pege på sider, der findes.
for(const path of pages){
 for(const m of read(path).matchAll(/href="(\/[^"#?]*)/g)){
  const href=m[1];
  if(!href.endsWith('/')) continue;
  assert(existsSync('.'+href+'index.html'),path+' links to missing page '+href);
  assert(!(href.slice(1)+'index.html' in redirects),path+' links to removed article '+href);
 }
}
for(const path of pages){
 const html=read(path);
 const pixels=[...html.matchAll(/https:\/\/consults-contact-service\.vercel\.app\/api\/view\?site=consults&amp;page=([a-z0-9-]+)/g)].map(m=>m[1]);
 assert.deepEqual(pixels,[pixelSlug[path]],path+' must have exactly one own statistics pixel');
 assert(!/solidtec/i.test(html),path+' must not reference SOLIDTEC');
}
const dashboardHtml=read('dashboard/index.html'),dashboardJs=read('dashboard/dashboard.js');
assert(dashboardHtml.includes('noindex')&&dashboardHtml.includes('https://consults-contact-service.vercel.app'),'dashboard is private and uses consults API');
assert(!/solidtec/i.test(dashboardHtml+dashboardJs),'dashboard must not reference SOLIDTEC');
assert(!sitemap.includes('/dashboard'),'dashboard must not be in sitemap');
assert(!existsSync('assets/option-a.css'),'Rejected split-layout stylesheet should not exist');
const logo=read('assets/logo-clean.svg');
assert(logo.includes('<svg')&&logo.includes('CONSULTS'),'SVG branding');
assert(!/feGaussianBlur|drop-shadow|<filter\b/i.test(logo),'No glow or drop shadow');

class MockFormData{
 constructor(form){this.form=form;}
 get(name){return this.form.values[name]??'';}
}
async function verifyForm(path,locale){
 const html=read(path);
 assert(!html.includes('option-a.css'),path+' original centered layout');
 assert(html.includes('class="hero-copy"')&&html.includes('class="hero-fig"'),path+' original hero');
 for(const field of ['firma','navn','email','tlf','emne','besked','website','copyToSender']){
  assert(html.includes('name="'+field+'"'),path+' required field '+field);
 }
 assert(html.includes('onclick="copyEnquiry(this.form)"'),path+' manual copy fallback');
 assert(html.includes('type="checkbox" value="yes"'),path+' opt-in checkbox exists');
 assert(!html.includes('type="checkbox" value="yes" checked'),path+' opt-in must not default on');
 assert(html.includes('role="status"')&&html.includes('aria-live="polite"'),path+' status accessibility');
 const source = html.match(/<script>([\s\S]*?)<\/script>/)?.[1];
 assert(source,path+' inline script');
 new Script(source,{filename:path});
 const start=source.indexOf('function getEnquiry(f) {');
 assert(start>=0,path+' contact methods');
 const contact=source.slice(start);
 const status={textContent:'',style:{}};
 const button={disabled:false,textContent:''};
 const messages=[];
 const clipboard={writeText:async text=>messages.push(text)};
 const document={
  getElementById:name=>name==='form-status'?status:{value:''},
  querySelectorAll:()=>[{classList:{remove(){}}}]
 };
 const form={
  values:{
   firma:'Factory A/S',navn:'Test Contact',email:'test@example.com',tlf:'',
   emne:'PLC software',besked:'Please help with a Siemens PLC project.',
   website:'',copyToSender:''
  },
  reportValidity:()=>true,
  querySelector:()=>button,
  reset(){this.resetCount=(this.resetCount||0)+1;}
 };
 let responseIsOk=true;
 let serverResult={ok:true,copyRequested:false,copySent:false};
 let sent;
 const transport=async(url,options)=>{
  sent={url,options};
  return responseIsOk
    ?{ok:true,json:async()=>serverResult}
    :{ok:false,json:async()=>({ok:false})};
 };
 const functions=new Function('FormData','fetch','document','navigator','CONTACT_EMAIL',
  contact+'\nreturn {submitEnquiry,copyEnquiry};'
 )(MockFormData,transport,document,{clipboard},'info@consults.dk');
 // Default: owner receives enquiry, no customer copy.
 await functions.submitEnquiry(form);
 assert.equal(sent.url,'https://consults-contact-service.vercel.app/api/contact',path+' own contact API');
 assert.equal(sent.options.method,'POST');
 let payload=JSON.parse(sent.options.body);
 assert.equal(payload.lang,locale,path+' language route');
 assert.equal(payload.email,'test@example.com');
 assert.equal(payload.firma,'Factory A/S');
 assert.equal(payload.copyToSender,false,path+' default is off');
 assert.equal(form.resetCount,1,path+' success clears form');
 assert.match(status.textContent,/sent|sendt/i,path+' success feedback');
 // Opt-in: copy is delivered after owner mail.
 form.values.copyToSender='yes';
 serverResult={ok:true,copyRequested:true,copySent:true};
 await functions.submitEnquiry(form);
 payload=JSON.parse(sent.options.body);
 assert.equal(payload.copyToSender,true,path+' opt-in included in payload');
 assert.equal(form.resetCount,2,path+' owner+copy success clears form');
 assert.match(status.textContent,/copy was sent|kopi er sendt/i,path+' customer copy feedback');
 // Owner succeeds, but copy fails: no duplicate-provoking server failure.
 serverResult={ok:true,copyRequested:true,copySent:false};
 await functions.submitEnquiry(form);
 assert.equal(form.resetCount,2,path+' partial failure retains fields');
 assert.match(status.textContent,/could not|kunne ikke/i,path+' copy failure feedback');
 await functions.copyEnquiry(form);
 assert(messages.some(s=>s.includes('To: info@consults.dk')),path+' manual copy fallback');
 // Owner delivery fails entirely: fields remain intact.
 responseIsOk=false;
 await functions.submitEnquiry(form);
 assert.equal(form.resetCount,2,path+' failed submission retains data');
 assert.match(status.textContent,/could not|kunne ikke/i,path+' error feedback');
 assert.equal(button.disabled,false,path+' re-enable button');
}
await verifyForm('index.html','da');
await verifyForm('en/index.html','en');
console.log('CONSULTS checks passed: '+pages.length+' pages, '+Object.keys(redirects).length+' redirects, original layout, crisp logo, bilingual optional copy and error recovery.');
