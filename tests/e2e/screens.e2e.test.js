// End-to-end: the map overview, trips timeline, gear list and Settings page.
//
//   node --test tests/e2e/
//
// Same setup as catalog.e2e.test.js: Playwright, plus HIKE_LIBS_DIR to serve
// the CDN libraries locally and PLAYWRIGHT_CHROMIUM for a specific browser.
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

let playwright = null;
try{ playwright = require('playwright'); }catch(e){}

const { createFakeSupabase, fakeSession } = require('./fake-supabase.js');

const ROOT = path.resolve(__dirname, '../..');
const SUPABASE_HOST = 'agdtujbsojhujffvhqcb.supabase.co';
const SESSION_KEY = 'sb-agdtujbsojhujffvhqcb-auth-token';
const ME = 'aaaaaaaa-0000-4000-8000-000000000001';

function serveRepo(){
  const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'application/javascript', '.json': 'application/json', '.png': 'image/png' };
  const server = http.createServer((req, res)=>{
    const rel = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html';
    const file = path.join(ROOT, rel);
    if(!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()){ res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise(r => server.listen(0, '127.0.0.1', ()=> r(server)));
}

const LIBS = {
  'leaflet/1.9.4/leaflet.min.css': ['leaflet/dist/leaflet.css', 'text/css'],
  'leaflet/1.9.4/leaflet.min.js': ['leaflet/dist/leaflet.js', 'application/javascript'],
  'leaflet.heat/0.2.0/leaflet-heat.js': ['leaflet.heat/dist/leaflet-heat.js', 'application/javascript'],
  '@zxing/library@0.21.3/umd/index.min.js': ['@zxing/library/umd/index.min.js', 'application/javascript'],
  '@supabase/supabase-js@2.108.0/dist/umd/supabase.js': ['@supabase/supabase-js/dist/umd/supabase.js', 'application/javascript'],
  'maplibre-gl/5.24.0/maplibre-gl.min.js': ['maplibre-gl/dist/maplibre-gl.js', 'application/javascript'],
  'maplibre-gl/5.24.0/maplibre-gl.min.css': ['maplibre-gl/dist/maplibre-gl.css', 'text/css'],
  '@maplibre/maplibre-gl-leaflet@0.1.4/leaflet-maplibre-gl.js': ['@maplibre/maplibre-gl-leaflet/leaflet-maplibre-gl.js', 'application/javascript'],
};

const GEAR = [
  ['Copper Spur HV UL2', 'Big Agnes', 'Shelter', 1219, 'active'],
  ['Exos 58', 'Osprey', 'Backpack', 1212, 'active'],
  ['Revelation 20', 'Enlightened Equipment', 'Sleep system', 640, 'active'],
  ['NeoAir XLite NXT', 'Therm-a-Rest', 'Sleep system', 370, 'active'],
  ['Distance Carbon Z', 'Black Diamond', 'Other', 298, 'wishlist'],
].map(([name, brand, category, weightGrams, status], i) =>
  ({ id: 'g' + i, name, brand, category, weightGrams, quantity: 1, status, notes: '' }));

// A straight climb: `climb` metres over ~n * 111 m heading north.
function gpx(name, isoDate, lat, climb, n = 40){
  const pts = Array.from({ length: n }, (_, i) =>
    '<trkpt lat="' + (lat + i * 0.001).toFixed(5) + '" lon="7.60000"><ele>' + (1000 + climb * i / (n - 1)).toFixed(1) + '</ele>' +
    '<time>' + isoDate + 'T08:' + String(i % 60).padStart(2, '0') + ':00Z</time></trkpt>').join('');
  return Buffer.from('<?xml version="1.0"?><gpx version="1.1" creator="test" xmlns="http://www.topografix.com/GPX/1/1">' +
    '<trk><name>' + name + '</name><type>hiking</type><trkseg>' + pts + '</trkseg></trk></gpx>');
}

function isoInDays(days){
  const d = new Date(); d.setDate(d.getDate() + days);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

let server, baseUrl;
test.before(async ()=>{
  if(!playwright) return;
  server = await serveRepo();
  baseUrl = 'http://127.0.0.1:' + server.address().port;
});
test.after(()=> server && server.close());

// fake: a fake-supabase.js instance; when given, the browser is signed in
// against it and the local data starts empty (a fresh phone).
async function launch(t, viewport = { width: 1280, height: 900 }, fake = null){
  const browser = await playwright.chromium.launch(Object.assign({ args: ['--no-sandbox'] },
    process.env.PLAYWRIGHT_CHROMIUM ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM } : {}));
  t.after(()=> browser.close());
  // viewport.touch: a touch phone (taps, not mouse clicks).
  const { touch, ...size } = viewport;
  const ctx = await browser.newContext({ viewport: size, serviceWorkers: 'block', hasTouch: !!touch, isMobile: !!touch });
  if(process.env.HIKE_LIBS_DIR){
    await ctx.route(/cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net/, route=>{
      const key = Object.keys(LIBS).find(k => route.request().url().includes(k));
      if(!key) return route.abort();
      route.fulfill({ status: 200, contentType: LIBS[key][1], body: fs.readFileSync(path.join(process.env.HIKE_LIBS_DIR, LIBS[key][0])) });
    });
  }
  await ctx.route(/fonts\.|tile\.openstreetmap|arcgisonline|opentopomap|cartocdn|geo\.admin\.ch|maps\.eox\.at|waymarkedtrails|maptoolkit|mapterhorn|supabase\.co/, r => r.abort());
  // Registered last so it wins over the blanket supabase.co block above.
  if(fake) await ctx.route(new RegExp(SUPABASE_HOST.replace(/\./g, '\\.')), r => fake.handle(r));
  await ctx.addInitScript(({ gear, session, key })=>{
    if(localStorage.getItem('e2e-seeded')) return;
    localStorage.setItem('e2e-seeded', '1');
    if(session) localStorage.setItem(key, JSON.stringify(session));
    else localStorage.setItem('waypoints-gear-v1', JSON.stringify(gear));
  }, { gear: GEAR, session: fake ? fakeSession(ME) : null, key: SESSION_KEY });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if(m.type() === 'error' && !/Failed to load resource|net::/.test(m.text())) errors.push(m.text()); });
  await page.goto(baseUrl + '/index.html');
  await page.waitForSelector('.nav-tab');
  return { page, errors };
}

async function importHikes(page){
  await page.click('.nav-tab[data-page="trips"]');
  await page.click('#importActivitiesBtn');
  await page.setInputFiles('#importInput', [
    { name: 'eiger.gpx', mimeType: 'application/gpx+xml', buffer: gpx('Eiger trail', '2025-07-10', 46.60, 600) },
    { name: 'hike.gpx', mimeType: 'application/gpx+xml', buffer: gpx('Hike', '2025-08-15', 46.70, 300) },
  ]);
  await page.waitForSelector('#importStepReview', { state: 'visible' });
  await page.click('#importConfirmBtn');
  await page.waitForSelector('#importStepDone', { state: 'visible' });
  await page.click('#importViewTripsBtn');
}

const text = async (page, sel) => {
  // Stat tiles count up for a moment when they change; read the final value.
  if(sel.startsWith('#stat')) await page.waitForSelector(sel + ':not([data-counting])');
  return page.$eval(sel, el => el.textContent.trim());
};

test('map overview shows km, metres up, trips and countries, and opens the import', { skip: !playwright }, async t=>{
  const { page, errors } = await launch(t);
  await importHikes(page);
  await page.click('.nav-tab[data-page="map"]');
  assert.equal(await text(page, '#statTrips'), '2');
  assert.ok(Number(await text(page, '#statDistance')) >= 8, 'two ~4.3 km tracks');
  assert.equal(await text(page, '#statClimb'), '900');
  // Year in review: both test hikes are in 2025.
  assert.equal(await page.inputValue('#yearReviewSelect'), '2025');
  assert.match(await text(page, '#yearReviewText'),
    /^2 walks on 2 days · \d+\.\d km · 900 m upLongest: .+, [\d.]+ km · Highest: 1,600 m on Eiger trail · Busiest month: (July|August)$/);
  // Personal bests, all time.
  const bests = await page.$$eval('#personalBests li', els => els.map(li => [...li.children].map(c => c.textContent)));
  assert.equal(bests[0][0], 'Longest walk');
  assert.match(bests[0][1], /^\d+\.\d km$/);
  assert.equal(await page.getAttribute('#personalBests li:has-text("Highest point") .pb-walk', 'title'), 'Eiger trail, 10 Jul 2025');
  assert.deepEqual(bests.find(b => b[0] === 'Biggest climb'), ['Biggest climb', '600 m up', 'Eiger trail']);
  assert.deepEqual(bests.find(b => b[0] === 'Highest point'), ['Highest point', '1,600 m', 'Eiger trail']);
  // Picking another year: its numbers, with a short fade.
  await page.evaluate(()=>{ tracks.push({ id: 'y24', name: 'Old walk', date: '2024-09-01', distanceKm: 7.25, elevationGainM: 300, points: [[45, 7], [45.01, 7]] }); renderStats(); });
  await page.selectOption('#yearReviewSelect', '2024');
  assert.match(await text(page, '#yearReviewText'), /^1 walk on 1 day · 7\.3 km · 300 m up/);
  assert.equal(await page.$eval('#yearReviewText', el => getComputedStyle(el).animationName), 'year-review-swap');
  await page.selectOption('#yearReviewSelect', '2025');
  // ...and a year with one before it is set against that year.
  assert.match(await text(page, '#yearReviewText'), /vs 2024: \+\d+\.\d km · \+600 m up · \+1 walk$/);
  await page.evaluate(()=>{ tracks.pop(); yearReviewYear = null; renderStats(); });
  // A hike in focus gets km markers once zoomed in; none without focus.
  const kmShown = () => page.locator('#map .km-marker').count();
  await page.evaluate(()=>{ const t = tracks[0]; map.setView(t.points[Math.floor(t.points.length / 2)], 13, { animate: false }); });
  assert.equal(await kmShown(), 0, 'nothing in focus');
  const want = await page.evaluate(()=>{ setTrackFocus({ trackId: tracks[0].id }); return TrackCore.kmMarkers(tracks[0].points).length; });
  assert.ok(want > 0);
  assert.equal(await kmShown(), want);
  // They fade in when the focus changes, not again on a pan; the chip slides in.
  assert.equal(await page.locator('#map .km-marker.is-fresh').count(), want);
  assert.equal(await page.$eval('#trackFocusChip', el => getComputedStyle(el).animationName), 'chip-in');
  await page.evaluate(()=> new Promise(r => { map.once('moveend', r); map.panBy([30, 0], { animate: false }); }));
  assert.equal(await kmShown(), want);
  assert.equal(await page.locator('#map .km-marker.is-fresh').count(), 0, 'no replay after panning');
  // ...and its high point (the Eiger trail test hike climbs to 1,600 m).
  assert.deepEqual(await page.$$eval('#map .summit-marker', els => els.map(e => e.textContent)),
    [await page.evaluate(()=> '\u25B2 ' + TrackCore.highestPoint(tracks[0]).eleM.toLocaleString('en-US') + ' m')]);
  await page.evaluate(()=> setTrackFocus(null));
  assert.equal(await kmShown(), 0);
  assert.equal(await page.locator('#map .summit-marker').count(), 0);
  // A change while the map is showing counts up, then lands on the new value.
  const counting = await page.evaluate(()=>{
    trips.push({ id: 'trip_x', name: 'X', trackIds: [], gearIds: [], status: 'planned', createdAt: 2 });
    renderStats();
    return document.getElementById('statTrips').hasAttribute('data-counting');
  });
  assert.ok(counting, 'counts up while visible');
  assert.equal(await text(page, '#statTrips'), '3');
  await page.evaluate(()=>{ trips.pop(); renderStats(); });
  await page.click('#mapImportBtn');
  await page.waitForSelector('#importModalOverlay', { state: 'visible' });
  assert.ok(await page.isVisible('#pageTrips'), 'import opens over the Trips page');
  assert.deepEqual(errors, []);
});

