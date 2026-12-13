import {contactReady,sendContact} from '../lib/mail.js';
import {reserveContact} from '../lib/limit.js';
import {recordContact} from '../lib/storage.js';
import {shouldExclude} from '../lib/ip-exclusions.js';
import {readSettings} from '../lib/settings-store.js';

export const ALLOWED_ORIGINS=new Set(['https://consults.dk','https://www.consults.dk']);
const err=(res,status,message)=>res.status(status).json({ok:false,error:message});
const clean=(value,max)=>typeof value==='string'&&value.length<=max?value.trim():null;
export function createHandler({ready=contactReady,send=sendContact,reserve=reserveContact,count=recordContact,exclude=shouldExclude,settings=readSettings}={}){
 return async (req,res)=>{
  res.setHeader('Cache-Control','no-store');
  res.setHeader('Vary','Origin');
  res.setHeader('X-Content-Type-Options','nosniff');
  const origin=req.headers.origin;
  if(!ALLOWED_ORIGINS.has(origin))return err(res,403,'Origin not allowed');
  res.setHeader('Access-Control-Allow-Origin',origin);
  res.setHeader('Access-Control-Allow-Headers','Content-Type');
  res.setHeader('Access-Control-Allow-Methods','POST, OPTIONS');
  if(req.method==='OPTIONS')return res.status(204).end();
  if(req.method!=='POST')return err(res,405,'Method not allowed');
  if(!/^application\/json(?:;|$)/i.test(String(req.headers['content-type']||'')))return err(res,415,'Expected JSON');
  let data=req.body;
  try{
   if(typeof data==='string')data=JSON.parse(data);
   if(!data||typeof data!=='object'||Array.isArray(data)||Buffer.byteLength(JSON.stringify(data),'utf8')>5000)return err(res,413,'Invalid message');
  }catch{return err(res,400,'Invalid JSON');}
  if(data.website)return res.status(200).json({ok:true});
  const payload={
   firma:clean(data.firma,120),navn:clean(data.navn,120),email:clean(data.email,254),
   tlf:clean(data.tlf||'',60),emne:clean(data.emne||'',100),tid:clean(data.tid||'',60),besked:clean(data.besked,2500),
   lang:data.lang==='en'?'en':'da',site:'consults',copyToSender:data.copyToSender===true
  };
  const safe=v=>typeof v==='string'&&!/[\r\n]/.test(v);
  if(!payload.firma||!payload.navn||!payload.besked||payload.besked.length<10||!payload.email||
     !(/^[^\s@]+@[^\s@]+\.[^\s@]+$/).test(payload.email)||!safe(payload.email)||!safe(payload.navn)||
     !safe(payload.emne)||!safe(payload.firma)||!safe(payload.tid)||payload.emne===null||payload.tlf===null||payload.tid===null)return err(res,400,'Check the required fields');
  if(!ready())return err(res,503,'Contact form not configured');
  try{
   if(!await reserve())return err(res,429,'Too many requests; try again later');
   const delivery=await send(payload);
   // Kun statistik: påvirker aldrig en leveret henvendelse. Udelukkede (test-)IP'er tælles ikke.
   try{if(!await exclude(req,settings))await count();}catch{}
   return res.status(200).json({ok:true,copyRequested:payload.copyToSender,copySent:delivery?.copySent===true});
  }catch(error){
   console.error('Contact submission failed',{name:error?.name||'Error',code:error?.code||'unknown',responseCode:error?.responseCode||null});
   return err(res,503,'Could not send message; please contact us by phone or email');
  }
 };
}
export default createHandler();
