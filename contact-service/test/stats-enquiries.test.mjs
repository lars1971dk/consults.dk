import test from 'node:test';
import assert from 'node:assert/strict';
import { aggregate, contactDay } from '../lib/core.js';
import { createHandler } from '../api/contact.js';

const now = new Date('2026-10-14T10:00:00Z');
const res = () => ({ code: 0, headers: {}, body: null, setHeader(k, v) { this.headers[k] = v; }, status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; }, end() { return this; } });

test('Henvendelser tælles pr. dag, med forrige periode, og ugyldige stier ignoreres', () => {
  const contacts = [
    'contacts/2026-10-14/a.json', 'contacts/2026-10-14/b.json', 'contacts/2026-10-10/c.json',
    'contacts/2026-10-05/d.json', // forrige periode (7 dage)
    'contacts/2026-10-20/framtid.json', 'contacts/2026-01-01/gammel.json',
    'contacts/2026-10-14/mig@example.dk.json', 'views/2026-10-14/consults/da-forside/DK/mobile/x.json'
  ];
  const site = aggregate([], 7, now, contacts).sites[0];
  assert.equal(site.enquiries.total, 3);
  assert.equal(site.enquiries.previous, 1);
  assert.equal(site.enquiries.daily.length, 7);
  assert.equal(site.enquiries.daily.at(-1).count, 2);
  assert.equal(contactDay('contacts/2026-10-14/a.json'), '2026-10-14');
  assert.equal(contactDay('contacts/2026-10-14/a@b.json'), null);
  assert.deepEqual(aggregate([], 7, now).sites[0].enquiries.total, 0);
});

const body = { firma: 'Test ApS', navn: 'Test Person', email: 'test@example.dk', besked: 'Dette er en testbesked til CONSULTS.', lang: 'da' };
const request = () => ({ method: 'POST', headers: { origin: 'https://consults.dk', 'content-type': 'application/json' }, body: { ...body } });
const base = { ready: () => true, reserve: async () => true, send: async () => ({ copySent: false }) };

test('Leveret henvendelse tælles én gang, og tællingen gemmer ingen persondata', async () => {
  let counted = 0, args;
  const handler = createHandler({ ...base, count: async (...a) => { counted++; args = a; }, exclude: async () => false, settings: async () => ({ rules: [] }) });
  const r = res(); await handler(request(), r);
  assert.equal(r.code, 200); assert.equal(counted, 1); assert.deepEqual(args, []);
});

test('Udelukkede IP-adresser, fejlede leverancer og honeypot tælles ikke', async () => {
  let counted = 0; const count = async () => { counted++; };
  const excluded = createHandler({ ...base, count, exclude: async () => true, settings: async () => ({ rules: [] }) });
  let r = res(); await excluded(request(), r); assert.equal(r.code, 200); assert.equal(counted, 0);
  const failing = createHandler({ ...base, send: async () => { throw new Error('smtp'); }, count, exclude: async () => false, settings: async () => ({ rules: [] }) });
  r = res(); await failing(request(), r); assert.equal(r.code, 503); assert.equal(counted, 0);
  const normal = createHandler({ ...base, count, exclude: async () => false, settings: async () => ({ rules: [] }) });
  const spam = request(); spam.body.website = 'http://spam.example';
  r = res(); await normal(spam, r); assert.equal(counted, 0);
});

test('Fejl i statistikken ændrer aldrig svaret til en leveret henvendelse', async () => {
  const handler = createHandler({ ...base, count: async () => { throw new Error('blob'); }, exclude: async () => false, settings: async () => ({ rules: [] }) });
  const r = res(); await handler(request(), r);
  assert.equal(r.code, 200); assert.equal(r.body.ok, true);
});

import {parseView as pv2,aggregate as ag2} from '../lib/core.js';
import t2 from 'node:test';
import a2 from 'node:assert/strict';
t2('trafikkilde læses og aggregeres',()=>{
 const base='views/2026-10-13/consults/da-forside/DK/desktop/';
 a2.equal(pv2(base+'s-search/a.json').source,'search');
 a2.equal(pv2(base+'a.json').source,'unknown');
 a2.equal(pv2(base+'s-evil/a.json').source,'unknown');
 const r=ag2([base+'s-search/a.json',base+'s-linkedin/b.json',base+'c.json'],7,new Date('2026-10-13T12:00:00Z'));
 const s=Object.fromEntries(r.sites[0].sources.map(x=>[x.source,x.views]));
 a2.deepEqual([s.search,s.linkedin,s.unknown],[1,1,1]);
});