test('trips: countdown card for the next trip, completed trips grouped by month with profiles', { skip: !playwright }, async t=>{
  const { page, errors } = await launch(t);
  await importHikes(page);
  await page.click('#addTripBtn');
  await page.fill('#tripName', 'Tour du Mont Blanc');
  await page.fill('#tripDate', isoInDays(30));
  await page.click('#tripForm button[type="submit"]');

  await page.waitForSelector('#nextTripCard:not([hidden])');
  assert.equal(await text(page, '#nextTripNum'), '30');
  assert.equal(await text(page, '#nextTripUnit'), 'days to go');
  // Further off it counts in months, then years (the exact days on hover).
  const far = async n => page.evaluate(async ([d]) => {
    trips.find(tr => tr.name === 'Tour du Mont Blanc').date = d; renderTripCards();
    return [document.getElementById('nextTripNum').textContent, document.getElementById('nextTripUnit').textContent, document.getElementById('nextTripCard').title];
  }, [isoInDays(n)]);
  assert.deepEqual(await far(200), ['7', 'months to go', '200 days to go']);
  assert.deepEqual(await far(1316), ['4', 'years to go', '1,316 days to go']);
  assert.deepEqual(await far(30), ['30', 'days to go', '']);
  assert.equal(await text(page, '#nextTripName'), 'Tour du Mont Blanc');
  assert.match(await text(page, '#nextTripMeta'), /nothing packed yet/);
  assert.ok(!(await page.isVisible('#tripPlannedGrid')), 'the only planned trip is in the countdown card, not repeated');

  const months = await page.$$eval('.timeline-month-title', els => els.map(e => e.textContent));
  assert.deepEqual(months, ['August 2025', 'July 2025']);
  assert.equal(await page.locator('.trip-card-timeline svg.trip-card-profile').count(), 2);
  assert.match(await text(page, '.timeline-month:first-child .trip-card-up'), /↑ 300 m/);

  await page.click('#nextTripCard');
  await page.waitForSelector('#tripDetailView', { state: 'visible' });
  assert.equal(await text(page, '#tripDetailTitle'), 'Tour du Mont Blanc');
  assert.ok(!(await page.isVisible('#tripDaylight')), 'no route yet, so no sunrise line');
  // Give the planned trip a route start: sunrise and sunset show for that day.
  await page.evaluate(()=>{
    const trip = trips.find(tr => tr.name === 'Tour du Mont Blanc');
    tracks.push({ id: 't_plan', name: 'Plan', planned: true, distanceKm: 2, points: [[45.92, 6.87], [45.93, 6.88]] });
    trip.trackIds = (trip.trackIds || []).concat('t_plan');
    renderTripDetail();
  });
  assert.match(await text(page, '#tripDaylight'), /^Sunrise \d.+ · sunset \d.+ · \d+ h \d+ min of daylight on /);
  // ...and the latest start that finishes an hour before sunset (a 2 km plan: 35 min with breaks).
  assert.match(await text(page, '#tripDaylight'), /\(your time zone\)\. It's about 35 min with breaks: start by \d.+ to finish an hour before sunset\.$/);
  // The moon on the first night, and on a known full-moon night (17–18 Sep 2024).
  assert.match(await text(page, '#tripMoon'), /^Moon on the first night: \d+ % lit \((waxing|waning)\) — .+\.$/);
  assert.equal(await page.getAttribute('#tripMoon .moon-icon', 'aria-hidden'), 'true', 'a small drawn moon, for the eye only');
  assert.match(await page.evaluate(()=>{ renderTripMoon({ sunset: Date.UTC(2024, 8, 17, 19, 0) }); return document.getElementById('tripMoon').textContent; }),
    /^Moon on the first night: (99|100) % lit \(waxing\) — bright enough to see by on open ground, though it hides fainter stars\.$/);
  // An elevation profile sweeps in the first time only, not on every re-render.
  const sweeps = await page.evaluate(()=>{
    const walked = trips.find(tr => tripTracks(tr).some(t => t.profile && t.profile.length > 1));
    showTripDetail(walked.id);
    const first = document.querySelectorAll('#tripTrackList svg.ele-draw-in').length;
    renderTripDetail();
    return [first, document.querySelectorAll('#tripTrackList svg.ele-draw-in').length];
  });
  assert.deepEqual(sweeps, [1, 0]);
  // A walked trip shows its time out (the test hikes take 39 min each).
  assert.ok(await page.isVisible('#tripStatTimeCard'));
  assert.match(await text(page, '#tripStatTime'), /^(39 min|1 h 18)$/);
  // Each walked track says how steep it gets (the test hikes climb steadily north).
  assert.match(await text(page, '#tripTrackList .track-terrain'), /^Steepest climb \d+ % at km \d+\.\d · top [\d,]+ m/);
  // The profile shades that climb when it's 6 % or more, with the same grade.
  const steep = await page.evaluate(()=>{
    const pct = +/^Steepest climb (\d+) %/.exec(document.querySelector('#tripTrackList .track-terrain').textContent)[1];
    const band = document.querySelector('#tripTrackList .ele-steep');
    return { pct, band: band ? band.textContent : null };
  });
  assert.ok(steep.pct >= 6, 'the test hikes climb 7–14 %');
  assert.equal(steep.band, steep.pct + ' %');
  // ...and how its distance splits between up, down and flat (the test hikes only climb).
  assert.match(await page.$eval('#tripTrackList .track-terrain + .track-terrain', el => el.textContent), /^\d+\.\d km up( · \d+\.\d km flat)?$/);
  assert.deepEqual(errors, []);
});

test('trips: packing mode ticks gear off with big rows and keeps the ticks', { skip: !playwright }, async t=>{
  const { page, errors } = await launch(t);
  await page.click('.nav-tab[data-page="trips"]');
  await page.evaluate(async ()=>{
    trips.push({ id: 'trip_pack', name: 'Hut weekend', trackIds: [], gearIds: ['g0', 'g1', 'g2'], status: 'planned', date: '2030-07-01', createdAt: 1 });
    await saveTrips();
    showTripDetail('trip_pack');
  });
  assert.ok(await page.isHidden('#tripPackProgress'), 'nothing packed, not packing: no progress bar');
  // Shelter 1219 g + pack 1212 g are base; the quilt is set to worn here.
  await page.evaluate(()=>{ gearItems.find(g => g.id === 'g2').packRole = 'worn'; renderTripDetail(); });
  assert.equal(await text(page, '#tripPackSplit'), 'Base 2.4 kgWorn 640 gConsumable —');
  // The pack weight card counts what's in the pack, not the worn quilt; with it, skin-out, on hover.
  assert.equal(await text(page, '#tripStatWeight'), '2.4 kg');
  assert.equal(await text(page, '#tripStatSkinOut'), '3.1 kg with worn', 'also on the card, for phones');
  assert.equal(await page.$eval('#tripStatWeight', el => el.parentElement.title), 'In the pack: base + consumables. With what you wear (skin-out): 3.1 kg.');
  // The Ten Essentials: only shelter is packed so far.
  assert.equal(await text(page, '#tripEssentials'), 'Essentials: nothing packed yet for navigation, a headlamp, sun protection, first aid, ' +
    'a knife or repair kit, fire, extra food, extra water and extra clothes — part of the Ten Essentials for any trip.');
  const allTen = await page.evaluate(()=>{
    const extra = [['Topo map', 'Navigation'], ['Headlamp', 'Electronics'], ['Sunscreen', 'Hygiene'], ['First aid kit', 'Safety'], ['Pocket knife', 'Other'],
      ['Mini lighter', 'Other'], ['Trail mix', 'Food'], ['Water bottle', 'Water'], ['Fleece', 'Clothing']].map(([name, category], i) =>
      ({ id: 'e' + i, name, category, weightGrams: 50, quantity: 1, status: 'active' }));
    gearItems.push(...extra);
    const tr = trips.find(x => x.id === 'trip_pack'), before = tr.gearIds.slice();
    tr.gearIds = before.concat(extra.map(g => g.id)); renderTripDetail();
    const first = () => [...document.querySelectorAll('.trip-plan-notes > p')].find(p => !p.hidden).id;
    const el = document.getElementById('tripEssentials'), out = [el.textContent, el.classList.contains('needs-attention'), first()];
    tr.gearIds = before; gearItems.splice(gearItems.length - extra.length); renderTripDetail();
    return out;
  });
  assert.deepEqual(allTen, ['Essentials: all ten covered.', false, 'tripFoodPlan'], 'essentials done: no amber mark; the food (still short) now leads');
  // Lines to act on come first in the card.
  assert.deepEqual(await page.$eval('.trip-plan-notes', c => [...c.children].filter(p => !p.hidden).slice(0, 2).map(p => p.id)), ['tripFoodPlan', 'tripEssentials']);
  assert.ok(await page.$eval('#tripEssentials', el => el.classList.contains('needs-attention')), 'missing essentials are marked');
  assert.ok(await page.isHidden('#tripBaseCompare'), 'no earlier trip to compare with');
  await page.evaluate(async ()=>{
    trips.push({ id: 'tb1', name: 'Old loop', trackIds: [], gearIds: ['g0', 'g1', 'g3'], status: 'completed', date: '2029-05-01', createdAt: 2 },
      { id: 'tb2', name: 'Older loop', trackIds: [], gearIds: ['g0'], status: 'completed', date: '2028-05-01', createdAt: 3 },
      { id: 'tb3', name: 'Later loop', trackIds: [], gearIds: ['g0'], status: 'completed', date: '2031-05-01', createdAt: 4 });
    renderTripDetail();
  });
  // 2,431 g now against 2,801 g on the latest trip before this one.
  assert.equal(await text(page, '#tripBaseCompare'), 'Base weight: 370 g lighter than on Old loop (1 May 2029).');
  await page.evaluate(()=>{ trips = trips.filter(tr => !/^tb/.test(tr.id)); renderTripDetail(); });
  assert.match(await text(page, '#tripBigThree'), /^Big three: 3\.1 kg \(pack 1\.2 kg · shelter 1\.2 kg · sleep system 640 g\) — usually the first place to save weight\.$/);
  await page.click('#tripPackBtn');
  assert.equal(await page.getAttribute('#tripPackBtn', 'aria-pressed'), 'true');
  assert.equal(await page.locator('#tripGearSummaryList .pack-row').count(), 3);
  const h = await page.$eval('#tripGearSummaryList .pack-row', el => el.getBoundingClientRect().height);
  assert.ok(h >= 48, 'rows are big enough to tap: ' + h);
  assert.equal(await text(page, '#tripPackProgressText'), '0 of 3 packed');
  await page.click('#tripGearSummaryList .pack-row >> text=Exos 58');
  assert.equal(await text(page, '#tripPackProgressText'), '1 of 3 packed');
  assert.equal(await page.getAttribute('#tripGearSummaryList .pack-row:has-text("Exos 58")', 'aria-pressed'), 'true');
  // Only the row just ticked plays the pop.
  assert.deepEqual(await page.$$eval('#tripGearSummaryList .just-packed', els => els.map(e => e.querySelector('.trip-track-row-name').textContent)), ['Exos 58']);
  assert.equal(await page.$eval('#tripGearSummaryList .just-packed .pack-check', el => getComputedStyle(el).animationName), 'pack-pop');
  // Copy list: the gear as a checklist with weights, ticked where packed.
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.click('#tripCopyListBtn');
  await page.waitForFunction(()=> /^Packing list copied/.test(document.getElementById('globalToast').textContent));
  assert.deepEqual((await page.evaluate(()=> navigator.clipboard.readText())).split('\n'), [
    'Hut weekend — packing list (Mon 1 Jul 2030)', 'Total 3.1 kg · base 2.4 kg · worn 640 g · consumable —',
    '', 'Backpack', '☑ Exos 58 — 1.2 kg', '', 'Shelter', '☐ Copper Spur HV UL2 — 1.2 kg', '', 'Sleep system', '☐ Revelation 20 — 640 g']);
  assert.deepEqual(await page.evaluate(()=> trips.find(tr => tr.id === 'trip_pack').packedIds), ['g1']);
  // Ticking the rest finishes it: green with a tick, then untick one to go back.
  assert.equal(await page.locator('#tripPackProgress.is-complete').count(), 0);
  await page.click('#tripGearSummaryList .pack-row >> text=Copper Spur HV UL2');
  await page.click('#tripGearSummaryList .pack-row >> text=Revelation 20');
  assert.equal(await text(page, '#tripPackProgressText'), 'All 3 items packed');
  assert.equal(await page.locator('#tripPackProgress.is-complete').count(), 1);
  assert.equal(await page.$eval('#tripPackProgressText', el => getComputedStyle(el, '::before').content), '"✓\u00a0"');
  await page.click('#tripGearSummaryList .pack-row >> text=Copper Spur HV UL2');
  await page.click('#tripGearSummaryList .pack-row >> text=Revelation 20');
  assert.equal(await page.locator('#tripPackProgress.is-complete').count(), 0);
  // Done packing: back to the plain list, the tick and progress stay.
  await page.click('#tripPackBtn');
  assert.equal(await page.locator('#tripGearSummaryList .pack-row').count(), 0);
  assert.equal(await page.locator('#tripGearSummaryList .is-packed').count(), 1);
  assert.equal(await text(page, '#tripPackProgressText'), '1 of 3 packed');
  assert.deepEqual(errors, []);
});

test('trips: × in the trip dialog deletes a track from the app, and Undo brings it back into its trips', { skip: !playwright }, async t=>{
  const { page, errors } = await launch(t);
  await page.click('.nav-tab[data-page="trips"]');
  await page.evaluate(async ()=>{
    tracks.push({ id: 't_a', name: 'Ridge walk', distanceKm: 8, points: [[46, 7.5], [46.05, 7.5]] },
      { id: 't_b', name: 'Lake loop', distanceKm: 5, points: [[46.1, 7.5], [46.12, 7.5]] });
    trips.push({ id: 'tr_u', name: 'Two walks', trackIds: ['t_a', 't_b'], gearIds: [], status: 'completed', date: '2026-05-01', createdAt: 1 });
    await saveTracks(); await saveTrips();
    openTripModal('tr_u');
  });
  await page.waitForSelector('#tripModalOverlay', { state: 'visible' });
  assert.equal(await page.getAttribute('#tripTrackPicker .trip-gear-row:has-text("Ridge walk") .track-remove', 'aria-label'), 'Delete Ridge walk from the app');
  await page.click('#tripTrackPicker .trip-gear-row:has-text("Ridge walk") .track-remove');
  await page.waitForSelector('#globalToast:not([hidden]) .toast-action');
  assert.match(await text(page, '#globalToast'), /^Deleted “Ridge walk” from the app\.Undo$/);
  assert.deepEqual(await page.evaluate(()=> [tracks.map(x => x.id), trips.find(x => x.id === 'tr_u').trackIds]), [['t_b'], ['t_b']]);
  await page.click('#globalToast .toast-action');
  await page.waitForFunction(()=> tracks.length === 2);
  assert.deepEqual(await page.evaluate(()=> [tracks.map(x => x.id), trips.find(x => x.id === 'tr_u').trackIds]), [['t_a', 't_b'], ['t_a', 't_b']], 'back in place');
  assert.ok(await page.isChecked('#tripTrackPicker input[data-id="t_a"]'), 'still ticked for this trip');
  assert.deepEqual(errors, []);
});

test('trips: a planned route splits into days of about the chosen distance', { skip: !playwright }, async t=>{
  const { page, errors } = await launch(t);
  await page.click('.nav-tab[data-page="trips"]');
  await page.evaluate(async ()=>{
    tracks.push({ id: 't_route', name: 'Hut to hut', planned: true, distanceKm: 32, elevationGainM: 500, elevationLossM: 300,
      minEleM: 1000, maxEleM: 1500, points: [[46, 7.5], [46.3, 7.5]], profile: [[0, 1000], [10, 1500], [20, 1200], [32, 1200]] });
    trips.push({ id: 'trip_days', name: 'Three huts', trackIds: ['t_route'], gearIds: [], status: 'planned', date: '2030-07-05', createdAt: 1 });
    await saveTrips();
    showTripDetail('trip_days');
  });
  assert.ok(await page.isVisible('#tripDaysSection'));
  assert.match(await text(page, '#tripDaysList'), /Set a daily distance/);
  // Water for the whole route while it isn't split into days.
  assert.equal(await text(page, '#tripWaterPlan'), 'Water: about 4.5 L for 8 h 50 min of walking — up to 9 L in heat or on hard climbs. Plan where to refill.');
  await page.fill('#tripDailyKm', '15');
  const rows = await page.$$eval('#tripDaysList .trip-day-row', els => els.map(e => e.textContent));
  assert.equal(rows.length, 2, '32 km at 15 a day: the 2 km left over joins day 2');
  assert.match(rows[0], /^Day 1 · Fri 5 Jul 2030km 0\.0–15\.0 · ↑ 500 m ↓ 150 m · about /);
  assert.match(rows[1], /^Day 2 · Sat 6 Jul 2030km 15\.0–32\.0/);
  assert.equal(await page.evaluate(()=> trips.find(tr => tr.id === 'trip_days').dailyKm), 15);
  // The profile marks where day 2 starts.
  assert.deepEqual(await page.$$eval('#tripTrackList .ele-day-mark', els => els.map(e => [e.textContent, e.style.left])), [['Day 2', '46.88%']]);
  assert.match(await page.getAttribute('#tripTrackList .ele-profile', 'aria-label'), / Day 2 starts at 15\.0 km\. /);
  // The steepest climb (500 m up in the first 10 km: 5 %) is under the 6 % mark, so no band.
  assert.equal(await page.locator('#tripTrackList .ele-steep').count(), 0);
  // ...and for the longest day once it is.
  assert.equal(await text(page, '#tripWaterPlan'), 'Water: about 2.5 L on the longest day (4 h 35 min of walking) — up to 4.5 L in heat or on hard climbs. Plan where to refill.');
  // A high route gets an altitude note (this one tops out at 1,500 m: none).
  assert.ok(await page.isHidden('#tripAltitude'));
  const alt = await page.evaluate(()=>{
    const t = tracks.find(x => x.id === 't_route'), before = t.profile, tr = trips.find(x => x.id === 'trip_days');
    t.profile = [[0, 2000], [10, 3200], [20, 2800], [32, 2800]];
    renderTripDetail(); const multi = document.getElementById('tripAltitude').textContent;
    const daily = tr.dailyKm; delete tr.dailyKm; renderTripDetail(); const single = document.getElementById('tripAltitude').textContent;
    tr.dailyKm = daily; t.profile = before; renderTripDetail();
    return [multi, single];
  });
  assert.deepEqual(alt, ['Altitude: the route reaches 3,200 m. Above 3,000 m, sleep no more than 500 m higher each night, with a rest day every 3–4 days.',
    'Altitude: the route reaches 3,200 m. Altitude sickness is possible from about 2,500 m, mostly when you sleep high — go up slowly and head down if you feel unwell.']);
  assert.ok(await page.isHidden('#tripAltitude'), 'back to the low route');
  // Food for those days, against the food packed.
  assert.equal(await text(page, '#tripFoodPlan'), 'Food for 2 days: about 1.4–1.8 kg. No food in the gear list yet.');
  await page.evaluate(()=>{
    gearItems.push({ id: 'food1', name: 'Dinners', category: 'Food', weightGrams: 250, quantity: 4, status: 'active' });
    trips.find(tr => tr.id === 'trip_days').gearIds = ['food1'];
    renderTripDetail();
  });
  assert.equal(await text(page, '#tripFoodPlan'), 'Food for 2 days: about 1.4–1.8 kg. Packed so far: 1 kg, 400 g short.');
  await page.evaluate(()=>{ gearItems.find(g => g.id === 'food1').quantity = 6; renderTripDetail(); });
  assert.match(await text(page, '#tripFoodPlan'), /Packed: 1\.5 kg, about right\.$/);
  await page.fill('#tripDailyKm', '');
  assert.equal(await page.evaluate(()=> 'dailyKm' in trips.find(tr => tr.id === 'trip_days')), false);
  assert.equal(await page.locator('#tripTrackList .ele-day-mark').count(), 0, 'no marks once the route is one day again');
  assert.deepEqual(errors, []);
});

test('trips: a planned trip within 16 days shows the forecast at its start, further out says when to check', { skip: !playwright }, async t=>{
  const { page, errors } = await launch(t);
  const asked = [];
  let release; const answered = new Promise(r => { release = r; });   // the forecast waits until the test lets it through
  await page.context().route(/api\.open-meteo\.com\/v1\/forecast/, async r=>{
    await answered;
    const q = new URL(r.request().url()).searchParams;
    asked.push([q.get('latitude'), q.get('longitude'), q.get('start_date'), q.get('end_date')]);
    const from = q.get('start_date');
    r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' },
      body: JSON.stringify({ daily: { time: [from, q.get('end_date')], weather_code: [2, 63], temperature_2m_min: [4.2, 6], temperature_2m_max: [15.4, 11],
        precipitation_probability_max: [10, 80], precipitation_sum: [0, 12.5], wind_speed_10m_max: [18.3, 32] } }) });
  });
  await page.click('.nav-tab[data-page="trips"]');
  const soon = isoInDays(3), later = isoInDays(40);
  await page.evaluate(async ({ soon, later })=>{
    tracks.push({ id: 't_wx', name: 'Route', planned: true, distanceKm: 30, elevationGainM: 500, elevationLossM: 300, minEleM: 1000, maxEleM: 1500,
      points: [[46.0234, 7.7491], [46.2, 7.8]], profile: [[0, 1000], [15, 1500], [30, 1200]] });
    trips.push({ id: 'trip_wx', name: 'Soon', trackIds: ['t_wx'], gearIds: [], status: 'planned', date: soon, dailyKm: 15, createdAt: 1 });
    trips.push({ id: 'trip_far', name: 'Later', trackIds: ['t_wx'], gearIds: [], status: 'planned', date: later, createdAt: 2 });
    await saveTrips();
    showTripDetail('trip_wx');
  }, { soon, later });
  // While it loads: placeholder rows, announced as loading.
  await page.waitForSelector('#tripWeather .trip-weather-skeleton');
  assert.equal(await page.getAttribute('#tripWeather .trip-weather-skeleton', 'aria-label'), 'Loading the forecast');
  assert.equal(await page.locator('#tripWeather .trip-weather-skeleton span').count(), 2);
  // A rated quilt is packed: its Sleep line appears when the forecast arrives, with a short fade-in.
  await page.evaluate(()=>{ gearItems.find(g => g.id === 'g2').tempRating = '5°C'; trips.find(tr => tr.id === 'trip_wx').gearIds = ['g2']; renderTripDetail(); });
  assert.ok(await page.isHidden('#tripSleepCheck'), 'no forecast yet');
  release();
  await page.waitForSelector('#tripSleepCheck:not([hidden])');
  assert.ok(await page.$eval('#tripSleepCheck', el => el.classList.contains('plan-line-in')));
  await page.evaluate(()=>{ trips.find(tr => tr.id === 'trip_wx').gearIds = []; delete gearItems.find(g => g.id === 'g2').tempRating; renderTripDetail(); });
  await page.waitForSelector('#tripWeather .trip-weather-day');
  assert.equal(await page.locator('#tripWeather .trip-weather-skeleton').count(), 0, 'placeholders replaced');
  const days = await page.$$eval('#tripWeather .trip-weather-day', els => els.map(e => e.textContent));
  assert.equal(days.length, 2, 'two days at 15 km a day');
  assert.match(days[0], /Partly cloudy · 4 to 15 °C · rain 10 % · wind up to 18 km\/h$/);
  assert.match(days[1], /Rain · 6 to 11 °C · rain 80 % \(12\.5 mm\) · wind up to 32 km\/h$/);
  assert.equal(await page.$eval('#tripWeather .trip-weather-day strong', el => el.textContent), 'Partly cloudy', 'the weather word stands out');
  // A forecast with UV shows it on each day, amber from 6.
  assert.deepEqual(await page.evaluate(async ()=>{
    const d = tripForecastDaily['trip_wx'], el = document.getElementById('tripWeather');
    d.uv_index_max = [3.4, 7.6]; el.dataset.key = ''; forecastCache.forEach(v => { v.data.daily.uv_index_max = d.uv_index_max; });
    renderTripWeather(trips.find(tr => tr.id === 'trip_wx'), tripTracks(trips.find(tr => tr.id === 'trip_wx')));
    await new Promise(r => setTimeout(r, 50));
    const out = [...el.querySelectorAll('.trip-weather-uv')].map(u => u.textContent + (u.classList.contains('is-high') ? '!' : ''));
    forecastCache.forEach(v => { delete v.data.daily.uv_index_max; }); delete d.uv_index_max; el.dataset.key = '';
    renderTripWeather(trips.find(tr => tr.id === 'trip_wx'), tripTracks(trips.find(tr => tr.id === 'trip_wx')));
    await new Promise(r => setTimeout(r, 50));
    return out;
  }), ['UV 3', 'UV 8!']);
  assert.match(await text(page, '#tripWaterPlan'), /^Water: about [\d.]+ L on the longest day \(\d.* of walking, forecast high 15 °C\) — up to /, 'the water line uses the forecast');
  // The sleep system's rating against the forecast low (4.2 °C): only once there's a rated one packed.
  assert.ok(await page.isHidden('#tripSleepCheck'));
  const sleep = rating => page.evaluate(r => {
    gearItems.find(g => g.id === 'g2').tempRating = r; trips.find(tr => tr.id === 'trip_wx').gearIds = ['g2']; renderTripDetail();
    return document.getElementById('tripSleepCheck').textContent;
  }, rating);
  assert.equal(await sleep('5°C'), 'Sleep: Revelation 20 is rated to 5 °C, above the forecast low of 4 °C — bring a warmer bag or extra layers.');
  assert.equal(await sleep('-2 C'), 'Sleep: Revelation 20 is rated to −2 °C, comfortably below the forecast low of 4 °C.');
  // 80 % rain on day 2 and no waterproof packed (a pack's rain cover doesn't count): a marked line, gone once a jacket is packed.
  const rain = names => page.evaluate(n => {
    gearItems.push(...n.map((name, i) => ({ id: 'rg' + i, name, category: 'Clothing', weightGrams: 200, quantity: 1, status: 'active' })));
    trips.find(tr => tr.id === 'trip_wx').gearIds = ['g2', ...n.map((x, i) => 'rg' + i)]; renderTripDetail();
    const el = document.getElementById('tripRainGear'), out = el.hidden ? null : [el.textContent.replace(/on \w{3} \d+ \w{3} \d{4}/, 'on DAY'), el.classList.contains('needs-attention')];
    gearItems = gearItems.filter(g => !g.id.startsWith('rg')); trips.find(tr => tr.id === 'trip_wx').gearIds = ['g2']; renderTripDetail();
    return out;
  }, names);
  assert.deepEqual(await rain(['Pack rain cover']), ['Rain gear: 80 % chance of rain on DAY (12.5\u00a0mm) and no rain jacket packed — ' +
    'wet and windy is how hikers get cold; a hooded waterproof keeps you dry.', true]);
  assert.equal(await rain(['Torrentshell 3L rain jacket']), null);
  assert.equal(await rain(['Poncho']), null);
  // Pack load against body weight (set in Settings, kept on this device): base + consumables, not worn.
  const load = kg => page.evaluate(k => {
    const inp = document.getElementById('bodyWeightInput'); inp.value = k; inp.dispatchEvent(new Event('change'));
    gearItems.push({ id: 'pl1', name: 'Big pack', category: 'Backpack', weightGrams: 11000, quantity: 1, status: 'active' },
      { id: 'pl2', name: 'Boots', category: 'Footwear', weightGrams: 1500, quantity: 1, status: 'active', packRole: 'worn' });
    trips.find(tr => tr.id === 'trip_wx').gearIds = ['pl1', 'pl2']; renderTripDetail();
    const el = document.getElementById('tripPackLoad'), out = el.hidden ? null : [el.textContent, el.classList.contains('needs-attention')];
    gearItems = gearItems.filter(g => !g.id.startsWith('pl')); trips.find(tr => tr.id === 'trip_wx').gearIds = ['g2'];
    return [out, localStorage.getItem('hio-body-kg')];
  }, kg);
  assert.deepEqual(await load('50'), [['Pack load: 11 kg in the pack is 22 % of your body weight — above the common guide of about 20 %; ' +
    'the big three are the first place to save.', true], '50']);
  assert.deepEqual(await load('80'), [['Pack load: 11 kg in the pack is 14 % of your body weight — within the common guide of about 20 % ' +
    '(add water if it isn\u2019t listed).', false], '80']);
  assert.deepEqual(await load(''), [null, null], 'no body weight, no line');
  // Storms and strong wind: none in this forecast (wind up to 32 km/h)...
  assert.ok(await page.isHidden('#tripWeatherCheck'));
  // ...but thunder on day 1 and 70 km/h on day 2 get a marked line.
  const stormy = await page.evaluate(()=>{
    const d = tripForecastDaily['trip_wx'], keep = [d.weather_code, d.wind_speed_10m_max, d.temperature_2m_min];
    d.weather_code = [95, 66]; d.wind_speed_10m_max = [30, 70.4]; d.uv_index_max = [5.2, 8.4]; d.temperature_2m_min = [-3.6, 2];
    renderTripWeatherCheck(trips.find(tr => tr.id === 'trip_wx'));
    const el = document.getElementById('tripWeatherCheck'), out = [el.textContent.replace(/on \w{3} \d+ \w{3} \d{4}/g, 'on DAY'), el.classList.contains('needs-attention'),
      el.querySelectorAll('.plan-sublist li').length];
    [d.weather_code, d.wind_speed_10m_max, d.temperature_2m_min] = keep; delete d.uv_index_max; renderTripWeatherCheck(trips.find(tr => tr.id === 'trip_wx'));
    return out;
  });
  // In date order: day 1's storm and frost, then day 2's wind, freezing rain and UV.
  assert.deepEqual(stormy, ['Weather: thunderstorms possible on DAY — aim to be off ridges and summits by early afternoon; ' +
    'frost down to −4 °C on DAY — expect icy patches; light traction (microspikes) helps; ' +
    'wind up to 70 km/h on DAY, enough to knock you off balance on exposed ground, and summits are often windier; ' +
    'freezing rain possible on DAY, which glazes paths that only look wet; ' +
    'UV up to 8 (very high) on DAY — sun protection is essential, and UV is stronger up high.', true, 5], 'five warnings, as a short list');
  assert.ok(await page.isHidden('#tripWeatherCheck'), 'calm again');
  // A 33 °C day: walk in the cooler hours.
  assert.equal(await page.evaluate(()=>{
    const d = tripForecastDaily['trip_wx'], keep = d.temperature_2m_max;
    d.temperature_2m_max = [29.9, 32.6]; renderTripWeatherCheck(trips.find(tr => tr.id === 'trip_wx'));
    const out = document.getElementById('tripWeatherCheck').textContent.replace(/on \w{3} \d+ \w{3} \d{4}/g, 'on DAY');
    d.temperature_2m_max = keep; renderTripWeatherCheck(trips.find(tr => tr.id === 'trip_wx'));
    return out;
  }), 'Weather: heat up to 33 °C on DAY — walk in the cooler morning and evening, rest in shade at midday, and eat salty snacks with your water.');
  // Snow on day 1: the path and its markers can disappear.
  assert.equal(await page.evaluate(()=>{
    const d = tripForecastDaily['trip_wx'], keep = d.weather_code;
    d.weather_code = [73, 3]; renderTripWeatherCheck(trips.find(tr => tr.id === 'trip_wx'));
    const out = document.getElementById('tripWeatherCheck').textContent.replace(/on \w{3} \d+ \w{3} \d{4}/g, 'on DAY');
    d.weather_code = keep; renderTripWeatherCheck(trips.find(tr => tr.id === 'trip_wx'));
    return out;
  }), 'Weather: snow possible on DAY — it can hide the path and its markers and slows walking a lot; keep the route on your phone or map.');
  assert.deepEqual(asked, [['46.02', '7.75', soon, isoInDays(4)]], 'only the rounded start point and the dates are sent');
  await page.evaluate(()=> renderTripDetail());
  assert.equal(asked.length, 1, 're-rendering does not ask again');
  await page.evaluate(()=> showTripDetail('trip_far'));
  assert.match(await text(page, '#tripWeather'), /^Weather: the forecast reaches 16 days ahead — check back from /);
  assert.equal(asked.length, 1);
  assert.deepEqual(errors, []);
});

