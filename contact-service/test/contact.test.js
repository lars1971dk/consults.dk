import test from 'node:test';
import assert from 'node:assert/strict';
import {createHandler} from '../api/contact.js';
import {makeContactMessage,makeContactCopy,sendContact,contactReady} from '../lib/mail.js';
const res=()=>({code:0,headers:{},body:null,setHeader(k,v){this.headers[k]=v},status(c){this.code=c;return this},json(b){this.body=b;return this},end(){return this}});
const base={firma:'Test ApS',navn:'Test',email:'v@example.test',besked:'En gyldig forespørgsel',lang:'da'};
const req=(o={},b=base)=>({method:'POST',headers:{origin:'https://consults.dk','content-type':'application/json'},body:b,...o});
const h=(x={})=>createHandler({ready:()=>true,reserve:async()=>true,send:async()=>({copySent:false}),...x});
test('rejects other origins, including solidtec.dk',async()=>{
 for(const origin of ['https://solidtec.dk','https://evil.example']){const r=res();await h()(req({headers:{origin,'content-type':'application/json'}}),r);assert.equal(r.code,403);}
});
test('accepts consults.dk and www, handles OPTIONS',async()=>{
 for(const origin of ['https://consults.dk','https://www.consults.dk']){const r=res();await h()(req({headers:{origin,'content-type':'application/json'}}),r);assert.equal(r.code,200);assert.equal(r.headers['Access-Control-Allow-Origin'],origin);}
 const r=res();await h()({method:'OPTIONS',headers:{origin:'https://consults.dk'}},r);assert.equal(r.code,204);
});
test('validation, honeypot and header injection',async()=>{
 let r=res();await h()(req({},{...base,besked:'kort'}),r);assert.equal(r.code,400);
 r=res();await h()(req({},{...base,navn:'a\r\nBcc: x@y.z'}),r);assert.equal(r.code,400);
 let sent=0;r=res();await h({send:async()=>{sent++}})(req({},{...base,website:'spam'}),r);assert.equal(r.code,200);assert.equal(sent,0);
});
test('copy only on explicit copyToSender; partial success reported',async()=>{
 let seen;const r=res();await h({send:async p=>{seen=p;return {copySent:true}}})(req({},{...base,copyToSender:true}),r);
 assert.equal(seen.copyToSender,true);assert.deepEqual(r.body,{ok:true,copyRequested:true,copySent:true});
 const r2=res();await h({send:async p=>{seen=p;return {copySent:false}}})(req({},{...base,copyToSender:'yes'}),r2);
 assert.equal(seen.copyToSender,false);assert.equal(r2.body.copyRequested,false);
});
test('errors: 503 unconfigured, 429 limit, 503 send failure',async()=>{
 let r=res();await h({ready:()=>false})(req(),r);assert.equal(r.code,503);
 r=res();await h({reserve:async()=>false})(req(),r);assert.equal(r.code,429);
 r=res();await h({send:async()=>{throw new Error('x')}})(req(),r);assert.equal(r.code,503);
});
const cfg={CONSULTS_SMTP_HOST:'smtp.example.test',CONSULTS_SMTP_PASSWORD:'test-only'};
test('mailbox is info@consults.dk; replies routed correctly; wrong user rejected',()=>{
 const m=makeContactMessage({...base,site:'consults'},cfg);
 assert.equal(m.to,'info@consults.dk');assert.equal(m.from.address,'info@consults.dk');assert.equal(m.replyTo.address,'v@example.test');
 const c=makeContactCopy(base);assert.equal(c.to,'v@example.test');assert.equal(c.replyTo,'info@consults.dk');
 assert.throws(()=>makeContactMessage(base,{...cfg,CONSULTS_SMTP_USER:'x@example.test'}));
 assert.equal(contactReady({}),false);assert.equal(contactReady(cfg),true);
});
test('sendContact sends owner mail first, then optional copy; copy failure is non-fatal',async()=>{
 const old={...process.env};Object.assign(process.env,cfg);
 try{
  const calls=[];let fail=false;
  const f=()=>({sendMail:async m=>{if(fail&&calls.length>0)throw new Error('copy');calls.push(m.to)}});
  assert.deepEqual(await sendContact({...base,copyToSender:true},{transportFactory:f}),{copySent:true});
  assert.deepEqual(calls,['info@consults.dk','v@example.test']);
  calls.length=0;fail=true;
  assert.deepEqual(await sendContact({...base,copyToSender:true},{transportFactory:f}),{copySent:false});
  assert.deepEqual(calls,['info@consults.dk']);
 }finally{process.env=old}
});
test('optional timeframe is passed on, shown in the email and protected against header injection',async()=>{
 let seen;let r=res();await h({send:async p=>{seen=p;return {copySent:false}}})(req({},{...base,tid:'Akut – anlægget står stille'}),r);
 assert.equal(r.code,200);assert.equal(seen.tid,'Akut – anlægget står stille');
 const msg=makeContactMessage(seen,{SMTP_FROM:'a@b.test',CONTACT_TO:'info@consults.dk'});
 assert.match(msg.text,/Tidshorisont: Akut – anlægget står stille/);assert.match(msg.html,/Tidshorisont/);
 r=res();await h({send:async p=>{seen=p;return {copySent:false}}})(req(),r);
 assert.equal(r.code,200);assert.match(makeContactMessage(seen,{SMTP_FROM:'a@b.test',CONTACT_TO:'info@consults.dk'}).text,/Tidshorisont: Ikke oplyst/);
 r=res();await h()(req({},{...base,tid:'snart\r\nBcc: x@y.z'}),r);assert.equal(r.code,400);
 r=res();await h()(req({},{...base,tid:'x'.repeat(61)}),r);assert.equal(r.code,400);
});
