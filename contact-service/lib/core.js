import { createHash, timingSafeEqual } from 'node:crypto';

export const SITES = { consults: 'consults.dk' };
// Godkendte offentlige sider (slug -> sti, sprog). Kun disse kan tælles.
export const URLS = {
  'da-forside':{path:'/',lang:'da'},'da-plc-programmering':{path:'/plc-programmering/',lang:'da'},
  'da-hmi-scada':{path:'/hmi-scada/',lang:'da'},'da-plc-fejlfinding':{path:'/plc-fejlfinding/',lang:'da'},
  'da-viden':{path:'/viden/',lang:'da'},'da-forbered-plc-opgave':{path:'/viden/forbered-plc-opgave/',lang:'da'},
  'da-pharma-medico':{path:'/pharma-medico-automation/',lang:'da'},'en-pharma-medical':{path:'/en/pharma-medical-automation/',lang:'en'},
  'en-home':{path:'/en/',lang:'en'},'en-plc-programming':{path:'/en/plc-programming/',lang:'en'},
  'en-hmi-scada':{path:'/en/hmi-scada/',lang:'en'},'en-plc-troubleshooting':{path:'/en/plc-troubleshooting/',lang:'en'},
  'en-insights':{path:'/en/insights/',lang:'en'},'en-prepare-plc-project':{path:'/en/insights/prepare-plc-project/',lang:'en'},
  'da-hvorfor-freelance':{path:'/viden/hvorfor-freelance-plc-konsulent/',lang:'da'},'en-why-freelance':{path:'/en/insights/why-hire-a-freelance-plc-engineer/',lang:'en'},
  'da-samarbejde-consults':{path:'/viden/samarbejde-med-consults/',lang:'da'},'en-working-with-consults':{path:'/en/insights/working-with-consults/',lang:'en'},
  'da-saadan-forloeber':{path:'/viden/saadan-forloeber-samarbejdet/',lang:'da'},'en-how-we-work':{path:'/en/insights/how-we-work-together/',lang:'en'},
  'da-ekstra-kapacitet':{path:'/viden/ekstra-kapacitet-automation/',lang:'da'},'en-extra-capacity':{path:'/en/insights/extra-automation-capacity/',lang:'en'},
  'da-softwareudvikling':{path:'/softwareudvikling/',lang:'da'},'en-software-development':{path:'/en/software-development/',lang:'en'},
  'da-software-manuelt-arbejde':{path:'/viden/software-der-fjerner-manuelt-arbejde/',lang:'da'},'en-software-manual-work':{path:'/en/insights/software-that-removes-manual-work/',lang:'en'},
  'en-beckhoff-twincat-software-changes':{path:'/en/insights/beckhoff-twincat-software-changes/',lang:'en'},
  'en-plc-change-control-gmp':{path:'/en/insights/plc-change-control-gmp/',lang:'en'},
  'en-plc-documentation-handover':{path:'/en/insights/plc-documentation-handover/',lang:'en'},
  'en-plc-hmi-validation-documents':{path:'/en/insights/plc-hmi-validation-documents/',lang:'en'},
  'en-wincc-alarm-review':{path:'/en/insights/wincc-alarm-review/',lang:'en'},
  'da-beckhoff-twincat-softwareaendringer':{path:'/viden/beckhoff-twincat-softwareaendringer/',lang:'da'},
  'da-plc-aendringsstyring-gmp':{path:'/viden/plc-aendringsstyring-gmp/',lang:'da'},
  'da-plc-dokumentation':{path:'/viden/plc-dokumentation/',lang:'da'},
  'da-validering-plc-hmi-urs-fs-iq-oq':{path:'/viden/validering-plc-hmi-urs-fs-iq-oq/',lang:'da'},
  'da-wincc-alarmer':{path:'/viden/wincc-alarmer/',lang:'da'}
};
export const PAGES = { consults: Object.keys(URLS) };
export const ORIGINS = new Set(['https://consults.dk', 'https://www.consults.dk']);
export const SOURCES = ['search','direct','linkedin','internal','other'];
export function validSource(s) { return typeof s === 'string' && SOURCES.includes(s); }
export function validView(site, page) { return !!PAGES[site]?.includes(page); }
export function optedOut(headers) { return headers.dnt === '1' || headers['sec-gpc'] === '1'; }
export function bot(headers) { return /bot|crawler|spider|headless|preview|facebookexternalhit/i.test(headers['user-agent'] || ''); }
export function dayKey(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Copenhagen', year:'numeric',month:'2-digit',day:'2-digit' }).format(date);
}
export function dayRange(days, now = new Date()) {
  const today = dayKey(now);
  const noon = new Date(today + 'T12:00:00Z');
  return Array.from({length: days}, (_, i) => {
    const date = new Date(noon);
    date.setUTCDate(date.getUTCDate() - days + 1 + i);
    return date.toISOString().slice(0,10);
  });
}
export function authorized(header, secret) {
  if (!secret || secret.length < 12 || typeof header !== 'string' || header.length > 512) return false;
  const hash = value => createHash('sha256').update(value).digest();
  return timingSafeEqual(hash(header), hash('Bearer ' + secret));
}
export function countryCategory(headers, hosted = process.env.VERCEL === '1') {
  if (!hosted) return 'ZZ';
  const value = headers['x-vercel-ip-country'];
  return typeof value === 'string' && /^[A-Z]{2}$/.test(value) && !['XX','EU'].includes(value) ? value : 'ZZ';
}
export function deviceCategory(headers) {
  const ua = headers['user-agent'];
  if (typeof ua !== 'string' || !ua) return 'unknown';
  if (/ipad|tablet|kindle|silk|android(?!.*mobile)/i.test(ua)) return 'tablet';
  if (/mobile|iphone|ipod|windows phone/i.test(ua)) return 'mobile';
  if (/windows|macintosh|linux|cros/i.test(ua)) return 'desktop';
  return 'unknown';
}
export function parseView(path) {
  const match = /^views\/(\d{4}-\d{2}-\d{2})\/(consults)\/([a-z0-9-]+)\/(?:(\w{2})\/(desktop|mobile|tablet|unknown)\/(?:s-([a-z]+)\/)?)?[a-z0-9-]+\.json$/.exec(path);
  if (!match) return null;
  const [,day,site,page,country,device,srcPart] = match;
  if (!validView(site,page) || (country && !/^[A-Z]{2}$/.test(country))) return null;
  return {day,site,page,country:country || 'ZZ',device:device || 'unknown',source:validSource(srcPart)?srcPart:'unknown',legacy:!country};
}
export function contactDay(path) { const m=/^contacts\/(\d{4}-\d{2}-\d{2})\/[a-z0-9-]+\.json$/.exec(path); return m ? m[1] : null; }
export function aggregate(paths, days, now = new Date(), contactPaths = []) {
  const range = dayRange(days, now);
  const previousRange = dayRange(days * 2, now).slice(0,days);
  const today = dayKey(now);
  const retentionStart = dayRange(90,now)[0];
  const currentDays = new Set(range);
  const previousDays = new Set(previousRange);
  const sites = Object.entries(SITES).map(([id,name]) => {
    const daily = Object.fromEntries(range.map(day=>[day,0]));
    const previousDaily = Object.fromEntries(previousRange.map(day=>[day,0]));
    const pages = {da:0,en:0};
    const urls = Object.fromEntries(Object.keys(URLS).map(slug=>[slug,0]));
    const countries = {};
    const devices = {desktop:0,mobile:0,tablet:0,unknown:0};
    const sources = {search:0,direct:0,linkedin:0,internal:0,other:0,unknown:0};
    let legacyViews=0,firstCountryDay=null,firstRecordedDay=null;
    for (const path of paths) {
      const view = parseView(path);
      if (!view || view.site !== id || view.day > today || view.day < retentionStart) continue;
      if (!firstRecordedDay || view.day < firstRecordedDay) firstRecordedDay=view.day;
      if (!view.legacy && (!firstCountryDay || view.day < firstCountryDay)) firstCountryDay=view.day;
      if (previousDays.has(view.day)) previousDaily[view.day]++;
      if (!currentDays.has(view.day)) continue;
      daily[view.day]++;
      pages[URLS[view.page].lang]++;
      urls[view.page]++;
      countries[view.country]=(countries[view.country]||0)+1;
      devices[view.device]++;
      sources[view.source]++;
      if (view.legacy) legacyViews++;
    }
    const enqDaily = Object.fromEntries(range.map(day=>[day,0]));
    let enqPrevious = 0;
    for (const path of contactPaths) {
      const day = contactDay(path);
      if (!day || day > today || day < retentionStart) continue;
      if (currentDays.has(day)) enqDaily[day]++;
      else if (previousDays.has(day)) enqPrevious++;
    }
    const enqTotal = Object.values(enqDaily).reduce((a,b)=>a+b,0);
    const total = Object.values(daily).reduce((a,b)=>a+b,0);
    const previousTotal = Object.values(previousDaily).reduce((a,b)=>a+b,0);
    const complete = previousRange[0] >= retentionStart && !!firstRecordedDay && firstRecordedDay <= previousRange[0];
    return {id,name,total,today:daily[today],average:total/days,activeDays:Object.values(daily).filter(n=>n>0).length,
      daily:range.map(day=>({day,views:daily[day]})),pages:Object.entries(pages).map(([page,views])=>({page,views})),
      countries:Object.entries(countries).map(([code,views])=>({code,views})).sort((a,b)=>b.views-a.views||a.code.localeCompare(b.code)),
      urls:Object.entries(urls).map(([slug,views])=>({slug,path:URLS[slug].path,views})).sort((a,b)=>b.views-a.views||a.path.localeCompare(b.path)),
      enquiries:{total:enqTotal,previous:enqPrevious,daily:range.map(day=>({day,count:enqDaily[day]}))},
      devices:Object.entries(devices).map(([category,views])=>({category,views})),
      sources:Object.entries(sources).map(([source,views])=>({source,views})),
      geography:{knownViews:total-(countries.ZZ||0),unknownViews:countries.ZZ||0,legacyViews,firstCountryDay},
      history:{firstRecordedDay},
      comparison:{total:previousTotal,complete,changePercent:complete && previousTotal>0 ? (total-previousTotal)/previousTotal*100 : null,
        daily:previousRange.map(day=>({day,views:previousDaily[day]}))}};
  });
  return {schemaVersion:2,days,timezone:'Europe/Copenhagen',today,generatedAt:now.toISOString(),sites};
}