test('trips: Share image makes a 1080×1350 picture of the trip (downloaded where sharing files is not offered)', { skip: !playwright }, async t=>{
  const { page, errors } = await launch(t);
  await importHikes(page);
  await page.click('#tripCompletedGrid .trip-card');
  await page.waitForSelector('#tripDetailView', { state: 'visible' });
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('#tripShareImageBtn')]);
  assert.match(download.suggestedFilename(), /^[a-z0-9-]+\.png$/);
  const png = fs.readFileSync(await download.path());
  assert.equal(png.toString('latin1', 1, 4), 'PNG');
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1080, 1350]);
  assert.deepEqual(errors, []);
});

test('toast slides up as it appears, fades out, and only fades with reduced motion', { skip: !playwright }, async t=>{
  const { page, errors } = await launch(t);
  const state = () => page.evaluate(()=>{
    const el = document.getElementById('globalToast');
    return { hidden: el.hidden, anim: getComputedStyle(el).animationName, leaving: el.classList.contains('is-leaving') };
  });
  await page.evaluate(()=> showGlobalToast('Saved.'));
  assert.deepEqual(await state(), { hidden: false, anim: 'toast-in', leaving: false });
  // A new message while the old one is fading out brings it back fully.
  await page.evaluate(()=>{ document.getElementById('globalToast').classList.add('is-leaving'); showGlobalToast('Saved again.'); });
  assert.deepEqual(await state(), { hidden: false, anim: 'toast-in', leaving: false });
  assert.equal(await text(page, '#globalToast'), 'Saved again.');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.evaluate(()=>{ document.getElementById('globalToast').hidden = true; showGlobalToast('Calm.'); });
  assert.equal((await state()).anim, 'toast-fade-in');
  assert.deepEqual(errors, []);
});

test('walking times fit your own pace once there are 3 timed walks, and can be switched back to the rule', { skip: !playwright }, async t=>{
  const { page, errors } = await launch(t);
  await page.click('.nav-tab[data-page="settings"]');
  assert.match(await text(page, '#paceNote'), /Once you have 3 or more timed walks/);
  assert.ok(await page.isHidden('#paceToggle'), 'no switch until there is a pace to switch to');
  await page.evaluate(()=>{
    // Three walks, each taking 1.5 times the standard estimate.
    [[10, 600], [8, 300], [12, 900]].forEach(([km, up], i) => tracks.push({ id: 'w' + i, name: 'Walk ' + i, date: '2025-06-0' + (i + 1),
      distanceKm: km, elevationGainM: up, durationSec: TrackCore.estimateHikingSec(km, up) * 1.5, points: [[46, 7 + i / 10], [46.01, 7 + i / 10]] }));
    tracks.push({ id: 'plan', name: 'Plan', planned: true, distanceKm: 12, elevationGainM: 600, points: [[46, 7.5], [46.1, 7.5]] });
    renderStats();
  });
  assert.match(await text(page, '#paceNote'), /From 3 timed walks, you go 50 % slower than the rule \(breaks included\)\.$/);
  assert.ok(await page.isVisible('#paceToggle'));
  assert.ok(await page.isChecked('#paceUseMine'));
  // 12 km and 600 m up: the rule says 4 h; at your pace 6 h.
  assert.match(await page.evaluate(()=> trackClimbSummary(tracks.find(t => t.id === 'plan'))), /about 6 h 00 min walking$/);
  await page.uncheck('#paceUseMine');
  assert.match(await page.evaluate(()=> trackClimbSummary(tracks.find(t => t.id === 'plan'))), /about 4 h 00 min walking$/);
  assert.match(await text(page, '#paceNote'), /Estimates use the standard rule\.$/);
  assert.deepEqual(errors, []);
});

test('hikes get difficulty badges from effort km (trips don\'t), and trips filter by the hikes they contain', { skip: !playwright }, async t=>{
  const { page, errors } = await launch(t);
  await page.click('.nav-tab[data-page="trips"]');
  await page.evaluate(async ()=>{
    const hike = (id, name, km, up, date) => tracks.push({ id, name, date, distanceKm: km, elevationGainM: up, points: [[46, 7], [46.01, 7]] });
    hike('d0', 'Lake stroll', 6, 100, '2025-05-04');
    hike('d1', 'Valley day', 14, 500, '2025-06-08');
    hike('d2', 'Hut approach', 5, 300, '2025-07-12');
    hike('d3', 'Big ridge', 18, 1600, '2025-07-13');
    trips.push({ id: 'trip_d0', name: 'Lake weekend', trackIds: ['d0'], gearIds: [], status: 'completed', createdAt: 0 });
    trips.push({ id: 'trip_d1', name: 'Valley', trackIds: ['d1'], gearIds: [], status: 'completed', createdAt: 1 });
    trips.push({ id: 'trip_d2', name: 'Hut tour', trackIds: ['d2', 'd3'], gearIds: [], status: 'completed', createdAt: 2 });
    await saveTrips();
    renderTripCards();
  });
  assert.equal(await page.locator('#tripCompletedGrid .difficulty-badge').count(), 0, 'no badge on trip cards');
  await page.click('#tripCompletedGrid .trip-card >> text=Hut tour');
  const rows = await page.$$eval('#tripTrackList .trip-track-row-name', els => els.map(e => e.textContent));
  assert.deepEqual(rows, ['Hut approachEasy', 'Big ridgeStrenuous'], 'each hike has its own label');
  assert.equal(await page.locator('#tripDetailView .gear-toolbar .difficulty-badge').count(), 0, 'none for the trip as a whole');
  await page.click('#backToTripsBtn');
  await page.click('#tripDifficultyFilter [data-level="easy"]');
  assert.deepEqual(await page.$$eval('#tripCompletedGrid .trip-card-name', els => els.map(e => e.textContent)), ['Hut tour', 'Lake weekend']);
  await page.click('#tripDifficultyFilter [data-level="strenuous"]');
  assert.deepEqual(await page.$$eval('#tripCompletedGrid .trip-card-name', els => els.map(e => e.textContent)), ['Hut tour']);
  await page.click('#tripDifficultyFilter [data-level="hard"]');
  assert.equal(await page.locator('#tripCompletedGrid .trip-card').count(), 0);
  assert.equal(await text(page, '#tripCompletedEmpty'), 'No trips have a hard hike yet.');
  // Search by trip name, notes or hike name; it works together with the chips.
  await page.click('#tripDifficultyFilter [data-level="all"]');
  const names = () => page.$$eval('#tripCompletedGrid .trip-card-name', els => els.map(e => e.textContent));
  await page.fill('#tripSearch', 'RIDGE');
  assert.deepEqual(await names(), ['Hut tour'], 'found by a hike name, any case');
  await page.fill('#tripSearch', 'lake week');
  assert.deepEqual(await names(), ['Lake weekend'], 'every word must match');
  await page.click('#tripDifficultyFilter [data-level="strenuous"]');
  assert.deepEqual(await names(), []);
  assert.equal(await text(page, '#tripCompletedEmpty'), 'No trips match \u201clake week\u201d and have a strenuous hike yet.');
  await page.fill('#tripSearch', '');
  assert.deepEqual(await names(), ['Hut tour']);
  assert.deepEqual(errors, []);
});

