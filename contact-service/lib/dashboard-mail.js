import nodemailer from 'nodemailer';
import { ownerEmail } from './dashboard-auth.js';
import { smtpSettings } from './mail.js';
export async function sendLogin(token) {
 const smtp=smtpSettings();
 const transport=nodemailer.createTransport({host:smtp.host,port:smtp.port,secure:smtp.port===465,requireTLS:smtp.port!==465,auth:{user:smtp.user,pass:smtp.pass},connectionTimeout:10000,socketTimeout:15000});
 const link='https://consults.dk/dashboard/#login_token='+encodeURIComponent(token);
 await transport.sendMail({from:'CONSULTS <'+smtp.user+'>',to:ownerEmail(),subject:'Dit login-link til CONSULTS dashboard',text:'Åbn dit private dashboard:\n\n'+link+'\n\nLinket kan bruges én gang og udløber efter 15 minutter. Hvis du ikke har bedt om linket, kan du ignorere mailen.'});
}
