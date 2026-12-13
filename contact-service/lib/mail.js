import nodemailer from 'nodemailer';

// Standalone CONSULTS contact service. Mailbox: info@consults.dk (own SMTP login).
export function smtpSettings(config=process.env) {
 const user=String(config.CONSULTS_SMTP_USER||'info@consults.dk').trim();
 if(user.toLowerCase()!=='info@consults.dk')throw new Error('CONSULTS SMTP account must be info@consults.dk');
 return {host:config.CONSULTS_SMTP_HOST,port:Number(config.CONSULTS_SMTP_PORT||465),user,pass:config.CONSULTS_SMTP_PASSWORD};
}
export function contactReady(config=process.env) {
 try {
  const {host,port,user,pass}=smtpSettings(config);
  return !!(host&&Number.isInteger(port)&&port>0&&port<=65535&&user&&pass);
 } catch {return false;}
}

// Escape all visitor-supplied strings before placing them in email HTML.
const escapeHtml=value=>String(value??'').replace(/[&<>"']/g,c=>({
 '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
})[c]);
const newlineHtml=value=>escapeHtml(value).replace(/\r\n|\r|\n/g,'<br>');

function contactLabels(lang='da') {
 return lang==='en'?{
  company:'Company',name:'Contact',email:'Email',phone:'Phone',topic:'Assistance',timeframe:'Timeframe',message:'Project description',
  empty:'Not specified',enquiry:'New website enquiry',copyTitle:'Your enquiry to CONSULTS',
  copyLead:'This is a copy of the enquiry you sent to CONSULTS.',
  copyFoot:'If you need to add something, reply to this email.',
  ownerFoot:'Submitted through the contact form on consults.dk. Reply to this email to reach the visitor.',
  web:'CONSULTS · Freelance PLC & HMI engineering'
 }:{
  company:'Virksomhed',name:'Kontaktperson',email:'E-mail',phone:'Telefon',topic:'Assistance',timeframe:'Tidshorisont',message:'Opgavebeskrivelse',
  empty:'Ikke oplyst',enquiry:'Ny henvendelse fra hjemmesiden',copyTitle:'Din forespørgsel til CONSULTS',
  copyLead:'Her er en kopi af den forespørgsel, du har sendt til CONSULTS.',
  copyFoot:'Hvis du vil tilføje noget, kan du svare direkte på denne e-mail.',
  ownerFoot:'Sendt via kontaktformularen på consults.dk. Besvar mailen for at kontakte afsenderen.',
  web:'CONSULTS · Freelance PLC- og HMI-software'
 };
}
function structuredFields(payload,lang='da') {
 const t=contactLabels(lang);
 return [
  [t.company,payload.firma],
  [t.name,payload.navn],
  [t.email,payload.email],
  [t.phone,payload.tlf||t.empty],
  [t.topic,payload.emne||t.empty],
  [t.timeframe,payload.tid||t.empty]
 ];
}
export function contactEmailHtml(payload,{customer=false}={}){
  const lang=payload.lang==='en'?'en':'da';
 const l=contactLabels(lang);
 const title=customer?l.copyTitle:l.enquiry;
 const lead=customer?l.copyLead:(lang==='en'?'A visitor has requested PLC/HMI assistance.':'En kunde har sendt en forespørgsel om PLC-/HMI-assistance.');
 const rows=structuredFields(payload,lang).map(([label,value],i)=>
  '<tr><td style="padding:11px 16px;border-bottom:1px solid #e7ebf2;color:#5a6475;font-size:13px;vertical-align:top;width:140px;">'+escapeHtml(label)+'</td>'+
  '<td style="padding:11px 16px;border-bottom:1px solid #e7ebf2;color:#18243c;font-size:14px;vertical-align:top;font-weight:600;word-break:break-word;">'+escapeHtml(value)+'</td></tr>'
 ).join('');
 const action=customer
  ?'<a href="mailto:info@consults.dk" style="display:inline-block;background-color:#ed651c;color:#fff;font-weight:700;padding:12px 20px;text-decoration:none;border-radius:5px;">'+(lang==='en'?'Reply to CONSULTS':'Svar CONSULTS')+'</a>'
  :'';
 return '<!doctype html><html lang="'+lang+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+
  '<title>'+escapeHtml(title)+'</title></head>'+
  '<body style="margin:0;padding:24px 12px;background:#f2f5fa;font-family:Arial,Helvetica,sans-serif;color:#17243b;">'+
  '<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="max-width:640px;margin:0 auto;border-collapse:collapse;background:#fff;">'+
  '<tr><td style="background:#0b1830;padding:25px 30px;border-bottom:4px solid #ed651c;">'+
   '<div style="font-size:25px;line-height:1.1;color:#fff;font-weight:800;letter-spacing:1px;">CONSULTS</div>'+
   '<div style="font-size:10px;color:#dbe5f3;letter-spacing:2px;margin-top:6px;">POWERING AUTOMATION</div></td></tr>'+
  '<tr><td style="padding:31px 30px 18px;">'+
   '<div style="color:#ed651c;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:1.7px;">'+escapeHtml(l.web)+'</div>'+
   '<h1 style="font-size:23px;line-height:1.35;color:#10203b;margin:12px 0 14px;">'+escapeHtml(title)+'</h1>'+
   '<p style="font-size:14px;line-height:1.65;color:#4c5a6d;margin:0 0 23px;">'+escapeHtml(lead)+'</p>'+
   '<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;border:1px solid #e7ebf2;">'+rows+'</table>'+
   '<h2 style="font-size:15px;margin:29px 0 12px;color:#10203b;">'+escapeHtml(l.message)+'</h2>'+
   '<div style="padding:18px 20px;border-left:3px solid #ed651c;background:#f5f7fb;color:#24344c;font-size:14px;line-height:1.65;overflow-wrap:anywhere;">'+newlineHtml(payload.besked)+'</div>'+
   (action?'<div style="margin:27px 0 5px;">'+action+'</div>':'')+
  '</td></tr>'+
  '<tr><td style="padding:20px 30px 28px;border-top:1px solid #e7ebf2;font-size:12px;line-height:1.65;color:#657082;">'+
  escapeHtml(customer?l.copyFoot:l.ownerFoot)+'<br>'+
  '<a style="color:#3155a2;text-decoration:none;" href="https://consults.dk/">consults.dk</a> · info@consults.dk</td></tr>'+
  '</table></body></html>';
}
export function contactEmailText(payload,{customer=false}={}){
 const lang=payload.lang==='en'?'en':'da';
 const l=contactLabels(lang),heading=customer?l.copyTitle:l.enquiry;
 return [
  'CONSULTS — POWERING AUTOMATION',heading,'',
  ...(customer?[l.copyLead,'']:[]),
  ...structuredFields(payload,lang).map(([label,value])=>label+': '+value),
  '',l.message+':','',payload.besked,'',
  customer?l.copyFoot:l.ownerFoot,
  'CONSULTS ApS | info@consults.dk | https://consults.dk/'
 ].join('\n');
}