test('closing a dialog: it is gone at once, and a copy without ids fades away briefly (none with reduced motion)', { skip: !playwright }, async t=>{
  const { page, errors } = await launch(t);
  await page.click('.nav-tab[data-page="gear"]');
  await page.evaluate(()=> openGearModal(null));
  await page.waitForSelector('#gearModalOverlay', { state: 'visible' });
  const after = await page.evaluate(()=>{
    closeGearModal();
    const g = document.querySelector('.modal-ghost');
    return { realHidden: document.getElementById('gearModalOverlay').style.display === 'none', ghost: !!g,
      ids: g ? g.querySelectorAll('[id]').length + (g.id ? 1 : 0) : -1, inert: g && g.inert, anim: g && getComputedStyle(g).animationName };
  });
  assert.deepEqual(after, { realHidden: true, ghost: true, ids: 0, inert: true, anim: 'modal-overlay-out' });
  await page.waitForFunction(()=> !document.querySelector('.modal-ghost'), null, { timeout: 1000 });
  // Clicks right after closing land on the page, not on the fading copy.
  await page.evaluate(()=>{ openGearModal(null); closeGearModal(); });
  await page.click('#viewAllGearBtn');
  await page.waitForSelector('#categoryView', { state: 'visible' });
  await page.evaluate(()=> openGearModal(null));
  await page.waitForSelector('#gearModalOverlay', { state: 'visible' });
  await page.waitForFunction(()=> !document.querySelector('.modal-ghost'), null, { timeout: 1000 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  assert.equal(await page.evaluate(()=>{ closeGearModal(); return !!document.querySelector('.modal-ghost'); }), false);
  assert.deepEqual(errors, []);
});

test('trip cards lift on hover, show a focus ring for the keyboard, and stay still with reduced motion', { skip: !playwright }, async t=>{
  const { page, errors } = await launch(t);
  await importHikes(page);
  const card = '#tripCompletedGrid .trip-card';
  const style = () => page.$eval(card, el => { const s = getComputedStyle(el); return { transform: s.transform, outline: s.outlineStyle }; });
  await page.hover(card);
  await page.waitForTimeout(250);
  assert.notEqual((await style()).transform, 'none', 'lifts on hover');
  await page.mouse.move(0, 0);
  await page.evaluate(sel => document.querySelector(sel).blur(), card);
  await page.keyboard.press('Tab');
  await page.evaluate(sel => document.querySelector(sel).focus({ focusVisible: true }), card);
  assert.equal((await style()).outline, 'solid', 'keyboard focus ring');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.hover(card);
  await page.waitForTimeout(250);
  assert.equal((await style()).transform, 'none', 'no movement with reduced motion');
  assert.deepEqual(errors, []);
});

test('trips: "Plan again" on a completed trip starts a planned copy with the same gear and planned route', { skip: !playwright }, async t=>{
  const { page, errors } = await launch(t);
  await page.click('.nav-tab[data-page="trips"]');
  await page.evaluate(async ()=>{
    tracks.push({ id: 't_walk', name: 'Walked', distanceKm: 8, points: [[46, 7.5], [46.05, 7.5]] },
      { id: 't_plan', name: 'The plan', planned: true, distanceKm: 9, points: [[46, 7.5], [46.06, 7.5]] });
    trips.push({ id: 'tr_done', name: 'Hut weekend', trackIds: ['t_walk', 't_plan'], gearIds: ['g0', 'g1'], packedIds: ['g0'], photoIds: ['ph1'],
      status: 'completed', date: '2025-07-01', color: '#6A4C93', dailyKm: 12, notes: 'Book the hut', createdAt: 1 });
    await saveTracks(); await saveTrips();
    showTripDetail('tr_done');
  });
  assert.ok(await page.isVisible('#tripPlanAgainBtn'));
  await page.click('#tripPlanAgainBtn');
  await page.waitForSelector('#globalToast:not([hidden]) .toast-action');
  assert.match(await text(page, '#globalToast'), /^Planned “Hut weekend” again, with the same gear\.Set a date$/);
  const copy = await page.evaluate(()=>{ const tr = trips.find(x => x.id === currentTripId); return Object.assign({}, tr, { id: tr.id === 'tr_done', createdAt: 0 }); });
  assert.deepEqual(copy, { id: false, name: 'Hut weekend', notes: 'Book the hut', trackIds: ['t_plan'], gearIds: ['g0', 'g1'], photoIds: [],
    date: null, status: 'planned', createdAt: 0, color: '#6A4C93', dailyKm: 12 });
  assert.equal(await text(page, '#tripDetailStatusBadge'), 'Planned');
  assert.ok(await page.isHidden('#tripPlanAgainBtn'), 'only on completed trips');
  assert.ok(await page.isHidden('#tripStatTimeCard'), 'no walked time on a planned trip');
  await page.click('#globalToast .toast-action');
  await page.waitForSelector('#tripModalOverlay', { state: 'visible' });
  assert.equal(await page.inputValue('#tripDate'), '');
  assert.deepEqual(errors, []);
});

test('trips: "Trip plan" copies a plan to leave with someone — route, days, walking time, start link and blanks to fill in', { skip: !playwright }, async t=>{
  const { page, errors } = await launch(t);
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.click('.nav-tab[data-page="trips"]');
  await page.evaluate(async ()=>{
    tracks.push({ id: 't_plan2', name: 'Hut to hut', planned: true, distanceKm: 32, elevationGainM: 500, elevationLossM: 300, minEleM: 1000, maxEleM: 1500,
      points: [[46.02345, 7.74912], [46.3, 7.5]], profile: [[0, 1000], [10, 1500], [20, 1200], [32, 1200]] });
    trips.push({ id: 'trip_plan2', name: 'Three huts', trackIds: ['t_plan2'], gearIds: [], status: 'planned', date: '2030-07-05', dailyKm: 15, notes: 'Huts booked', createdAt: 1 });
    trips.push({ id: 'trip_done2', name: 'Old one', trackIds: ['t_plan2'], gearIds: [], status: 'completed', createdAt: 2 });
    await saveTrips();
    showTripDetail('trip_done2');
  });
  assert.ok(await page.isHidden('#tripPlanTextBtn'), 'only for planned trips');
  assert.ok(await page.isHidden('#tripDirectionsLink'), 'directions only for planned trips');
  assert.ok(await page.isHidden('#tripTransit'), 'transit line only for planned trips');
  await page.evaluate(()=> showTripDetail('trip_plan2'));
  // Directions to the start, opened in the maps app in a new tab.
  assert.equal(await page.getAttribute('#tripDirectionsLink', 'href'), 'https://www.google.com/maps/dir/?api=1&destination=46.02345,7.74912');
  assert.equal(await page.getAttribute('#tripDirectionsLink', 'target'), '_blank');
  // Bus and train to the start, too.
  assert.equal(await text(page, '#tripTransit'), 'Getting there: bus and train to the start — check the last ride back too.');
  assert.equal(await page.getAttribute('#tripTransit a', 'href'), 'https://www.google.com/maps/dir/?api=1&travelmode=transit&destination=46.02345,7.74912');
  assert.equal(await page.getAttribute('#tripTransit a', 'target'), '_blank');
  await page.click('#tripPlanTextBtn');
  await page.waitForSelector('#globalToast:not([hidden])');
  assert.match(await text(page, '#globalToast'), /^Trip plan copied/);
  const plan = (await page.evaluate(()=> navigator.clipboard.readText())).split('\n');
  assert.equal(plan[0], 'Trip plan: Three huts');
  assert.equal(plan[1], 'When: Fri 5 Jul 2030');
  assert.match(plan[2], /^Route: Hut to hut — 32\.0 km, 500 m up, about .+ of walking plus breaks$/);
  assert.equal(plan[3], 'Start: https://www.openstreetmap.org/?mlat=46.02345&mlon=7.74912#map=14/46.02345/7.74912');
  assert.match(plan[4], /^Day 1: km 0\.0–15\.0, 500 m up, about /);
  assert.match(plan[5], /^Day 2: km 15\.0–32\.0, 0 m up, about /);
  assert.equal(plan[6], 'Notes: Huts booked');
  assert.deepEqual(plan.slice(7), ['', 'Who is going (names, phone numbers):', 'Back by (day and time):', 'If you haven\'t heard from us by then, wait until … and then call …']);
  // With the route's countries known, the emergency number there (only numbers with a clear source).
  assert.ok(await page.isHidden('#tripEmergency'), 'unknown countries: no number');
  const sos = await page.evaluate(()=>{
    const t = tracks.find(x => x.id === 't_plan2'), tr = trips.find(x => x.id === 'trip_plan2');
    t.countries = ['Switzerland', 'Italy']; renderTripDetail();
    const out = [document.getElementById('tripEmergency').textContent, tripPlanText(tr).split('\n').find(l => l.startsWith('Emergency')),
      [...document.querySelectorAll('#tripEmergency a.tel-link')].map(a => a.getAttribute('href')).join(' ')];
    t.countries = ['United States of America', 'Canada', 'Narnia']; out.push(emergencyText(tripEmergencyNumbers(tr)));
    delete t.countries; renderTripDetail();
    return out;
  });
  assert.deepEqual(sos, ['Emergency: 112 (Switzerland and Italy) — save it before you lose signal.',
    'Emergency number there: 112 (Switzerland and Italy)', 'tel:112', '911 (USA and Canada)']);
  assert.deepEqual(errors, []);
});

test('gear cards: status badges read like trip badges; retired cards look quieter and wishlist cards are dashed', { skip: !playwright }, async t=>{
  const { page, errors } = await launch(t);
  await page.click('.nav-tab[data-page="gear"]');
  await page.evaluate(()=>{ gearItems.find(g => g.id === 'g2').status = 'retired'; refreshGear(); });
  await page.click('#viewAllGearBtn');
  const card = name => page.$eval(`#categoryView .gear-card:has(.gear-card-name:text-is("${name}"))`, el => {
    const s = getComputedStyle(el), b = getComputedStyle(el.querySelector('.gear-badge'));
    return { cls: el.className, border: s.borderTopStyle, badge: b.textTransform };
  });
  assert.deepEqual(await card('Exos 58'), { cls: 'gear-card is-active', border: 'solid', badge: 'capitalize' });
  assert.deepEqual(await card('Revelation 20'), { cls: 'gear-card is-retired', border: 'solid', badge: 'capitalize' });
  assert.deepEqual(await card('Distance Carbon Z'), { cls: 'gear-card is-wishlist', border: 'dashed', badge: 'capitalize' });
  assert.deepEqual(errors, []);
});

test('trips: a completed trip from this week in an earlier year shows as a memory and opens the trip', { skip: !playwright }, async t=>{
  const { page, errors } = await launch(t);
  await page.click('.nav-tab[data-page="trips"]');
  assert.ok(await page.isHidden('#tripMemoryCard'), 'nothing to recall yet');
  await page.evaluate(async ()=>{
    const ago = (y, d) => { const x = new Date(); x.setFullYear(x.getFullYear() - y); x.setDate(x.getDate() + d);
      return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
    tracks.push({ id: 'm1', name: 'Memory hike', date: ago(2, 0), distanceKm: 11.4, points: [[46, 7], [46.01, 7]] });
    tracks.push({ id: 'm2', name: 'Older hike', date: ago(3, 1), distanceKm: 6, points: [[46, 7.1], [46.01, 7.1]] });
    tracks.push({ id: 'm3', name: 'Other season', date: ago(1, 60), distanceKm: 6, points: [[46, 7.2], [46.01, 7.2]] });
    trips.push({ id: 'trip_m1', name: 'Ridge two years ago', trackIds: ['m1'], gearIds: [], status: 'completed', createdAt: 1 });
    trips.push({ id: 'trip_m2', name: 'Lake three years ago', trackIds: ['m2'], gearIds: [], status: 'completed', createdAt: 2 });
    trips.push({ id: 'trip_m3', name: 'Autumn walk', trackIds: ['m3'], gearIds: [], status: 'completed', createdAt: 3 });
    await saveTrips();
    renderTripCards();
  });
  assert.equal(await text(page, '#tripMemoryLabel'), '2 years ago today', 'the newest year wins');
  assert.equal(await text(page, '#tripMemoryName'), 'Ridge two years ago');
  assert.match(await text(page, '#tripMemoryMeta'), / · 11\.4 km$/);
  await page.click('#tripMemoryCard');
  await page.waitForSelector('#tripDetailView', { state: 'visible' });
  assert.equal(await text(page, '#tripDetailTitle'), 'Ridge two years ago');
  assert.deepEqual(errors, []);
});

test('trips: a planned trip warns about packed gear at or past the lifespan you set', { skip: !playwright }, async t=>{
  const { page, errors } = await launch(t);
  await page.click('.nav-tab[data-page="trips"]');
  await page.evaluate(async ()=>{
    gearItems.push({ id: 'shoes', name: 'Trail shoes', category: 'Footwear', weightGrams: 700, status: 'active', lifespanKm: 100 });
    gearItems.push({ id: 'poles', name: 'Poles', category: 'Other', weightGrams: 400, status: 'active', lifespanKm: 50 });
    gearItems.push({ id: 'tent', name: 'Tent', category: 'Shelter', weightGrams: 1200, status: 'active' });
    tracks.push({ id: 'w1', name: 'Long walk', date: '2025-06-01', distanceKm: 90, points: [[46, 7], [46.01, 7]] });
    trips.push({ id: 'trip_w1', name: 'Done', trackIds: ['w1'], gearIds: ['shoes', 'poles'], status: 'completed', createdAt: 1 });
    trips.push({ id: 'trip_w2', name: 'Next weekend', trackIds: [], gearIds: ['shoes', 'poles', 'tent'], status: 'planned', createdAt: 2 });
    await saveTrips();
    showTripDetail('trip_w2');
  });
  // Shoes: 90 of 100 km (replace soon); poles: 90 of 50 km (worn out); the tent has no lifespan.
  assert.equal(await text(page, '#tripWearWarning'), '⚠ Trail shoes and Poles are at or near the end of the lifespan you set.');
  const rows = await page.$$eval('#tripGearSummaryList .trip-track-row-name', els => els.map(e => e.textContent));
  assert.deepEqual(rows.sort(), ['PolesWorn out', 'Tent', 'Trail shoesReplace soon']);
  // Past trips don't nag.
  await page.evaluate(()=> showTripDetail('trip_w1'));
  assert.ok(await page.isHidden('#tripWearWarning'));
  assert.equal(await page.locator('#tripGearSummaryList .wear-badge').count(), 0);
  // The Gear Room lists what has reached its lifespan, like a shoe-mileage reminder (the shoes are only near theirs).
  await page.click('.nav-tab[data-page="gear"]');
  assert.equal(await text(page, '#gearWearNotice'), '1 item has reached the lifespan you set: Poles (90 of 50 km). Time to check or replace it.');
  // The name opens the item, to retire it or set a new lifespan.
  await page.click('#gearWearNotice .gear-wear-link');
  await page.waitForSelector('#gearModalOverlay', { state: 'visible' });
  assert.equal(await page.inputValue('#gearName'), 'Poles');
  await page.keyboard.press('Escape');
  await page.waitForSelector('#gearModalOverlay', { state: 'hidden' });
  await page.evaluate(()=>{ gearItems.find(g => g.id === 'poles').status = 'retired'; refreshGear(); });
  assert.ok(await page.isHidden('#gearWearNotice'), 'retired gear is no longer a reminder');
  assert.deepEqual(errors, []);
});

test('keyboard focus: select menus get the same ring as buttons; form fields keep their own', { skip: !playwright }, async t=>{
  const { page, errors } = await launch(t);
  await page.click('.nav-tab[data-page="gear"]');
  const ring = sel => page.$eval(sel, el => { const s = getComputedStyle(el); return s.outlineStyle + ' ' + s.outlineWidth; });
  await page.focus('#gearBreakdownMetric'); await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(()=> document.activeElement.id), 'gearBreakdownMetric');
  const select = await ring('#gearBreakdownMetric');
  await page.focus('#gearViewToggle [data-gearview="shelves"]'); await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Tab');
  assert.equal(select, await ring('#gearViewToggle [data-gearview="shelves"]'), 'same ring as a button');
  assert.equal(select, 'solid 2px');
  await page.evaluate(()=> openGearModal(null));
  await page.focus('#gearCategory');
  assert.equal(await ring('#gearCategory'), 'solid 1px', 'form fields keep their own focus style');
  assert.deepEqual(errors, []);
});

test('gear cards: cost per trip so far, from the price and completed trips', { skip: !playwright }, async t=>{
  const { page, errors } = await launch(t);
  await page.evaluate(async ()=>{
    gearItems.push({ id: 'pricey', name: 'Rain shell', category: 'Clothing', weightGrams: 300, status: 'active', price: 300, currency: 'EUR' });
    gearItems.push({ id: 'unused', name: 'New stove', category: 'Cooking', weightGrams: 90, status: 'active', price: 60, currency: 'USD' });
    trips.push({ id: 'c1', name: 'One', trackIds: [], gearIds: ['pricey', 'unused'], status: 'planned', createdAt: 1 });
    ['c2', 'c3', 'c4'].forEach((id, i) => trips.push({ id, name: 'Walk ' + i, trackIds: [], gearIds: ['pricey'], status: 'completed', createdAt: 2 + i }));
    await saveGear(); await saveTrips(); refreshGear();
  });
  await page.click('.nav-tab[data-page="gear"]');
  await page.click('#viewAllGearBtn');
  const cost = name => page.$$eval(`#categoryView .gear-card:has(.gear-card-name:text-is("${name}")) .gear-card-cost`, els => els.map(e => e.textContent));
  assert.deepEqual(await cost('Rain shell'), ['€100 per trip so far'], '300 over 3 completed trips; planned ones don\'t count');
  assert.deepEqual(await cost('New stove'), [], 'not used on a completed trip yet');
  assert.deepEqual(errors, []);
});

test('gear stats: total value shows a dash until prices are entered, then the sum', { skip: !playwright }, async t=>{
  const { page, errors } = await launch(t);
  await page.click('.nav-tab[data-page="gear"]');
  assert.equal(await text(page, '#gearStatValue'), '—', 'the test gear has no prices');
  assert.match(await page.getAttribute('#gearStatValue', 'title'), /^Add prices to your gear/);
  await page.evaluate(()=>{ gearItems[0].price = 450; gearItems[0].currency = 'EUR'; gearItems[1].price = 230; gearItems[1].currency = 'EUR'; refreshGear(); });
  assert.equal(await text(page, '#gearStatValue'), '€680');
  assert.equal(await page.getAttribute('#gearStatValue', 'title'), '2 of 4 owned items have a price');
  assert.deepEqual(errors, []);
});

test('gear: "Most used" sorts by completed trips, unused gear last', { skip: !playwright }, async t=>{
  const { page, errors } = await launch(t);
  await page.evaluate(async ()=>{
    trips.push({ id: 'tu1', name: 'A', trackIds: [], gearIds: ['g2', 'g1'], status: 'completed', date: '2025-06-01', createdAt: 1 },
      { id: 'tu2', name: 'B', trackIds: [], gearIds: ['g2'], status: 'completed', date: '2025-07-01', createdAt: 2 },
      { id: 'tu3', name: 'C', trackIds: [], gearIds: ['g3', 'g3b'], status: 'planned', date: '2030-07-01', createdAt: 3 });
    await saveTrips();
  });
  await page.click('.nav-tab[data-page="gear"]');
  await page.click('#viewAllGearBtn');
  await page.selectOption('#gearSort', 'used');
  const names = await page.$$eval('#gearGrid .gear-card-name', els => els.map(e => e.textContent));
  const usage = await page.$$eval('#gearGrid .gear-card:has-text("Revelation 20") .gear-card-meta', els => els.map(e => e.textContent).find(t => /^Used/.test(t)));
  assert.equal(usage, 'Used on 2 trips · last 1 Jul 2025', 'dates read like the rest of the app');
  // Two trips, then one, then the rest by name (a planned trip doesn't count).
  assert.deepEqual(names, ['Revelation 20', 'Exos 58', 'Copper Spur HV UL2', 'Distance Carbon Z', 'NeoAir XLite NXT']);
  assert.deepEqual(errors, []);
});

test('gear: the wishlist line totals its cost and weight, and opens the wishlist', { skip: !playwright }, async t=>{
  const { page, errors } = await launch(t);
  await page.click('.nav-tab[data-page="gear"]');
  // The seeded wishlist: one 298 g item with no price.
  assert.equal(await text(page, '#gearWishlistLine'), 'Wishlist: 1 item · 298 g');
  await page.evaluate(()=>{ gearItems.push({ id: 'w2', name: 'Lighter tent', category: 'Shelter', weightGrams: 900, quantity: 1, status: 'wishlist', price: 450, currency: 'EUR' }); refreshGear(); });
  assert.match(await text(page, '#gearWishlistLine'), /^Wishlist: 2 items · .*450.* · 1\.2 kg$/);
  await page.click('#gearWishlistLine');
  assert.equal(await page.inputValue('#gearStatusFilter'), 'wishlist');
  assert.deepEqual((await page.$$eval('#gearGrid .gear-card-name', els => els.map(e => e.textContent))).sort(), ['Distance Carbon Z', 'Lighter tent']);
  assert.deepEqual(errors, []);
});

test('gear: Download CSV saves the whole list, grouped by category, safe for spreadsheets', { skip: !playwright }, async t=>{
  const { page, errors } = await launch(t);
  await page.click('.nav-tab[data-page="gear"]');
  await page.evaluate(()=>{ gearItems[0].name = '=Tent, "two door"'; gearItems[0].tags = ['3-season', 'freestanding']; });
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('#gearCsvBtn')]);
  assert.match(download.suggestedFilename(), /^hike-in-one-gear-\d{4}-\d{2}-\d{2}\.csv$/);
  const csv = fs.readFileSync(await download.path(), 'utf8').replace(/^﻿/, '');
  const lines = csv.trim().split('\r\n');
  assert.equal(lines[0], 'Name,Category,Brand,Model,Weight (g),Quantity,Status,Price,Currency,Purchase date,Condition,Tags,Carried as');
  assert.equal(lines.length, 1 + GEAR.length, 'wishlist included too');
  assert.match(lines[1], /^Exos 58,Backpack,Osprey,/, 'categories in Gear Room order');
  assert.ok(lines.includes(`"'=Tent, ""two door""",Shelter,Big Agnes,,1219,1,active,,,,,"3-season, freestanding",base`), csv);
  assert.deepEqual(errors, []);
});

