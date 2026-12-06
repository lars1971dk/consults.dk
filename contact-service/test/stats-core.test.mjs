import test from 'node:test';
import assert from 'node:assert/strict';
import { aggregate, validView, optedOut, dayRange, parseView, PAGES, SITES, ORIGINS, URLS } from '../lib/core.js';

test('Kun consults.dk og godkendte sider accepteres', () => {
  assert.deepEqual(Object.keys(SITES), ['consults']);
  assert.equal(PAGES.consults.length, 22);
  assert.equal(Object.keys(URLS).length, 22);
  assert.equal(validView('consults', 'da-forside'), true);
  assert.equal(validView('consults', 'en-home'), true);
  for (const [site, page] of [['solidtec', 'da'], ['solidtec', 'da-forside'], ['consults', 'da'], ['consults', 'email@example.dk'], ['consults', '../x'], ['other', 'en-home']]) {
    assert.equal(validView(site, page), false, site + '/' + page);
  }
  assert.deepEqual([...ORIGINS].sort(), ['https://consults.dk', 'https://www.consults.dk']);
});

test('Rapport tæller kun consults, korrekte datoer og lande/enheder', () => {
  const now = new Date('2026-10-14T10:00:00Z');
  const result = aggregate([
    'views/2026-10-13/consults/da-forside/DK/mobile/a.json',
    'views/2026-10-13/consults/en-home/DE/desktop/b.json',
    'views/2026-10-14/consults/da-hmi-scada/DK/desktop/c.json',
    'views/2026-10-14/solidtec/da/DK/desktop/d.json',
    'views/2026-10-14/consults/ukendt-side/DK/desktop/e.json',
    'views/2026-10-14/consults/da-forside/dk/desktop/f.json',
    'views/2026-10-20/consults/da-forside/DK/desktop/framtid.json',
    'views/2026-01-01/consults/da-forside/DK/desktop/gammel.json'
  ], 7, now);
  assert.equal(result.sites.length, 1);
  const site = result.sites[0];
  assert.equal(site.id, 'consults');
  assert.equal(site.total, 3);
  assert.equal(site.today, 1);
  assert.deepEqual(site.countries.map(c => [c.code, c.views]), [['DK', 2], ['DE', 1]]);
  assert.equal(site.devices.find(d => d.category === 'mobile').views, 1);
  assert.deepEqual(site.pages, [{ page: 'da', views: 2 }, { page: 'en', views: 1 }]);
  assert.deepEqual(site.urls.slice(0, 3).map(u => [u.path, u.views]), [['/', 1], ['/en/', 1], ['/hmi-scada/', 1]]);
  assert.equal(site.urls.length, 22);
  assert.equal(site.daily.length, 7);
  assert.equal(JSON.stringify(result).includes('solidtec'), false);
});

test('Stier med private data, forkerte lande og andre sites afvises', () => {
  assert.equal(parseView('views/2026-10-13/consults/da-forside/DK/mobile/x.json')?.site, 'consults');
  for (const path of ['views/2026-10-13/consults/da-forside/dk/mobile/x.json', 'views/2026-10-13/consults/da-forside/DK/phone/x.json', 'views/2026-10-13/solidtec/da/DK/mobile/x.json', 'views/2026-10-13/consults/mig@example.dk/DK/mobile/x.json']) {
    assert.equal(parseView(path), null, path);
  }
});

test('DNT og GPC fravælger tælling, og perioden er 7 dage', () => {
  assert.equal(optedOut({ dnt: '1' }), true);
  assert.equal(optedOut({ 'sec-gpc': '1' }), true);
  assert.equal(optedOut({}), false);
  assert.equal(dayRange(7, new Date('2026-10-14T10:00:00Z')).length, 7);
});