export function makeContactMessage(payload,config=process.env){
 const smtp=smtpSettings(config);
 return {
  from:{name:'CONSULTS',address:smtp.user},
  to:config.CONSULTS_CONTACT_RECIPIENT_EMAIL||'info@consults.dk',
  replyTo:{name:payload.navn,address:payload.email},
  subject:'CONSULTS · '+(payload.emne||'Website enquiry')+' · '+payload.firma,
  text:contactEmailText(payload),
  html:contactEmailHtml(payload)
 };
}
export function makeContactCopy(payload){
 return {
  from:{name:'CONSULTS',address:'info@consults.dk'},
  to:payload.email,
  replyTo:'info@consults.dk',
  subject:payload.lang==='en'?'Copy of your CONSULTS enquiry':'Kopi af din forespørgsel til CONSULTS',
  text:contactEmailText(payload,{customer:true}),
  html:contactEmailHtml(payload,{customer:true})
 };
}
export async function sendContact(payload,{transportFactory=nodemailer.createTransport.bind(nodemailer)}={}){
 if(!contactReady())throw new Error('SMTP is not configured');
 const smtp=smtpSettings();
 const transport=transportFactory({
  host:smtp.host,port:smtp.port,secure:smtp.port===465,requireTLS:smtp.port!==465,
  auth:{user:smtp.user,pass:smtp.pass},connectionTimeout:10000,socketTimeout:15000
 });
 await transport.sendMail(makeContactMessage(payload));
 if(payload.copyToSender===true){
  try{await transport.sendMail(makeContactCopy(payload));return {copySent:true};}
  catch(error){console.error('CONSULTS copy delivery failed',error?.name||'Error');}
 }
 return {copySent:false};
}