test('gear: Import CSV adds new items from a spreadsheet, skips ones already here, and can be undone', { skip: !playwright }, async t=>{
  const { page, errors } = await launch(t);
  await page.click('.nav-tab[data-page="gear"]');
  const csv = [
    'Item Name,Category,desc,qty,weight,unit,url,price,worn,consumable',
    'Exos 58,Backpack,already in the Gear Room,1,1212,g,,,,',
    'Rain shell,Clothing,,1,7.5,oz,https://example.com/shell,"129.00",Worn,',
    'Dinner,Meals,,3,0.2,kg,,,,1',
    'Quilt,Sleep,,1,600,g,,,,',
    'Spork,Kitchen,,1,12,g,,,,',
    'Mystery thing,Misc,,1,5,g,,,,',
    ',Other,no name,,,,,,,',
  ].join('\n');
  await page.setInputFiles('#gearCsvInput', { name: 'my-list.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) });
  await page.waitForSelector('#globalToast:not([hidden])');
  assert.match(await text(page, '#globalToast'), /^Added 5 items from my-list\.csv \(2 skipped/);
  const added = await page.evaluate(()=> gearItems.filter(g => ['Rain shell', 'Dinner'].includes(g.name))
    .map(({ name, category, weightGrams, quantity, packRole, price, productUrl, tags }) => ({ name, category, weightGrams, quantity, packRole, price, productUrl, tags })));
  assert.deepEqual(added, [
    { name: 'Rain shell', category: 'Clothing', weightGrams: 213, quantity: 1, packRole: 'worn', price: 129, productUrl: 'https://example.com/shell', tags: [] },
    { name: 'Dinner', category: 'Food', weightGrams: 200, quantity: 3, packRole: 'consumable', price: null, productUrl: '', tags: ['Meals'] },
  ]);
  // Free-text categories from other pack-list sites map to ours (their name kept as a tag); unknown ones stay Other.
  assert.deepEqual(await page.evaluate(()=> ['Quilt', 'Spork', 'Mystery thing'].map(n => { const g = gearItems.find(x => x.name === n); return g.category + '/' + g.tags.join(','); })),
    ['Sleep system/Sleep', 'Cooking/Kitchen', 'Other/Misc']);
  assert.equal(await page.evaluate(()=> gearItems.length), 10);
  // Where they went: those categories are marked "+N new" for a moment.
  assert.deepEqual((await page.$$eval('#gearPackList .pack-cat.just-added', els => els.map(e =>
    e.querySelector('.pack-cat-name').textContent.replace(/\s*·.*$/, '') + ' ' + e.querySelector('.pack-cat-new').textContent))).sort(),
    ['Clothing +1 new', 'Cooking +1 new', 'Food +1 new', 'Other +1 new', 'Sleep system +1 new']);
  await page.click('#globalToast .toast-action');
  await page.waitForFunction(()=> gearItems.length === 5);

  // This app's own download reads back in: on an empty Gear Room it restores everything.
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('#gearCsvBtn')]);
  const own = fs.readFileSync(await download.path());
  await page.evaluate(async ()=>{ gearItems = []; await saveGear(); refreshGear(); });
  await page.setInputFiles('#gearCsvInput', { name: 'back.csv', mimeType: 'text/csv', buffer: own });
  await page.waitForFunction(()=> gearItems.length === 5);
  assert.deepEqual(await page.evaluate(()=> gearItems.map(g => g.name + '/' + g.status + '/' + g.weightGrams).sort()), [
    'Copper Spur HV UL2/active/1219', 'Distance Carbon Z/wishlist/298', 'Exos 58/active/1212',
    'NeoAir XLite NXT/active/370', 'Revelation 20/active/640']);
  assert.deepEqual(errors, []);
});

test('gear: categories as weight bars that open to their items; Shelves still there', { skip: !playwright }, async t=>{
  const { page, errors } = await launch(t);
  await page.click('.nav-tab[data-page="gear"]');
  const cats = await page.$$eval('.pack-cat-name', els => els.map(e => e.firstChild.nextSibling.textContent.trim()));
  assert.deepEqual(cats, ['Shelter', 'Backpack', 'Sleep system'], 'heaviest first, wishlist left out');
  assert.equal(await text(page, '.pack-cat:nth-child(3) .pack-cat-weight'), '1.0 kg');
  // The bars grow in, one after another; opening a category doesn't replay it.
  const bars = () => page.$$eval('#gearPackList .pack-bar span', els => els.map(e => getComputedStyle(e).animationName + ' ' + getComputedStyle(e).animationDelay));
  assert.deepEqual(await bars(), ['pack-bar-grow 0s', 'pack-bar-grow 0.04s', 'pack-bar-grow 0.08s']);

  await page.click('.pack-cat:nth-child(3) .pack-cat-head');
  assert.deepEqual((await bars()).map(b => b.split(' ')[0]), ['none', 'none', 'none']);
  // The opened category's items slide in; opening another doesn't replay the first.
  const itemAnims = () => page.$$eval('#gearPackList .pack-items', els => els.map(e => e.classList.contains('pack-items-in')));
  assert.deepEqual(await itemAnims(), [true]);
  assert.equal(await page.$eval('#gearPackList .pack-item', el => getComputedStyle(el).animationName), 'pack-items-in');
  await page.click('.pack-cat:nth-child(1) .pack-cat-head');
  assert.deepEqual(await itemAnims(), [true, false], 'only the newly opened one (Shelter, first) animates');
  await page.click('.pack-cat:nth-child(1) .pack-cat-head');
  assert.equal(await page.getAttribute('.pack-cat:nth-child(3) .pack-cat-head', 'aria-expanded'), 'true');
  assert.deepEqual(await page.$$eval('.pack-item-name', els => els.map(e => e.textContent)), ['Revelation 20', 'NeoAir XLite NXT']);
  await page.click('.pack-item >> nth=0');
  await page.waitForSelector('#gearModalOverlay', { state: 'visible' });
  assert.equal(await page.inputValue('#gearName'), 'Revelation 20');
  await page.click('#gearModalClose');

  await page.click('#gearViewToggle [data-gearview="shelves"]');
  assert.ok(await page.isVisible('#gearScene'));
  assert.ok(!(await page.isVisible('#gearPackList')));
  // The gear toggle shares the map toggles' look but not their behaviour.
  await page.click('.nav-tab[data-page="map"]');
  assert.deepEqual(await page.$$eval('.sidebar .view-toggle:not(#basemapToggle) button.active', b => b.map(x => x.textContent)), ['Tracks']);
  await page.reload();
  await page.waitForSelector('.nav-tab');
  await page.click('.nav-tab[data-page="gear"]');
  assert.ok(await page.isVisible('#gearScene'), 'the chosen view is remembered');
  assert.deepEqual(errors, []);
});

test('settings: Google location history import and removing map data', { skip: !playwright }, async t=>{
  const { page, errors } = await launch(t, { width: 390, height: 844 });
  await page.click('.nav-tab[data-page="settings"]');
  assert.ok(await page.isVisible('#pageSettings'));
  assert.ok(await page.isDisabled('#clearBtn'), 'nothing to remove yet');

  const records = { locations: Array.from({ length: 20 }, (_, i) =>
    ({ latitudeE7: 463000000 + i * 10000, longitudeE7: 76000000 + i * 10000, timestampMs: String(1690000000000 + i * 60000) })) };
  await page.setInputFiles('#googleInput', { name: 'Records.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(records)) });
  await page.waitForFunction(()=> /Added 20 location points/.test(document.getElementById('uploadStatus').textContent));
  assert.match(await text(page, '#settingsDataSummary'), /0 tracks and 20 location-history points/);

  await page.click('.nav-tab[data-page="map"]');
  assert.deepEqual(await page.$$eval('.sidebar .view-toggle:not(#basemapToggle) button.active', b => b.map(x => x.textContent)), ['Both'],
    'the heatmap is switched on so the new points show');

  await page.click('.nav-tab[data-page="settings"]');
  await page.click('#clearBtn');
  assert.equal(await text(page, '#clearBtn'), 'Click again to confirm');
  await page.click('#clearBtn');
  await page.waitForFunction(()=> / and 0 location-history points/.test(document.getElementById('settingsDataSummary').textContent));
  assert.ok(await page.isDisabled('#clearBtn'));

  await page.click('.nav-tab[data-page="trips"]');
  await page.click('.nav-tab[data-page="settings"]');
  await page.goBack();
  await page.waitForSelector('#pageTrips.active');
  assert.deepEqual(errors, []);
});

test('trips arriving from the cloud show up on a Trips page that is already open', { skip: !playwright }, async t=>{
  const track = { id: 't_cloud', name: 'Eiger trail', date: '2025-07-10', distanceKm: 11.1, elevationGainM: 605,
    points: [[46.60, 7.60], [46.61, 7.61], [46.62, 7.62]], profile: [[0, 1000], [5, 1300], [11.1, 1605]] };
  const fake = createFakeSupabase({ userId: ME, userDataDelayMs: 1500, seed: { userData: {
    gear: [], loadouts: [], google_points: [], tracks: [track],
    trips: [{ id: 'trip_cloud', name: 'Eiger trail', trackIds: ['t_cloud'], gearIds: [], status: 'completed', createdAt: 1 }],
  } } });
  const { page, errors } = await launch(t, { width: 390, height: 844 }, fake);
  // Open Trips straight away, before the (slow) cloud pull has landed.
  await page.click('.nav-tab[data-page="trips"]');
  assert.ok(await page.isVisible('#tripsEmpty'), 'nothing local yet');
  await page.waitForFunction(()=> document.getElementById('statTrips').textContent === '1', null, { timeout: 8000 });
  await page.waitForSelector('#tripCompletedGrid .trip-card', { timeout: 2000 });
  assert.equal(await text(page, '#tripCompletedGrid .trip-card-name'), 'Eiger trail');
  assert.ok(!(await page.isVisible('#tripsEmpty')));
  assert.ok(await page.isVisible('#pageTrips'), 'still on the Trips page');
  assert.deepEqual(errors, []);
});

// ---- Cloud sync must never lose data ----
function bigTracks(n, pointsEach){
  return Array.from({ length: n }, (_, k) => ({
    id: 'local_t' + k, name: 'Local hike ' + k, date: '2025-06-' + String(1 + k % 28).padStart(2, '0'), distanceKm: 10,
    points: Array.from({ length: pointsEach }, (_, i) => [46 + k * 0.01 + i * 1e-5, 7 + i * 1e-5]),
  }));
}
async function launchWithLocalData(t, fake, local){
  // Seeds this "device" through the app's legacy localStorage keys, which
  // it migrates into IndexedDB on first read.
  const browser = await playwright.chromium.launch(Object.assign({ args: ['--no-sandbox'] },
    process.env.PLAYWRIGHT_CHROMIUM ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM } : {}));
  t.after(()=> browser.close());
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  if(process.env.HIKE_LIBS_DIR){
    await ctx.route(/cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net/, route=>{
      const key = Object.keys(LIBS).find(k => route.request().url().includes(k));
      if(!key) return route.abort();
      route.fulfill({ status: 200, contentType: LIBS[key][1], body: fs.readFileSync(path.join(process.env.HIKE_LIBS_DIR, LIBS[key][0])) });
    });
  }
  await ctx.route(/fonts\.|tile\.openstreetmap|arcgisonline|opentopomap|cartocdn|geo\.admin\.ch|maps\.eox\.at|waymarkedtrails|maptoolkit|mapterhorn|supabase\.co/, r => r.abort());
  await ctx.route(new RegExp(SUPABASE_HOST.replace(/\./g, '\\.')), r => fake.handle(r));
  await ctx.addInitScript(({ local, session, key })=>{
    if(localStorage.getItem('e2e-seeded')) return;
    localStorage.setItem('e2e-seeded', '1');
    localStorage.setItem(key, JSON.stringify(session));
    Object.entries(local).forEach(([k, v]) => localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)));
  }, { local, session: fakeSession(ME), key: SESSION_KEY });
  const page = await ctx.newPage();
  await page.goto(baseUrl + '/index.html');
  await page.waitForSelector('.nav-tab');
  return page;
}
const uploads = fake => fake.log.filter(l => l.method === 'POST' && l.path === '/rest/v1/user_data').map(l => Array.isArray(l.body) ? l.body[0] : l.body);

test('sync: a device with newer local changes uploads its data, never an empty set', { skip: !playwright }, async t=>{
  const fake = createFakeSupabase({ userId: ME, seed: { userData: {
    gear: [{ id: 'cg', name: 'Cloud tent', category: 'Shelter', status: 'active', weightGrams: 1000, quantity: 1 }],
    trips: [], loadouts: [], google_points: [], tracks: [],
  } } });
  const page = await launchWithLocalData(t, fake, {
    'waypoints-tracks-v1': bigTracks(40, 4000),
    'waypoints-trips-v1': [{ id: 'lt', name: 'Local trip', trackIds: ['local_t0'], gearIds: [], status: 'completed' }],
    'waypoints-gear-v1': [{ id: 'lg', name: 'Local stove', category: 'Cooking', status: 'active', weightGrams: 80, quantity: 1 }],
    'waypoints-last-modified-v1': String(Date.UTC(2030, 0, 1)),   // local edits newer than the cloud copy
  });
  await page.waitForFunction(()=> /Synced/.test(document.getElementById('navAccount').textContent), null, { timeout: 15000 });
  await page.waitForTimeout(2500);  // any follow-up push
  const ups = uploads(fake);
  assert.ok(ups.length >= 1, 'local changes were uploaded');
  ups.forEach(u => {
    assert.equal(u.trips.length, 1, 'every upload carries the local trip');
    assert.equal(u.tracks.length, 40, 'every upload carries the local tracks');
  });
  assert.equal(fake.db.user_data[0].gear[0].name, 'Local stove');
});

test('sync: an empty cloud copy never wipes a device that still has data, and gets refilled from it', { skip: !playwright }, async t=>{
  const fake = createFakeSupabase({ userId: ME, seed: { userData: {
    gear: [], trips: [], loadouts: [], google_points: [], tracks: [],   // newer, but empty
  } } });
  const page = await launchWithLocalData(t, fake, {
    'waypoints-tracks-v1': bigTracks(2, 50),
    'waypoints-trips-v1': [{ id: 'lt', name: 'Local trip', trackIds: ['local_t0'], gearIds: [], status: 'completed' }],
    'waypoints-gear-v1': [{ id: 'lg', name: 'Local stove', category: 'Cooking', status: 'active', weightGrams: 80, quantity: 1 }],
    'waypoints-last-modified-v1': '1',   // local copy older than the cloud's
  });
  await page.waitForFunction(()=> /Synced/.test(document.getElementById('navAccount').textContent), null, { timeout: 15000 });
  await page.waitForTimeout(500);
  assert.equal(await text(page, '#statTrips'), '1', 'local trip kept');
  assert.equal(fake.db.user_data[0].trips.length, 1, 'cloud refilled from this device');
  assert.equal(fake.db.user_data[0].gear.length, 1);
});

test('sync: a newer cloud copy with no trips keeps this device\'s trips and uploads them', { skip: !playwright }, async t=>{
  const fake = createFakeSupabase({ userId: ME, seed: { userData: {
    gear: [], trips: [], loadouts: [], google_points: [], tracks: bigTracks(1, 20),
  } } });
  const page = await launchWithLocalData(t, fake, {
    'waypoints-tracks-v1': bigTracks(1, 20),
    'waypoints-trips-v1': [{ id: 'lt', name: 'Local trip', trackIds: ['local_t0'], gearIds: [], status: 'completed' }],
    'waypoints-last-modified-v1': '1',
  });
  await page.waitForFunction(()=> /Synced/.test(document.getElementById('navAccount').textContent), null, { timeout: 15000 });
  await page.waitForTimeout(500);
  await page.click('.nav-tab[data-page="trips"]');
  assert.equal(await text(page, '#tripCompletedGrid .trip-card-name'), 'Local trip');
  assert.equal(fake.db.user_data[0].trips.length, 1, 'trips uploaded again');
  assert.equal(fake.db.user_data[0].tracks.length, 1);
});

test('trip colors: pick a swatch or any color, used on the map and the trip card; Auto goes back', { skip: !playwright }, async t=>{
  const { page, errors } = await launch(t);
  await importHikes(page);
  const editEiger = async ()=>{
    await page.click('.nav-tab[data-page="trips"]');
    await page.click('.trip-card:has-text("Eiger")');
    await page.click('#tripEditBtn');
    await page.waitForSelector('#tripModalOverlay', { state: 'visible' });
  };
  const save = async ()=>{
    await page.click('#tripForm button[type="submit"]');
    await page.waitForSelector('#tripModalOverlay', { state: 'hidden' });
  };
  const cardStroke = ()=> page.$eval('.trip-card-timeline:has-text("Eiger") .trip-card-profile path:last-child', p => p.getAttribute('stroke'));
  const mapLines = color => page.evaluate(c => [...trackDrawn.values()].filter(d => d.line.options.color.toLowerCase() === c).length, color);

  await editEiger();
  assert.equal(await page.getAttribute('#tripColorPicker .is-auto', 'aria-checked'), 'true', 'new and untouched trips are automatic');
  await page.click('#tripColorPicker [aria-label="Color 4"]');
  await save();
  await page.click('#backToTripsBtn');
  assert.equal(await cardStroke(), '#1F6FA8');
  await page.click('.nav-tab[data-page="map"]');
  await page.waitForTimeout(200);
  assert.ok(await mapLines('#1f6fa8') >= 1, 'the trip\'s track is drawn in its color');

  await editEiger();
  await page.locator('#tripColorPicker input[type="color"]').fill('#ff8800');
  await save();
  await page.click('#backToTripsBtn');
  assert.equal(await cardStroke(), '#ff8800');

  await editEiger();
  await page.click('#tripColorPicker .is-auto');
  await save();
  await page.click('#backToTripsBtn');
  assert.notEqual(await cardStroke(), '#ff8800');
  assert.deepEqual(errors, []);
});

test('phone map: drag the panel down for a bigger map, tap to cycle sizes, remembered after reload', { skip: !playwright }, async t=>{
  const { page, errors } = await launch(t, { width: 390, height: 844 });
  const mapH = ()=> page.$eval('#map', el => Math.round(el.getBoundingClientRect().height));
  const sheetH = ()=> page.$eval('#mapSheet', el => Math.round(el.getBoundingClientRect().height));
  const before = await mapH();
  const box = await page.locator('#mapSheetHandle').boundingBox();
  // Drag the handle almost to the bottom: the sheet settles on its smallest size.
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2, box.y + 500, { steps: 8 });
  await page.mouse.up();
  await page.waitForTimeout(500);   // the click a drag produces is ignored for a moment
  assert.equal(await sheetH(), 28, 'only the handle is left');
  assert.ok(await mapH() > before + 250, 'the map took the space');
  // Leaflet was told about its new size.
  assert.ok(await page.evaluate(()=> Math.abs(document.querySelector('#map .leaflet-pane').closest('#map').clientHeight - document.getElementById('map').clientHeight) < 2));

  await page.click('#mapSheetHandle');
  assert.equal(await sheetH(), 150, 'a tap opens it to the overview stats');
  await page.click('#mapSheetHandle');
  assert.ok(await sheetH() > 300, 'next tap: half');

  await page.click('#mapSheetHandle');
  const tall = await sheetH();
  await page.reload();
  await page.waitForSelector('.nav-tab');
  assert.equal(await sheetH(), tall, 'size remembered');
  assert.deepEqual(errors, []);
});

test('phone map: tapping the panel handle only resizes it, it never presses what slides under the finger', { skip: !playwright }, async t=>{
  const { page, errors } = await launch(t, { width: 390, height: 844, touch: true });
  const view = ()=> page.textContent('.sidebar .view-toggle:not(#basemapToggle) button.active');
  for(let i = 0; i < 4; i++){
    await page.tap('#mapSheetHandle');
    await page.waitForTimeout(150);
    assert.equal(await view(), 'Tracks', 'tap ' + (i + 1) + ' left the map view alone');
  }
  assert.deepEqual(errors, []);
});

test('Escape closes the dialog on top, one at a time', { skip: !playwright }, async t=>{
  const { page, errors } = await launch(t);
  await page.click('.nav-tab[data-page="trips"]');
  await page.click('#addTripBtn');
  await page.waitForSelector('#tripModalOverlay', { state: 'visible' });
  await page.keyboard.press('Escape');
  await page.waitForSelector('#tripModalOverlay', { state: 'hidden' });
  await page.click('.nav-tab[data-page="gear"]');
  await page.click('#addGearBtnGarage');
  await page.waitForSelector('#catalogBrowseModalOverlay', { state: 'visible' });
  await page.keyboard.press('Escape');
  await page.waitForSelector('#catalogBrowseModalOverlay', { state: 'hidden' });
  await page.click('#addLoadoutBtn');
  await page.waitForSelector('#loadoutModalOverlay', { state: 'visible' });
  await page.keyboard.press('Escape');
  await page.waitForSelector('#loadoutModalOverlay', { state: 'hidden' });
  await page.click('#viewAllGearBtn');
  await page.click('#gearGrid .gear-card [data-action="edit"]');
  await page.waitForSelector('#gearModalOverlay', { state: 'visible' });
  await page.keyboard.press('Escape');
  await page.waitForSelector('#gearModalOverlay', { state: 'hidden' });
  assert.ok(await page.isVisible('#pageGear'), 'still on the Gear Room');
  assert.deepEqual(errors, []);
});

test('gear form: optional fields fold under "More details", which shows what is filled in', { skip: !playwright }, async t=>{
  const { page, errors } = await launch(t, { width: 390, height: 844 });
  await page.click('.nav-tab[data-page="gear"]');
  await page.click('#addGearBtnGarage');
  await page.click('#cbManualBtn');
  await page.waitForSelector('#gearModalOverlay', { state: 'visible' });
  assert.ok(!(await page.$eval('#gearMoreDetails', d => d.open)), 'closed for a new item');
  assert.ok(!(await page.isVisible('#gearPrice')));
  assert.ok(await page.isVisible('#gearWeight'), 'the essentials stay visible');
  await page.fill('#gearName', 'Spork');
  await page.click('#gearMoreDetails summary');
  await page.fill('#gearPrice', '12');
  await page.selectOption('#gearCondition', 'New');
  assert.equal(await page.textContent('#gearMoreDetailsHint'), '€12 · New');
  await page.click('#gearForm button[type="submit"]');
  await page.waitForSelector('#gearModalOverlay', { state: 'hidden' });

  // Editing an item that has details: open, with the summary.
  await page.click('#viewAllGearBtn');
  await page.click('#gearGrid .gear-card:has-text("Spork") [data-action="edit"]');
  await page.waitForSelector('#gearModalOverlay', { state: 'visible' });
  assert.ok(await page.$eval('#gearMoreDetails', d => d.open), 'open when the item has details');
  assert.equal(await page.inputValue('#gearPrice'), '12');
  assert.equal(await page.textContent('#gearMoreDetailsHint'), '€12 · New');
  assert.deepEqual(errors, []);
});

test('packing a trip: gear grouped by category, searchable, "Select all" per category', { skip: !playwright }, async t=>{
  const { page, errors } = await launch(t);
  await importHikes(page);
  await page.click('.trip-card:has-text("Eiger")');
  await page.click('#tripGearEditBtn');
  await page.waitForSelector('#tripGearModalOverlay', { state: 'visible' });
  const heads = await page.$$eval('#tripGearList .gear-check-cat', els => els.map(e => e.textContent));
  assert.deepEqual(heads, ['Backpack', 'Shelter', 'Sleep system'], 'Gear Room order; wishlist items left out');
  // Select all in Sleep system.
  await page.click('#tripGearList .gear-check-head:has-text("Sleep system") .gear-check-all');
  assert.equal(await page.textContent('#tripGearList .gear-check-head:has-text("Sleep system") .gear-check-count'), '2 of 2');
  assert.equal(await page.textContent('#tripGearList .gear-check-head:has-text("Sleep system") .gear-check-all'), 'Clear');
  assert.match(await page.textContent('#tripGearWeightSummary'), /2 items · 1\.0 kg/);
  // Search narrows the list; headings without matches hide.
  await page.fill('#tripGearList .gear-check-search', 'exos');
  assert.equal(await page.locator('#tripGearList .trip-gear-row:visible').count(), 1);
  assert.equal(await page.locator('#tripGearList .gear-check-head:visible').count(), 1);
  await page.check('#tripGearList .trip-gear-row:visible input');
  await page.fill('#tripGearList .gear-check-search', '');
  assert.equal(await page.locator('#tripGearList .trip-gear-row:visible').count(), 4);
  await page.click('#tripGearSaveBtn');
  await page.waitForSelector('#tripGearModalOverlay', { state: 'hidden' });
  assert.equal(await page.textContent('#tripStatGearCount'), '3');
  assert.deepEqual(errors, []);
});

test('backup: download everything, restore it on an empty device; a wrong file is refused', { skip: !playwright }, async t=>{
  const first = await launch(t);
  await importHikes(first.page);
  await first.page.click('.nav-tab[data-page="settings"]');
  const [download] = await Promise.all([first.page.waitForEvent('download'), first.page.click('#backupDownloadBtn')]);
  assert.match(download.suggestedFilename(), /^hike-in-one-backup-\d{4}-\d{2}-\d{2}\.json$/);
  const file = await download.path();
  const saved = JSON.parse(fs.readFileSync(file, 'utf8'));
  assert.equal(saved.kind, 'hike-in-one-backup');
  assert.equal(saved.trips.length, 2);
  assert.equal(saved.gear.length, 5);
  assert.match(await first.page.textContent('#backupStatus'), /Backup saved: 2 trips, 2 tracks, 5 gear items, 0 loadouts/);
  assert.deepEqual(first.errors, []);

  // A fresh device: no trips. A wrong file first, then the backup.
  const second = await launch(t);
  const page = second.page;
  await page.click('.nav-tab[data-page="settings"]');
  await page.setInputFiles('#backupRestoreInput', { name: 'notes.json', mimeType: 'application/json', buffer: Buffer.from('{"hello":1}') });
  // The file is read asynchronously: wait for the message rather than reading at once.
  await page.waitForFunction(()=> document.getElementById('backupStatus').textContent !== '');
  assert.match(await page.textContent('#backupStatus'), /isn't a Hike-in-one backup/);
  assert.ok(!(await page.isVisible('#backupConfirm')));
  await page.setInputFiles('#backupRestoreInput', file);
  await page.waitForSelector('#backupConfirm', { state: 'visible' });
  assert.match(await page.textContent('#backupConfirmText'), /has 2 trips, 2 tracks, 5 gear items, 0 loadouts\. Restoring replaces everything on this device\./);
  await page.click('#backupConfirmBtn');
  await page.waitForFunction(()=> /Restored/.test(document.getElementById('backupStatus').textContent));
  await page.click('.nav-tab[data-page="trips"]');
  assert.equal(await page.locator('#tripCompletedGrid .trip-card').count(), 2);
  await page.click('.nav-tab[data-page="map"]');
  assert.equal(await text(page, '#statTrips'), '2');
  assert.deepEqual(second.errors, []);
});

test('getting started: three steps on a new device, ticked off as they are done, can be hidden', { skip: !playwright }, async t=>{
  const { page, errors } = await launch(t);
  // This launch seeds gear, so "Add gear" is already done; imports are not.
  assert.ok(await page.isVisible('#gettingStarted'));
  assert.ok(await page.$eval('#gsGear', li => li.classList.contains('is-done')));
  assert.ok(!(await page.$eval('#gsImport', li => li.classList.contains('is-done'))));
  // The heading counts the steps that apply here (sign-in only when sync is set up).
  const steps = await page.evaluate(()=> CLOUD_SYNC_ENABLED ? 3 : 2);
  assert.equal(await text(page, '#gsProgress'), '· 1 of ' + steps + ' done');
  assert.equal(await page.$eval('#gsGear .gs-text', el => getComputedStyle(el).textDecorationLine), 'none', 'done steps are not struck through');
  await importHikes(page);
  await page.click('.nav-tab[data-page="map"]');
  assert.ok(await page.$eval('#gsImport', li => li.classList.contains('is-done')), 'import ticked off');
  if(steps === 3) assert.equal(await text(page, '#gsProgress'), '· 2 of 3 done');
  if(await page.isVisible('#gettingStarted')){
    await page.click('#gsDismiss');
    assert.ok(!(await page.isVisible('#gettingStarted')));
    await page.reload();
    await page.waitForSelector('.nav-tab');
    assert.ok(!(await page.isVisible('#gettingStarted')), 'stays hidden');
  }
  assert.deepEqual(errors, []);
});

test('track editor: trim with undo, split, join, rename, download GPX and delete', { skip: !playwright }, async t=>{
  const { page, errors } = await launch(t);
  await importHikes(page);
  await page.click('.trip-card-timeline:has-text("Eiger trail")');
  await page.waitForSelector('#tripDetailView', { state: 'visible' });
  const rows = () => page.$$eval('#tripTrackList .trip-track-row', els => els.map(e => e.textContent));
  const setRange = (sel, v) => page.$eval(sel, (el, v)=>{ el.value = String(v); el.dispatchEvent(new Event('input', { bubbles: true })); }, v);
  const before = (await rows())[0];
  assert.match(before, /4\.3 km/);

  // Trim: cut the first 20 of 40 points.
  await page.click('.track-edit-btn');
  await page.waitForSelector('#trackEditModalOverlay', { state: 'visible' });
  assert.equal(await page.inputValue('#teName'), 'Eiger trail');
  await setRange('#teTrimStart', 20);
  assert.match(await text(page, '#teSummary'), /After trimming: 2\.1 km · ↑ 2\d\d m/);
  assert.match(await text(page, '#teTrimStartVal'), /2\.2 km · \d\d:\d\d/);
  await page.click('#teSaveBtn');
  await page.waitForSelector('#trackEditModalOverlay', { state: 'hidden' });
  assert.match((await rows())[0], /2\.1 km/);
  assert.match(await text(page, '#tripStatClimb'), /^2\d\d$/);
  // Undo puts it back.
  await page.click('#globalToast .toast-action');
  await page.waitForFunction(()=> /4\.3 km/.test(document.querySelector('#tripTrackList .trip-track-row').textContent));

  // Split in the middle: the second part joins the same trip.
  await page.click('.track-edit-btn');
  await page.click('.te-tab[data-tab="split"]');
  await setRange('#teSplitAt', 25);
  await page.click('#teSplitBtn');
  await page.waitForFunction(()=> document.querySelectorAll('#tripTrackList .trip-track-row').length === 2);
  const parts = await rows();
  assert.match(parts[0], /Eiger trail.*2\.8 km/);
  assert.match(parts[1], /Eiger trail \(part 2\).*1\.6 km/);

  // Join them back together (the other part is offered first, being closest in time).
  await page.click('.track-edit-btn >> nth=1');
  await page.click('.te-tab[data-tab="join"]');
  assert.match(await page.$eval('#teJoinSelect option:checked', o => o.textContent), /^Eiger trail ·/);
  // The track to join shows on the map, dashed, before joining.
  assert.equal(await page.evaluate(()=>{ let n = 0; teLayers.eachLayer(l => { if(l.options.dashArray === '7 6') n++; }); return n; }), 1);
  await page.click('#teJoinBtn');
  await page.waitForFunction(()=> document.querySelectorAll('#tripTrackList .trip-track-row').length === 1);
  assert.match((await rows())[0], /Eiger trail \(part 2\).*4\.3 km/);
  assert.match(await text(page, '#tripStatClimb'), /^600$/);

  // Rename, change the activity, and download it as GPX.
  await page.click('.track-edit-btn');
  await page.fill('#teName', 'Eiger & back');
  await page.fill('#teSport', 'Trail run');
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('#teDownloadBtn')]);
  assert.equal(download.suggestedFilename(), 'Eiger & back.gpx');
  const file = fs.readFileSync(await download.path(), 'utf8');
  assert.match(file, /<name>Eiger &amp; back<\/name>/);
  assert.match(file, /<type>Trail run<\/type>/);
  assert.equal((file.match(/<trkpt /g) || []).length, 41, 'both parts, sharing the split point');
  assert.match(file, /<ele>1600<\/ele><time>2025-07-10T08:39:00.000Z<\/time>/);
  await page.click('#teSaveBtn');
  await page.waitForFunction(()=> /Eiger & back.*Trail run/.test(document.querySelector('#tripTrackList .trip-track-row').textContent));

  // The map popup opens the same editor.
  await page.click('.nav-tab[data-page="map"]');
  // Showing the map refreshes its layers 50 ms later, which would close a
  // popup opened before then; let that happen first.
  await page.waitForTimeout(150);
  await page.evaluate(()=> trackDrawn.values().next().value.line.openPopup());
  await page.click('.popup-track-edit');
  await page.waitForSelector('#trackEditModalOverlay', { state: 'visible' });

  // Delete, then Undo brings it back.
  const count = () => page.evaluate(()=> tracks.length);
  assert.equal(await count(), 2);
  await page.click('#teDeleteBtn');
  await page.waitForFunction(()=> tracks.length === 1);
  await page.click('#globalToast .toast-action');
  await page.waitForFunction(()=> tracks.length === 2);
  assert.deepEqual(errors, []);
});

test('route planner: draw a route on trails and straight lines, save it to a planned trip, download GPX', { skip: !playwright }, async t=>{
  const { page, errors } = await launch(t);
  // Fake BRouter: a three-point line between the two points, climbing
  // 100 m; "no route" while failRouting is set. Fake Open-Meteo: 1500 m.
  let failRouting = false, routerCalls = 0, elevationCalls = 0;
  await page.context().route(/brouter\.de/, r=>{
    routerCalls++;
    if(failRouting) return r.fulfill({ status: 400, body: 'target island detected' });
    const [[lon1, lat1], [lon2, lat2]] = new URL(r.request().url()).searchParams.get('lonlats').split('|').map(s => s.split(',').map(Number));
    const coords = [[lon1, lat1, 1400], [(lon1 + lon2) / 2 + 0.001, (lat1 + lat2) / 2, 1450], [lon2, lat2, 1500]];
    r.fulfill({ status: 200, contentType: 'application/geo+json', headers: { 'access-control-allow-origin': '*' },
      body: JSON.stringify({ type: 'FeatureCollection', features: [{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: coords } }] }) });
  });
  await page.context().route(/api\.open-meteo\.com/, r=>{
    elevationCalls++;
    const n = new URL(r.request().url()).searchParams.get('latitude').split(',').length;
    r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' },
      body: JSON.stringify({ elevation: Array(n).fill(1500) }) });
  });

  await page.click('.nav-tab[data-page="trips"]');
  await page.click('#addTripBtn');
  await page.fill('#tripName', 'Haute Route');
  await page.fill('#tripDate', isoInDays(20));
  await page.click('#tripForm button[type="submit"]');
  await page.click('#nextTripCard');
  await page.waitForSelector('#tripDetailView', { state: 'visible' });
  await page.click('#tripPlanRouteBtn');
  await page.waitForSelector('#routePlannerOverlay', { state: 'visible' });
  assert.equal(await page.inputValue('#rpName'), 'Haute Route');
  assert.ok(await page.isDisabled('#rpSaveBtn'), 'nothing to save yet');
  assert.equal(await page.locator('#rpMap .bm-picker-btn').count(), 1, 'the planner can switch maps');
  // Its mode buttons don't touch the main map's Tracks / Heatmap / Both.
  await page.click('#rpModeToggle [data-mode="line"]');
  await page.click('#rpModeToggle [data-mode="trail"]');
  assert.equal(await page.evaluate(()=> currentView), 'tracks');
  await page.evaluate(()=> rpMap.setView([46.0, 7.5], 13, { animate: false }));

  const tap = (x, y) => page.click('#rpMap', { position: { x, y } });
  await tap(150, 300);
  await tap(350, 200);   // follows trails
  await page.waitForFunction(()=> /km ·/.test(document.getElementById('rpStats').textContent));
  assert.equal(routerCalls, 1);
  await page.click('#rpModeToggle [data-mode="line"]');
  await tap(550, 250);   // a straight line, elevation from Open-Meteo
  await page.waitForFunction(()=> /km · ↑ 100 m · ↓ 0 m · about \d+ (h|min)/.test(document.getElementById('rpStats').textContent));
  assert.equal(await text(page, '#rpStats .difficulty-badge'), await page.evaluate(()=> DIFFICULTY_LABELS[trackDifficulty(rpRoute).level]), 'difficulty while planning');
  assert.equal(elevationCalls, 1);
  assert.equal(await page.locator('#rpProfile .ele-profile').count(), 1);
  // Pointing at the profile shows that spot on the map; moving away hides it.
  const plot = await page.$('#rpProfile .ele-plot');
  const pb = await plot.boundingBox();
  await page.mouse.move(pb.x + pb.width / 2, pb.y + pb.height / 2);
  assert.equal(await page.locator('#rpMap .rp-probe').count(), 1);
  await page.mouse.move(pb.x + pb.width / 2, pb.y - 80);
  assert.equal(await page.locator('#rpMap .rp-probe').count(), 0);
  // Distance markers along the route.
  const km = await page.evaluate(()=> ({ shown: [...document.querySelectorAll('#rpMap .km-marker')].map(e => e.textContent),
    want: TrackCore.kmMarkers(rpRoute.points).map(m => String(m.km)), total: rpRoute.distanceKm }));
  assert.ok(km.total > 1.5 ? km.want.length > 0 : true, 'a route over 1.5 km gets markers: ' + km.total);
  assert.deepEqual(km.shown, km.want);

  // No trail between two points: a straight line instead, and a note.
  failRouting = true;
  await page.click('#rpModeToggle [data-mode="trail"]');
  await tap(600, 400);
  await page.waitForFunction(()=> /No trail found for one part/.test(document.getElementById('rpError').textContent));
  assert.ok(await page.$('.rp-map-wrap #rpUndoBtn'), 'Undo sits on the map');
  await page.click('#rpUndoBtn');
  await page.waitForFunction(()=> document.getElementById('rpError').textContent === '');
  assert.equal(await page.locator('#rpMap .rp-wp').count(), 3);
  // Ctrl+Z undoes too.
  failRouting = false;
  await page.click('#rpModeToggle [data-mode="line"]');
  await tap(600, 400);
  await page.waitForFunction(()=> document.querySelectorAll('#rpMap .rp-wp').length === 4);
  await page.keyboard.press('Control+z');
  await page.waitForFunction(()=> document.querySelectorAll('#rpMap .rp-wp').length === 3);
  // Back to start closes the loop with one more leg, then can't be pressed again.
  assert.ok(await page.isEnabled('#rpLoopBtn'));
  await page.click('#rpLoopBtn');
  const loop = await page.evaluate(()=> rp.waypoints.map(w => w.ll.join(',')));
  assert.equal(loop.length, 4);
  assert.equal(loop[3], loop[0], 'ends where it started');
  assert.ok(await page.isDisabled('#rpLoopBtn'), 'already a round trip');
  await page.click('#rpUndoBtn');
  await page.waitForFunction(()=> rp.waypoints.length === 3);
  // Out and back retraces the points, each leg drawn the way it went out.
  const out = await page.evaluate(()=> rp.waypoints.map(w => [w.ll.join(','), w.mode]));
  await page.click('#rpBackBtn');
  const both = await page.evaluate(()=> rp.waypoints.map(w => [w.ll.join(','), w.mode]));
  assert.deepEqual(both.map(w => w[0]), out.map(w => w[0]).concat([out[1][0], out[0][0]]));
  assert.deepEqual(both.slice(3).map(w => w[1]), [out[2][1], out[1][1]]);
  assert.ok(await page.isDisabled('#rpBackBtn') && await page.isDisabled('#rpLoopBtn'), 'back at the start');
  await page.click('#rpUndoBtn');
  await page.waitForFunction(()=> rp.waypoints.length === 3);
  // Reverse walks it the other way: same points backwards, each leg drawn as before.
  await page.click('#rpReverseBtn');
  const rev = await page.evaluate(()=> rp.waypoints.map(w => [w.ll.join(','), w.mode]));
  assert.deepEqual(rev.map(w => w[0]), out.map(w => w[0]).reverse());
  assert.deepEqual(rev.slice(1).map(w => w[1]), [out[2][1], out[1][1]]);
  await page.click('#rpUndoBtn');
  assert.deepEqual(await page.evaluate(()=> rp.waypoints.map(w => w.ll.join(','))), out.map(w => w[0]), 'Undo puts it back');

  // Download it, then save it to the trip.
  await page.fill('#rpName', 'Haute Route day 1');
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('#rpDownloadBtn')]);
  assert.equal(download.suggestedFilename(), 'Haute Route day 1.gpx');
  const file = fs.readFileSync(await download.path(), 'utf8');
  assert.match(file, /<name>Haute Route day 1<\/name>/);
  assert.match(file, /<trkpt lat="[\d.]+" lon="[\d.]+"><ele>1400<\/ele><\/trkpt>/);
  await page.click('#rpSaveBtn');
  await page.waitForSelector('#routePlannerOverlay', { state: 'hidden' });
  await page.waitForSelector('#tripTrackList .trip-track-row');
  assert.match(await text(page, '#tripTrackList .trip-track-row'), /Haute Route day 1Planned route/);
  assert.match(await text(page, '#tripTrackList .track-climb'), /↑ 100 m · ↓ 0 m · about .* walking/);
  assert.equal(await text(page, '#tripDetailStatusBadge'), 'Planned', 'a planned route does not complete the trip');
  assert.notEqual(await text(page, '#tripStatDistance'), '0.0', 'the trip shows the planned distance');
  await page.click('.nav-tab[data-page="map"]');
  assert.equal(await text(page, '#statDistance'), '0', 'not counted as walked');

  // Reopen it from the trip: same points, can be changed or deleted.
  await page.click('.nav-tab[data-page="trips"]');
  assert.match(await text(page, '#nextTripMeta'), /km/, 'the countdown card shows the planned distance');
  await page.click('#nextTripCard');
  await page.click('.track-edit-btn');
  await page.waitForSelector('#routePlannerOverlay', { state: 'visible' });
  assert.equal(await text(page, '#rpTitle'), 'Edit planned route');
  assert.equal(await page.locator('#rpMap .rp-wp').count(), 3);
  await page.waitForFunction(()=> !document.getElementById('rpSaveBtn').disabled);
  await page.click('#rpDeleteBtn');
  await page.waitForFunction(()=> tracks.length === 0);
  assert.match(await text(page, '#tripTrackList'), /No tracks yet/);
  assert.deepEqual(errors, []);
});

test('share with partners: the owner shares a trip route, reads and ticks off suggestions, and stops sharing', { skip: !playwright }, async t=>{
  const fake = createFakeSupabase({ userId: ME, seed: { userData: { gear: [], trips: [], loadouts: [], google_points: [], tracks: [] } } });
  const page = await launchWithLocalData(t, fake, {
    'waypoints-tracks-v1': bigTracks(1, 800),
    'waypoints-trips-v1': [{ id: 'lt', name: 'Local trip', trackIds: ['local_t0'], gearIds: [], status: 'planned' }],
    'waypoints-last-modified-v1': String(Date.UTC(2030, 0, 1)),
  });
  await page.waitForFunction(()=> /Synced/.test(document.getElementById('navAccount').textContent), null, { timeout: 15000 });
  await page.click('.nav-tab[data-page="trips"]');
  await page.evaluate(()=> showTripDetail('lt'));
  await page.waitForSelector('#tripShareRouteBtn:not([hidden])');
  await page.click('#tripShareRouteBtn');
  await page.waitForSelector('#tripSharePanel:not([hidden])');
  const row = fake.db.shared_routes[0];
  assert.equal(row.trip_id, 'lt');
  assert.equal(row.route.length, 1);
  assert.ok(row.route[0].points.length <= 400, 'only a light copy of the shape is shared');
  assert.deepEqual(Object.keys(row.route[0]).sort(), ['distanceKm', 'name', 'planned', 'points', 'profile']);
  assert.ok((await page.inputValue('#tripShareLink')).endsWith('#shared=' + row.token));
  assert.ok(await page.isHidden('#tripShareRouteBtn'), 'shared: the panel replaces the button');

  // A partner's suggestion shows up next time the trip opens; the owner ticks it off.
  fake.db.route_suggestions.push({ id: 'sg1', route_id: row.id, author: 'Sam', body: 'Lower path after the hut?', lat: 46.01, lon: 7.01, done: false, created_at: '2026-10-14T00:00:00Z' });
  await page.evaluate(()=>{ showTripsList(); showTripDetail('lt'); });
  await page.waitForSelector('#tripShareSuggestions .share-suggestion');
  assert.match(await text(page, '#tripShareSuggestions'), /Sam: Lower path after the hut\? · at a spot on the map/);
  await page.check('#tripShareSuggestions input');
  await page.waitForFunction(()=> document.querySelector('#tripShareSuggestions .is-done'));
  await page.waitForTimeout(200);
  assert.equal(fake.db.route_suggestions[0].done, true);

  page.once('dialog', d => d.accept());
  await page.click('#tripShareStopBtn');
  await page.waitForSelector('#tripSharePanel', { state: 'hidden' });
  assert.equal(fake.db.shared_routes.length, 0);
  assert.equal(fake.db.route_suggestions.length, 0);
});

test('share with partners: a partner opens the link without an account and sends a suggestion pinned to a spot', { skip: !playwright }, async t=>{
  const token = 'abcdef0123456789abcdef0123456789';
  const fake = createFakeSupabase({ seed: {
    sharedRoutes: [{ id: 'r1', token, owner_id: ME, trip_id: 'x', name: 'Haute Route', route: [{ name: 'Day 1', planned: true, distanceKm: 12.3, points: [[46.0, 7.5], [46.02, 7.52], [46.05, 7.55]] }] }],
    suggestions: [{ route_id: 'r1', author: 'Kim', body: 'Start an hour earlier', done: true }],
  } });
  const { page, errors } = await launch(t, { width: 390, height: 844 });
  await page.context().route(new RegExp(SUPABASE_HOST.replace(/\./g, '\\.')), r => fake.handle(r));
  await page.goto(baseUrl + '/index.html?from=link#shared=' + token);
  await page.waitForSelector('#sharedRouteOverlay', { state: 'visible' });
  await page.waitForFunction(()=> document.getElementById('srTitle').textContent === 'Haute Route');
  assert.equal(await text(page, '#srStats'), '1 track · 12.3 km');
  assert.match(await text(page, '#srSuggestions'), /Kim: Start an hour earlier \(done\)/);
  await page.waitForSelector('#srMap path.leaflet-interactive', { timeout: 3000 });   // route drawn
  assert.equal(await page.locator('#srMap .km-marker').count(),
    await page.evaluate(()=> TrackCore.kmMarkers([[46.0, 7.5], [46.02, 7.52], [46.05, 7.55]]).length), 'km markers on the shared route');

  await page.click('#srSendBtn');
  assert.match(await text(page, '#srError'), /Add your name and a suggestion/);
  await page.fill('#srAuthor', 'Sam');
  await page.fill('#srBody', 'Take the ridge after the hut');
  await page.click('#srMap', { position: { x: 200, y: 120 } });
  assert.match(await text(page, '#srPoint'), /Spot picked/);
  await page.click('#srSendBtn');
  await page.waitForFunction(()=> document.querySelectorAll('#srSuggestions .share-suggestion').length === 2);
  const sent = fake.db.route_suggestions.find(x => x.author === 'Sam');
  assert.equal(sent.body, 'Take the ridge after the hut');
  assert.ok(sent.lat != null && sent.lon != null, 'the picked spot is sent');
  assert.equal(await page.inputValue('#srBody'), '', 'form cleared');
  assert.equal(await page.evaluate(()=> localStorage.getItem('hike-shared-author')), 'Sam', 'name remembered for next time');

  // A link to a route that was unshared says so.
  await page.goto(baseUrl + '/index.html?again=1#shared=' + 'f'.repeat(32));
  await page.waitForFunction(()=> /no longer exists/.test(document.getElementById('srError').textContent));
  assert.ok(await page.isHidden('#srForm'));
  assert.deepEqual(errors, []);
});

test('map lines: white outline, bolder when zoomed in, one trip in focus fades the others, start and finish dots', { skip: !playwright }, async t=>{
  const { page, errors } = await launch(t);
  await importHikes(page);
  const styles = () => page.evaluate(()=> [...trackDrawn.values()].map(d => ({ name: d.t.name, w: d.line.options.weight, o: d.line.options.opacity, casingW: d.casing.options.weight, casingO: d.casing.options.opacity })));
  await page.click('.nav-tab[data-page="map"]');
  await page.waitForTimeout(500);   // the map first fits all tracks
  await page.evaluate(()=> map.setView([46.6, 7.6], 5, { animate: false }));
  let s = await styles();
  assert.equal(s.length, 2);
  assert.ok(s.every(x => x.w === 2 && x.o === 0.6 && x.casingO === 0), 'zoomed out: thin, see-through, no outline');
  assert.equal(await page.evaluate(()=> trackEndGroup.getLayers().length), 0);

  // View one trip on the map: it is in focus, the other fades.
  await page.click('.nav-tab[data-page="trips"]');
  await page.click('.trip-card-timeline:has-text("Eiger trail")');
  await page.click('#tripViewOnMapBtn');
  await page.waitForSelector('#trackFocusChip:not([hidden])');
  assert.match(await text(page, '#trackFocusChip'), /Showing Eiger trail/);
  s = await styles();
  const eiger = s.find(x => x.name === 'Eiger trail'), other = s.find(x => x.name !== 'Eiger trail');
  assert.ok(eiger.w >= 3.5 && eiger.casingO > 0.5 && eiger.casingW > eiger.w, 'zoomed in: bolder, with a white outline');
  assert.ok(other.o < 0.3 && other.casingO === 0, 'the other trip fades');
  assert.ok(await page.evaluate(()=> map.getZoom()) >= 12);
  assert.equal(await page.evaluate(()=> trackEndGroup.getLayers().length), 2, 'start and finish of the trip in view');

  await page.click('#trackFocusChip button');
  assert.ok(await page.isHidden('#trackFocusChip'));
  s = await styles();
  assert.ok(s.every(x => x.o > 0.8), 'Show all brings them back');
  assert.deepEqual(errors, []);
});

test('basemaps: Relief loads MapLibre on demand, Satellite is Esri, hiking routes overlay remembered', { skip: !playwright }, async t=>{
  const { page, errors } = await launch(t);
  // Relief's style comes from Maptoolkit; here a tiny stand-in style.
  await page.context().route(/styles\.maptoolkit\.org/, r => r.fulfill({ status: 200, contentType: 'application/json',
    headers: { 'access-control-allow-origin': '*' },
    body: JSON.stringify({ version: 8, sources: {}, layers: [{ id: 'bg', type: 'background', paint: { 'background-color': '#e8eadf' } }] }) }));
  const tileUrls = () => page.evaluate(()=>{
    const out = [];
    map.eachLayer(l => { if(l._url) out.push(l._url); });
    return out.join(' ');
  });
  const pick = async key => {
    await page.click('#map .bm-picker-btn');
    await page.click('#map .bm-opt[data-basemap="' + key + '"]');
    assert.ok(await page.isHidden('#map .bm-picker-panel'), 'the panel closes after picking');
  };
  await page.click('.nav-tab[data-page="map"]');
  assert.equal(await page.locator('.sidebar .bm-opt, #basemapToggle').count(), 0, 'no basemap buttons in the sidebar any more');
  assert.ok(await page.isHidden('#map .bm-picker-panel'), 'one button, panel closed');
  await page.click('#map .bm-picker-btn');
  assert.deepEqual(await page.$$eval('#map .bm-opt', bs => bs.map(b => b.textContent)), ['Light', 'Terrain', 'Relief', 'Satellite', 'Dark']);
  assert.equal(await page.getAttribute('#map .bm-opt[data-basemap="light"]', 'aria-pressed'), 'true');
  await page.keyboard.press('Escape');
  assert.ok(await page.isHidden('#map .bm-picker-panel'), 'Escape closes it');

  await pick('satellite');
  assert.match(await tileUrls(), /arcgisonline/);
  await pick('dark');
  assert.ok(await page.$eval('#map', el => el.classList.contains('dark-tiles')));

  assert.equal(await page.evaluate(()=> typeof window.maplibregl), 'undefined', 'MapLibre is not loaded up front');
  await pick('relief');
  await page.waitForFunction(()=> currentBasemapLayer.getLayers().some(l => L.MaplibreGL && l instanceof L.MaplibreGL));
  assert.equal(await page.evaluate(()=> typeof window.maplibregl), 'object');
  assert.ok(!(await page.$eval('#map', el => el.classList.contains('dark-tiles'))));

  await page.click('#map .bm-picker-btn');
  await page.check('#map .bm-picker-overlay input');
  assert.ok(await page.isVisible('#map .bm-picker-panel'), 'the overlay switch leaves the panel open');
  assert.match(await tileUrls(), /waymarkedtrails\.org\/hiking/);
  await page.mouse.click(700, 500);   // tap the map elsewhere
  assert.ok(await page.isHidden('#map .bm-picker-panel'));

  await page.reload();
  await page.waitForSelector('.nav-tab');
  await page.waitForFunction(()=> currentBasemapKey === 'relief');
  assert.match(await tileUrls(), /waymarkedtrails/);
  await page.click('#map .bm-picker-btn');
  assert.equal(await page.getAttribute('#map .bm-opt[data-basemap="relief"]', 'aria-pressed'), 'true', 'choice remembered');
  assert.ok(await page.isChecked('#map .bm-picker-overlay input'), 'overlay remembered');
  await page.uncheck('#map .bm-picker-overlay input');
  assert.doesNotMatch(await tileUrls(), /waymarkedtrails/);
  assert.deepEqual(errors, []);
});

test('updates: a new version is picked up without reinstalling — "Check for updates" reloads into it, otherwise a Reload message', { skip: !playwright }, async t=>{
  // A server whose service-worker.js can be swapped for a "new version".
  let swOverride = null;
  const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'application/javascript', '.json': 'application/json', '.png': 'image/png' };
  const srv = http.createServer((req, res)=>{
    const rel = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html';
    if(rel === 'service-worker.js' && swOverride){
      res.writeHead(200, { 'content-type': 'application/javascript', 'cache-control': 'max-age=600' });
      return res.end(swOverride);
    }
    const file = path.join(ROOT, rel);
    if(!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()){ res.writeHead(404); return res.end(); }
    // Like GitHub Pages: browsers may reuse files for 10 minutes.
    res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream', 'cache-control': 'max-age=600' });
    fs.createReadStream(file).pipe(res);
  });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  t.after(()=> srv.close());
  const url = 'http://127.0.0.1:' + srv.address().port + '/index.html';
  const original = fs.readFileSync(path.join(ROOT, 'service-worker.js'), 'utf8');
  const bump = v => original.replace(/waypoints-v\d+/, 'waypoints-v' + v);

  const browser = await playwright.chromium.launch(Object.assign({ args: ['--no-sandbox'] },
    process.env.PLAYWRIGHT_CHROMIUM ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM } : {}));
  t.after(()=> browser.close());
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });   // service workers allowed
  if(process.env.HIKE_LIBS_DIR){
    await ctx.route(/cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net/, route=>{
      const key = Object.keys(LIBS).find(k => route.request().url().includes(k));
      if(!key) return route.abort();
      route.fulfill({ status: 200, contentType: LIBS[key][1], body: fs.readFileSync(path.join(process.env.HIKE_LIBS_DIR, LIBS[key][0])) });
    });
  }
  await ctx.route(/fonts\.|tile\.openstreetmap|arcgisonline|opentopomap|supabase\.co/, r => r.abort());
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(url);
  await page.waitForFunction(()=> !!navigator.serviceWorker.controller, null, { timeout: 20000 });
  const version = () => page.evaluate(()=> appVersionLabel());
  const startVersion = await version();
  assert.match(startVersion, /^version \d+$/);

  // Settings → Check for updates, with nothing new.
  await page.click('.nav-tab[data-page="settings"]');
  await page.click('#settingsUpdateBtn');
  await page.waitForFunction(()=> /latest version/.test(document.getElementById('settingsUpdateStatus').textContent));

  // A new version is deployed; the button reloads straight into it.
  swOverride = bump(900);
  await Promise.all([page.waitForEvent('load', { timeout: 20000 }), page.click('#settingsUpdateBtn')]);
  await page.waitForFunction(()=> appVersionLabel().then(v => v === 'version 900'), null, { timeout: 20000 });

  // Another one, found by the background check (as when the app comes
  // back to the screen): a message offers to reload.
  swOverride = bump(901);
  await page.evaluate(()=> checkForAppUpdate());
  await page.waitForFunction(()=> /has been updated/.test(document.getElementById('globalToast').textContent), null, { timeout: 20000 });
  await Promise.all([page.waitForEvent('load'), page.click('#globalToast .toast-action')]);
  assert.equal(await version(), 'version 901');
  assert.deepEqual(errors, []);
});

test('track editor: trimming a hike imported before point times existed keeps an estimated time', { skip: !playwright }, async t=>{
  const { page, errors } = await launch(t);
  await page.click('.nav-tab[data-page="map"]');
  // An old-style track: points and a profile, a recorded 2 h, no point times.
  await page.evaluate(async ()=>{
    const points = [], profile = [];
    for(let i=0;i<41;i++){ points.push([46.6 + i*0.0025, 7.6]); profile.push([+(i*0.278).toFixed(3), 1000 + i*15]); }
    tracks.push({ id: 't_old', name: 'Old hike', date: '2021-06-12', startTime: Date.parse('2021-06-12T08:00:00Z'), sport: 'Hike',
      points, profile, distanceKm: 11.1, elevationGainM: 600, elevationLossM: 0, minEleM: 1000, maxEleM: 1600, durationSec: 7200 });
    await saveTracks();
    refreshEverything();
    openTrackEditor('t_old');
  });
  await page.waitForSelector('#trackEditModalOverlay', { state: 'visible' });
  await page.$eval('#teTrimEnd', el=>{ el.value = '20'; el.dispatchEvent(new Event('input', { bubbles: true })); });
  assert.match(await text(page, '#teSummary'), /After trimming: 5\.6 km · ↑ 300 m · ↓ 0 m · about 1 h 00 min \(time estimated from distance and climb\)/);
  await page.click('#teSaveBtn');
  await page.waitForSelector('#trackEditModalOverlay', { state: 'hidden' });
  const saved = await page.evaluate(()=> { const t = tracks.find(x => x.id === 't_old'); return { d: t.durationSec, est: t.durationEstimated, line: trackClimbSummary(t) }; });
  assert.equal(saved.d, 3600);
  assert.equal(saved.est, true);
  assert.equal(saved.line, '↑ 300 m · ↓ 0 m · about 1 h 00 min');
  assert.deepEqual(errors, []);
});

test('planned trip: Download GPX for the whole route (one course) and per day; on a phone it goes through the share sheet', { skip: !playwright }, async t=>{
  const seedPlannedTrip = page => page.evaluate(async ()=>{
    const mk = (id, name, lat0) => TrackCore.buildTrack({ id, name, sport: 'Hike', planned: true, date: '2027-07-01' }, {
      points: Array.from({ length: 21 }, (_, i) => [lat0 + i*0.005, 7.6]), ele: Array.from({ length: 21 }, (_, i) => 1000 + i*20), t: null });
    tracks.push(mk('p1', 'Stage 1', 46.0), mk('p2', 'Stage 2', 46.1));
    trips.push({ id: 'trip_plan', name: 'Haute Route', status: 'planned', date: '2027-07-01', trackIds: ['p1', 'p2'], gearIds: [] });
    await saveTracks(); await saveTrips();
    refreshEverything();
  });

  // Desktop: an ordinary download.
  const { page, errors } = await launch(t);
  await seedPlannedTrip(page);
  await page.click('.nav-tab[data-page="trips"]');
  await page.evaluate(()=> showTripDetail('trip_plan'));
  await page.waitForSelector('#tripDownloadRouteBtn:not([hidden])');
  const [whole] = await Promise.all([page.waitForEvent('download'), page.click('#tripDownloadRouteBtn')]);
  assert.equal(whole.suggestedFilename(), 'Haute Route.gpx');
  const gpx = fs.readFileSync(await whole.path(), 'utf8');
  assert.equal((gpx.match(/<trk>/g) || []).length, 1, 'both stages as one course');
  assert.equal((gpx.match(/<trkpt /g) || []).length, 41, 'the shared point once');
  assert.match(gpx, /xsi:schemaLocation="http:\/\/www\.topografix\.com\/GPX\/1\/1 http:\/\/www\.topografix\.com\/GPX\/1\/1\/gpx\.xsd"/);
  assert.match(await text(page, '#globalToast'), /Garmin Connect/);

  // Split into days of ~11 km: day 2 as its own file.
  await page.fill('#tripDailyKm', '11');
  await page.dispatchEvent('#tripDailyKm', 'change');
  await page.waitForFunction(()=> document.querySelectorAll('#tripDaysList .trip-day-gpx').length === 2);
  const [day2] = await Promise.all([page.waitForEvent('download'), page.click('#tripDaysList .trip-day-row:nth-child(2) .trip-day-gpx')]);
  assert.equal(day2.suggestedFilename(), 'Haute Route - Day 2.gpx');
  const pts = (fs.readFileSync(await day2.path(), 'utf8').match(/<trkpt /g) || []).length;
  assert.ok(pts > 10 && pts < 30, 'about half the route: ' + pts);

  // A planned route shows the button; a trip with only walked tracks doesn't.
  await page.evaluate(async ()=>{ trips.find(x => x.id === 'trip_plan').trackIds = []; await saveTrips(); renderTripDetail(); });
  assert.ok(await page.isHidden('#tripDownloadRouteBtn'));
  assert.deepEqual(errors, []);

  // Phone: the file goes to the share sheet.
  const phone = await launch(t, { width: 390, height: 844, touch: true });
  await phone.page.evaluate(()=>{
    window.__shared = null;
    navigator.canShare = d => !!(d && d.files && d.files.length);
    navigator.share = async d => { window.__shared = { name: d.files[0].name, type: d.files[0].type, size: d.files[0].size }; };
  });
  await seedPlannedTrip(phone.page);
  await phone.page.click('.nav-tab[data-page="trips"]');
  await phone.page.evaluate(()=> showTripDetail('trip_plan'));
  await phone.page.click('#tripDownloadRouteBtn');
  await phone.page.waitForFunction(()=> !!window.__shared);
  const shared = await phone.page.evaluate(()=> window.__shared);
  assert.equal(shared.name, 'Haute Route.gpx');
  assert.equal(shared.type, 'application/gpx+xml');
  assert.ok(shared.size > 1000);
  assert.deepEqual(phone.errors, []);
});

test('my location: tap to show a blue dot and follow; dragging stops following, a tap comes back, another tap turns it off; blocked location says so', { skip: !playwright }, async t=>{
  const { page, errors } = await launch(t);
  await page.context().grantPermissions(['geolocation']);
  await page.context().setGeolocation({ latitude: 46.6244, longitude: 8.0414, accuracy: 25 });
  await page.click('.nav-tab[data-page="map"]');
  const state = () => page.getAttribute('#map .locate-btn', 'data-state');
  const center = () => page.evaluate(()=> { const c = map.getCenter(); return [+c.lat.toFixed(4), +c.lng.toFixed(4)]; });
  const dotAt = () => page.evaluate(()=> { let ll = null; map.eachLayer(l => { if(l.options && l.options.icon && l.options.icon.options.className === 'locate-dot'){ const p = l.getLatLng(); ll = [+p.lat.toFixed(4), +p.lng.toFixed(4)]; } }); return ll; });

  assert.equal(await state(), 'off');
  assert.equal(await page.locator('#map .locate-dot').count(), 0, 'nothing until asked');
  await page.click('#map .locate-btn');
  await page.waitForSelector('#map .locate-dot');
  assert.ok(await page.isHidden('#emptyHint'), 'the empty-map card does not cover the dot');
  assert.deepEqual(await dotAt(), [46.6244, 8.0414]);
  assert.equal(await state(), 'following');
  assert.ok(await page.evaluate(()=> map.getZoom()) >= 15);
  await page.waitForFunction(()=> Math.abs(map.getCenter().lat - 46.6244) < 0.0005);

  // Walking on: the dot moves and the map follows.
  await page.context().setGeolocation({ latitude: 46.6300, longitude: 8.0500, accuracy: 10 });
  await page.waitForFunction(()=> { let ok = false; map.eachLayer(l => { if(l.options && l.options.icon && l.options.icon.options.className === 'locate-dot') ok = Math.abs(l.getLatLng().lat - 46.63) < 1e-4; }); return ok; });
  await page.waitForFunction(()=> Math.abs(map.getCenter().lat - 46.63) < 0.0005);

  // Dragging the map stops following; the dot stays.
  const box = await page.locator('#map').boundingBox();
  await page.mouse.move(box.x + box.width/2, box.y + box.height/2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width/2 - 200, box.y + box.height/2 - 120, { steps: 8 });
  await page.mouse.up();
  assert.equal(await state(), 'on');
  await page.waitForTimeout(800);   // let the drag's glide finish
  const away = await center();
  await page.context().setGeolocation({ latitude: 46.6310, longitude: 8.0510, accuracy: 10 });
  await page.waitForTimeout(600);
  assert.deepEqual(await center(), away, 'not pulled back while looking around');

  // A tap comes back to the position, another turns it off.
  await page.click('#map .locate-btn');
  assert.equal(await state(), 'following');
  await page.waitForFunction(()=> Math.abs(map.getCenter().lat - 46.631) < 0.001);
  await page.click('#map .locate-btn');
  assert.equal(await state(), 'off');
  assert.equal(await page.locator('#map .locate-dot').count(), 0);
  assert.deepEqual(errors, []);

  // Location blocked: a clear message, and the button stays off.
  const blocked = await launch(t);
  // As when the user has said no: the browser answers 'permission denied'.
  await blocked.page.evaluate(()=>{
    navigator.geolocation.watchPosition = (ok, fail) => { setTimeout(()=> fail({ code: 1, message: 'denied' }), 50); return 1; };
    navigator.geolocation.clearWatch = () => {};
  });
  await blocked.page.click('.nav-tab[data-page="map"]');
  await blocked.page.click('#map .locate-btn');
  await blocked.page.waitForFunction(()=> /Location is blocked/.test(document.getElementById('globalToast').textContent), null, { timeout: 15000 });
  assert.equal(await blocked.page.getAttribute('#map .locate-btn', 'data-state'), 'off');
});

test('GR routes: shown in the route planner, and how much of each you walked in the overview', { skip: !playwright }, async t=>{
  const G = require('../../gr-core.js');
  const part = require('../fixtures/wmt-gr561-part.json');
  const umbrella = require('../fixtures/wmt-gr5-umbrella.json');
  const route = G.detailsToRoute(part);
  // A hike along the first 60 points of GR 561, 15 m beside it.
  const walkPts = route.lines[0].slice(0, 60).map(([la, lo]) => [la + 0.0001, lo + 0.0001]);
  const trkpts = walkPts.map(([la, lo], i) => '<trkpt lat="' + la.toFixed(6) + '" lon="' + lo.toFixed(6) + '"><ele>40</ele><time>' +
    new Date(Date.parse('2025-05-01T08:00:00Z') + i * 20000).toISOString() + '</time></trkpt>').join('');
  const gpxBuf = Buffer.from('<?xml version="1.0"?><gpx version="1.1" xmlns="http://www.topografix.com/GPX/1/1"><trk><name>Kempen walk</name><type>hiking</type><trkseg>' + trkpts + '</trkseg></trk></gpx>');

  const { page, errors } = await launch(t);
  const calls = { area: 0, details: [] };
  await page.context().route(/hiking\.waymarkedtrails\.org\/api/, r=>{
    const u = new URL(r.request().url());
    const json = body => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(body) });
    if(u.pathname.endsWith('/list/by_area')){
      calls.area++;
      return json({ results: [
        { type: 'relation', id: 144503, ref: 'GR 561', name: 'GR 561 Kempen - Maaspad', group: 'NAT' },
        { type: 'relation', id: 4580796, ref: 'GR 5', group: 'INT' },
        { type: 'relation', id: 14894391, ref: 'GR 5', name: 'GR 5 Variant Maastricht (Hoge Fronten)', group: 'NAT' },
        { type: 'relation', id: 1696127, ref: 'GRP 563', name: 'GRP 563 Tour du Pays de Herve', group: 'REG' },
        { type: 'relation', id: 12077214, ref: 'Gr1', name: 'Eijsden-Margraten Gr1 Historische Bronkroute', group: 'LOC' },
      ] });
    }
    const m = /\/details\/relation\/(\d+)$/.exec(u.pathname);
    if(m){
      calls.details.push(+m[1]);
      if(+m[1] === 144503) return json(part);
      // The umbrella holds GR 561 again as a section: counted once.
      if(+m[1] === 4580796) return json(Object.assign({}, umbrella, { route: { route_type: 'route', length: 1, main: [Object.assign({ id: 144503 }, part.route)] },
        subroutes: { 144503: { ref: 'GR 561', name: 'GR 561 Kempen - Maaspad', group: 'NAT' } } }));
      // A variant along the same path: shown on the map, not counted.
      if(+m[1] === 14894391) return json(Object.assign({}, part, { id: 14894391, ref: 'GR 5', name: 'GR 5 Variant Maastricht (Hoge Fronten)' }));
    }
    r.fulfill({ status: 404, body: '{}' });
  });

  await page.click('.nav-tab[data-page="trips"]');
  await page.click('#importActivitiesBtn');
  await page.setInputFiles('#importInput', [{ name: 'kempen.gpx', mimeType: 'application/gpx+xml', buffer: gpxBuf }]);
  await page.waitForSelector('#importStepReview', { state: 'visible' });
  await page.click('#importConfirmBtn');
  await page.waitForSelector('#importStepDone', { state: 'visible' });
  await page.click('#importViewTripsBtn');
  await page.click('.nav-tab[data-page="map"]');

  // The overview: one GR route, partly walked; the umbrella and the GR de Pays left out.
  await page.waitForSelector('#grProgressList .gr-progress-row', { timeout: 20000 });
  assert.equal(await page.locator('#grProgressList .gr-progress-row').count(), 1);
  assert.equal(await text(page, '#grProgressList .gr-badge'), 'GR 561');
  assert.equal(await text(page, '#grProgressList .gr-progress-name'), 'Kempen - Maaspad');
  const pct = Number((await text(page, '#grProgressList .gr-progress-pct')).replace(/[<%]/g, ''));
  const walkedKm = Number((await text(page, '#grProgressList .gr-progress-km')).split(' ')[0]);
  const expectKm = G.lineKm(route.lines[0].slice(0, 60));
  assert.ok(Math.abs(walkedKm - expectKm) < 0.6, walkedKm + ' km walked vs ' + expectKm.toFixed(1) + ' km of route');
  assert.ok(pct >= 1 && pct <= 10, 'a few percent of 223 km: ' + pct);
  assert.match(await text(page, '#grProgressTotal'), /of the 1 GR route you have set foot on/);
  assert.deepEqual([...new Set(calls.details)].sort(), [144503, 14894391, 4580796], 'GRP 563 and the local Gr1 loop are never downloaded');

  // Reloading uses the saved result: nothing downloaded again.
  const before = calls.area + calls.details.length;
  await page.reload();
  await page.waitForSelector('.nav-tab');
  await page.waitForSelector('#grProgressList .gr-progress-row', { timeout: 20000 });
  assert.equal(calls.area + calls.details.length, before);

  // The route planner draws GR routes once zoomed in.
  await page.evaluate(()=> openRoutePlanner(null, null));
  await page.waitForSelector('#routePlannerOverlay', { state: 'visible' });
  await page.evaluate(()=> rpMap.setView([51.2, 5.2], 7, { animate: false }));
  await page.waitForFunction(()=> /Zoom in to see GR routes/.test(document.querySelector('#rpMap .gr-map-note').textContent));
  const [la, lo] = route.lines[0][30];
  await page.evaluate(([a, b])=> rpMap.setView([a, b], 13, { animate: false }), [la, lo]);
  const grLines = () => page.evaluate(()=> { let n = 0; rpMap.eachLayer(l => { if(l.options && l.options.grRoute) n++; }); return n; });
  await page.waitForFunction(()=> { let n = 0; rpMap.eachLayer(l => { if(l.options && l.options.grRoute) n++; }); return n >= 1; }, null, { timeout: 15000 });
  assert.ok(await page.isHidden('#rpMap .gr-map-note'));
  // Switch it off in the layers panel; remembered.
  await page.click('#rpMap .bm-picker-btn');
  await page.uncheck('#rpMap .bm-picker-extra input[data-overlay="gr"]');
  assert.equal(await grLines(), 0);
  assert.equal(await page.evaluate(()=> localStorage.getItem('hio-planner-gr')), '0');
  assert.deepEqual(errors, []);
});
