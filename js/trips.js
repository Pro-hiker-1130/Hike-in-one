// Hike-in-one — Trip data helpers: which tracks and gear a trip has, dates, status, gear usage and wear; the trip gear picker.
// Plain scripts loaded in order by index.html; they share one global scope.
'use strict';

// ---- Gear picker modal (links gear to a trip) ----
let gearPickerTripId = null;

function updateTripGearWeightSummary(){
  const checked = Array.from(document.querySelectorAll('#tripGearList input[type="checkbox"]:checked'));
  const weight = checked.reduce((s,cb)=>{
    const g = gearItems.find(x=>x.id===cb.dataset.id);
    return s + (g && g.weightGrams ? g.weightGrams * (g.quantity || 1) : 0);
  },0);
  document.getElementById('tripGearWeightSummary').textContent = checked.length
    ? checked.length+' item'+(checked.length>1?'s':'')+' · '+formatWeight(weight)
    : 'No gear selected';
}

// A checklist of your gear for packing a trip or building a loadout:
// grouped by category (Gear Room order), with a search box and a
// "Select all" per category. onChange runs after any tick changes.
function renderGearChecklist(container, checkedIds, onChange){
  container.innerHTML = '';
  const owned = gearItems.filter(g=>OWNED_STATUSES.includes(g.status));
  if(!owned.length){
    container.innerHTML = '<div class="trip-gear-empty">No gear in your inventory yet — add some in the Gear Room first.</div>';
    return;
  }
  const changed = ()=>{ refreshGroups(); if(onChange) onChange(); };
  const search = document.createElement('input');
  search.type = 'search';
  search.className = 'gear-check-search';
  search.placeholder = 'Search your gear…';
  search.setAttribute('aria-label', 'Search your gear');
  container.appendChild(search);

  const groups = GEAR_CATEGORIES.map(cat => ({
    cat,
    items: owned.filter(g => (GEAR_CATEGORIES.includes(g.category) ? g.category : 'Other') === cat)
      .sort((a,b)=> a.name.localeCompare(b.name)),
  })).filter(gr => gr.items.length);

  groups.forEach(gr=>{
    const head = document.createElement('div');
    head.className = 'gear-check-head';
    head.innerHTML = '<span class="gear-check-cat"></span><span class="gear-check-count"></span>' +
      '<button type="button" class="link-btn gear-check-all"></button>';
    head.querySelector('.gear-check-cat').textContent = gr.cat;
    container.appendChild(head);
    gr.head = head;
    gr.rows = gr.items.map(g=>{
      const row = document.createElement('label');
      row.className = 'trip-gear-row';
      row.dataset.search = (g.name + ' ' + (g.brand || '') + ' ' + (g.model || '')).toLowerCase();
      row.innerHTML =
        '<input type="checkbox" data-id="'+g.id+'"'+(checkedIds.has(g.id)?' checked':'')+'>'+
        '<span class="trip-gear-row-name">'+escapeHtml(g.name)+(g.brand ? '<span class="trip-gear-row-cat">'+escapeHtml(g.brand)+'</span>' : '')+'</span>'+
        '<span class="trip-gear-row-weight">'+formatWeight(g.weightGrams)+'</span>';
      row.querySelector('input').addEventListener('change', changed);
      container.appendChild(row);
      return row;
    });
    head.querySelector('.gear-check-all').addEventListener('click', ()=>{
      const visible = gr.rows.filter(r => !r.hidden).map(r => r.querySelector('input'));
      const all = visible.every(cb => cb.checked);
      visible.forEach(cb => cb.checked = !all);
      changed();
    });
  });

  function refreshGroups(){
    groups.forEach(gr=>{
      const boxes = gr.rows.map(r => r.querySelector('input'));
      const visible = gr.rows.filter(r => !r.hidden);
      gr.head.hidden = !visible.length;
      gr.head.querySelector('.gear-check-count').textContent = boxes.filter(cb => cb.checked).length + ' of ' + boxes.length;
      const allOn = visible.length && visible.every(r => r.querySelector('input').checked);
      gr.head.querySelector('.gear-check-all').textContent = allOn ? 'Clear' : 'Select all';
    });
  }
  search.addEventListener('input', ()=>{
    const q = search.value.trim().toLowerCase();
    groups.forEach(gr => gr.rows.forEach(r => r.hidden = !!q && !r.dataset.search.includes(q)));
    refreshGroups();
  });
  refreshGroups();
}

function openGearPickerModal(tripId){
  const trip = trips.find(x=>x.id===tripId);
  if(!trip) return;
  gearPickerTripId = tripId;
  document.getElementById('tripGearModalTitle').textContent = 'Gear for "'+trip.name+'"';

  renderGearChecklist(document.getElementById('tripGearList'), new Set(trip.gearIds || []), updateTripGearWeightSummary);
  updateTripGearWeightSummary();
  document.getElementById('tripGearModalOverlay').style.display = 'flex';
  onModalOpened('tripGearModalOverlay');
}

function closeGearPickerModal(){
  document.getElementById('tripGearModalOverlay').style.display = 'none';
  gearPickerTripId = null;
  onModalClosed('tripGearModalOverlay');
}

async function saveGearPicker(){
  const trip = trips.find(x=>x.id===gearPickerTripId);
  if(trip){
    trip.gearIds = Array.from(document.querySelectorAll('#tripGearList input[type="checkbox"]:checked')).map(cb=>cb.dataset.id);
    await saveTrips();
    if(currentTripId === trip.id) renderTripDetail();
    renderTripCards();
    renderTracks();
    updateLayers();
  }
  closeGearPickerModal();
}

// ---- Trips ----
let currentTripId = null;

function tripTracks(trip){
  if(!trip.trackIds || !trip.trackIds.length) return [];
  return trip.trackIds.map(id=>tracks.find(t=>t.id===id)).filter(Boolean);
}
// A route drawn in the planner (track.planned) hasn't been walked. A trip's
// numbers come from what was walked, or from its planned route until then.
function walkedTracks(list){ return (list || tracks).filter(t => !t.planned); }
function tripCountedTracks(trip){
  const tks = tripTracks(trip);
  const walked = walkedTracks(tks);
  return walked.length ? walked : tks;
}
function tripDistanceKm(trip){
  return tripCountedTracks(trip).reduce((s,t)=>s+t.distanceKm,0);
}
function tripGearItemsList(trip){
  if(!trip.gearIds || !trip.gearIds.length) return [];
  return trip.gearIds.map(id=>gearItems.find(g=>g.id===id)).filter(Boolean);
}
// How an item is carried, the usual way hikers compare packs: base weight
// (in the pack), worn (on you) and consumable (food, water, fuel). Items
// without a choice count as base, except the Food category.
const PACK_ROLES = ['base', 'worn', 'consumable'];
function gearPackRole(g){
  return PACK_ROLES.includes(g.packRole) ? g.packRole : (g.category === 'Food' ? 'consumable' : 'base');
}
function tripWeightSplit(trip){
  const split = { base: 0, worn: 0, consumable: 0 };
  tripGearItemsList(trip).forEach(g => { split[gearPackRole(g)] += (g.weightGrams || 0) * (g.quantity || 1); });
  return split;
}
// Body weight (kg), kept on this device only, for the pack-load line.
const BODY_KG_KEY = 'hio-body-kg';
function bodyWeightKg(){
  try{ const v = Number(localStorage.getItem(BODY_KG_KEY)); return v >= 20 && v <= 250 ? v : null; }catch(e){ return null; }
}
// The "big three" — pack, shelter and sleep system — usually the heaviest
// items and the first place to save weight. Grams per category, plus total.
const BIG_THREE = [['Backpack', 'pack'], ['Shelter', 'shelter'], ['Sleep system', 'sleep system']];
function tripBigThree(trip){
  const parts = BIG_THREE.map(([cat, label]) => ({ label, grams: tripGearItemsList(trip)
    .filter(g => g.category === cat).reduce((s, g) => s + (g.weightGrams || 0) * (g.quantity || 1), 0) }))
    .filter(p => p.grams > 0);
  return { parts, total: parts.reduce((s, p) => s + p.grams, 0) };
}
// This trip's base weight against the latest completed trip before it
// (with gear and a date), the usual way to see a pack getting lighter.
function tripBaseCompare(trip){
  const base = tripWeightSplit(trip).base;
  if(!base) return null;
  const mine = tripDisplayDate(trip), day = d => String(d).slice(0, 10);
  let prev = null;
  trips.forEach(tr => {
    const d = tripDisplayDate(tr);
    if(tr.id === trip.id || !d || tripStatus(tr) !== 'completed' || (mine && day(d) >= day(mine))) return;
    if(!tripWeightSplit(tr).base) return;
    if(!prev || day(d) > day(tripDisplayDate(prev))) prev = tr;
  });
  return prev ? { prev, diff: base - tripWeightSplit(prev).base } : null;
}
// The Ten Essentials (The Mountaineers; REI's "systems"): what to carry on
// every trip. Each counts as packed when an item's category or name fits.
const TEN_ESSENTIALS = [
  ['navigation', ['Navigation'], /\b(map|compass|gps|inreach|plb|beacon|altimeter)\b/i],
  ['a headlamp', [], /head ?lamp|head torch|\btorch\b|flashlight|lantern/i],
  ['sun protection', [], /\bsun|sunscreen|sunglass|\bhat\b|\bcap\b|spf/i],
  ['first aid', ['Safety'], /first.?aid|\bmed(ical|kit)|bandage|blister/i],
  ['a knife or repair kit', [], /knife|multi.?tool|leatherman|repair/i],
  ['fire', [], /lighter|match(es)?\b|fire|ferro/i],
  ['emergency shelter', ['Shelter'], /bivy|bivvy|tarp|emergency blanket|space blanket|\btent\b/i],
  ['extra food', ['Food'], null],
  ['extra water', ['Water'], /bottle|bladder|water|filter/i],
  ['extra clothes', ['Clothing'], null],
];
function tripMissingEssentials(trip){
  const items = tripGearItemsList(trip);
  return TEN_ESSENTIALS.filter(([, cats, re]) =>
    !items.some(g => cats.includes(g.category) || (re && re.test(g.name + ' ' + (g.model || ''))))).map(([label]) => label);
}
// A rain jacket or other waterproof among the packed items (a pack's rain
// cover doesn't count).
const RAIN_GEAR_RE = /rain ?(jacket|coat|shell|wear|gear|suit|pants|trousers)|hard ?shell|\bshell\b|waterproof|poncho|gore-?tex|anorak/i;
function tripHasRainGear(trip){
  return tripGearItemsList(trip).some(g => RAIN_GEAR_RE.test(g.name + ' ' + (g.model || '')));
}
// Emergency numbers where a trip goes, only those with a clear source:
// 112 across the EU and much of Europe (EENA, European Commission), 911 in
// North America, 999 in the UK and Hong Kong, 000 in Australia. Elsewhere
// none is shown rather than a guess. Names as in countries-50m.geo.json.
const EMERGENCY_NUMBERS = Object.assign(
  Object.fromEntries(['Austria','Belgium','Bulgaria','Croatia','Cyprus','Czechia','Denmark','Estonia','Finland','France','Germany',
    'Greece','Hungary','Ireland','Italy','Latvia','Lithuania','Luxembourg','Malta','Netherlands','Poland','Portugal','Romania',
    'Slovakia','Slovenia','Spain','Sweden','Albania','Bosnia and Herz.','Georgia','Iceland','Kosovo','Liechtenstein','Moldova',
    'Montenegro','Macedonia','Norway','Serbia','Switzerland','Turkey'].map(c => [c, '112'])),
  { 'United Kingdom': '999 or 112', 'Hong Kong': '999', 'United States of America': '911', 'Canada': '911', 'Australia': '000' });
function tripEmergencyNumbers(trip){
  const tks = tripTracks(trip), planned = tks.filter(t => t.planned);
  const countries = [...new Set((planned.length ? planned : tks).flatMap(t => t.countries || []))];
  const byNumber = new Map();
  countries.forEach(c => { const n = EMERGENCY_NUMBERS[c]; if(n) byNumber.set(n, (byNumber.get(n) || []).concat(c)); });
  return [...byNumber].map(([number, cs]) => ({ number, countries: cs }));
}
function emergencyText(list){
  const and = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length-1];
  return list.map(e => e.number + ' (' + and(e.countries.map(c => c === 'United States of America' ? 'USA' : c === 'Bosnia and Herz.' ? 'Bosnia and Herzegovina' : c === 'Macedonia' ? 'North Macedonia' : c)) + ')').join(', ');
}
// Food to carry, by the usual rule of about 700–900 g of food a day, set
// against the food the trip already has (the Food category).
const FOOD_G_PER_DAY = [700, 900];
function tripFoodPlan(trip, days){
  const packedG = tripGearItemsList(trip).filter(g => g.category === 'Food')
    .reduce((s, g) => s + (g.weightGrams || 0) * (g.quantity || 1), 0);
  const low = days * FOOD_G_PER_DAY[0], high = days * FOOD_G_PER_DAY[1];
  return { days, low, high, packedG, verdict: !packedG ? 'none' : packedG < low ? 'short' : packedG > high * 1.25 ? 'plenty' : 'right' };
}
// Difficulty belongs to each hike (track), never the trip as a whole.
const DIFFICULTY_LABELS = { easy: 'Easy', moderate: 'Moderate', hard: 'Hard', strenuous: 'Strenuous' };
function trackDifficulty(t){ return TrackCore.difficulty(t.distanceKm, t.elevationGainM); }
function trackDifficultyBadgeHtml(t){
  const d = trackDifficulty(t);
  return d ? '<span class="difficulty-badge difficulty-' + d.level + '" title="' + d.effortKm + ' effort km: distance plus 1 km per 100 m of climb">' +
    DIFFICULTY_LABELS[d.level] + '</span>' : '';
}
function tripGearWeight(trip){
  return tripGearItemsList(trip).reduce((s,g)=>s+(g.weightGrams||0)*(g.quantity||1),0);
}

// ---- Gear usage (derived from trips, never stored separately so it
// can't drift out of sync with what a trip actually carried) ----
function tripPrimaryDate(trip){
  const dates = tripTracks(trip).map(t=>t.date).filter(Boolean).sort();
  return dates.length ? dates[dates.length-1] : null;
}
// A trip's own `date` field (when set) is the trip's intent — the day
// it's planned for, or a manually-noted completion day — so it wins
// over dates only ever inferred from GPX tracks.
function tripDisplayDate(trip){
  return trip.date || tripPrimaryDate(trip);
}
// Explicit status wins; trips saved before this feature existed (or
// that never got a status set) fall back to a simple, low-surprise
// rule: recorded tracks are evidence a trip happened.
function tripStatus(trip){
  if(trip.status === 'planned' || trip.status === 'completed') return trip.status;
  return walkedTracks(tripTracks(trip)).length ? 'completed' : 'planned';
}
function gearUsageTrips(gearId){
  return trips.filter(tr => (tr.gearIds||[]).includes(gearId));
}
// Distance only counts completed trips — a planned trip's route hasn't
// been walked yet, so it shouldn't wear anything out.
function gearDistanceKm(gearId){
  return gearUsageTrips(gearId)
    .filter(tr => tripStatus(tr) === 'completed')
    .reduce((s,tr) => s + tripDistanceKm(tr), 0);
}
function gearUsageSummary(gearId){
  const all = gearUsageTrips(gearId);
  if(!all.length) return '';
  const done = all.filter(tr => tripStatus(tr) === 'completed');
  const planned = all.length - done.length;
  const parts = [];
  if(done.length){
    parts.push('Used on '+done.length+' trip'+(done.length>1?'s':''));
    const km = gearDistanceKm(gearId);
    if(km >= 0.1) parts.push(km.toFixed(km < 100 ? 1 : 0)+' km');
    const dates = done.map(tripDisplayDate).filter(Boolean).sort();
    if(dates.length) parts.push('last '+friendlyDate(String(dates[dates.length-1]).slice(0, 10), false));
  }
  if(planned) parts.push('packed for '+planned+' planned trip'+(planned>1?'s':''));
  return parts.join(' · ');
}
// What each completed trip has cost so far: price ÷ trips walked with it.
// Null without a price or before its first completed trip.
function gearCostPerTrip(g){
  if(!(g.price > 0)) return null;
  const done = gearUsageTrips(g.id).filter(tr => tripStatus(tr) === 'completed').length;
  return done ? { perTrip: g.price / done, trips: done } : null;
}
// null when the item has no lifespan set; otherwise distance vs lifespan
// plus a severity level for the card's wear meter.
function gearWear(g){
  if(!g.lifespanKm) return null;
  const km = gearDistanceKm(g.id);
  const ratio = km / g.lifespanKm;
  return { km, ratio, level: ratio >= 1 ? 'worn' : ratio >= 0.9 ? 'soon' : 'ok' };
}
function gearWearHtml(g){
  const w = gearWear(g);
  if(!w) return '';
  const pct = Math.min(100, Math.round(w.ratio * 100));
  const label = w.level === 'worn' ? 'Worn out — time to replace'
    : w.level === 'soon' ? 'Replace soon'
    : Math.round(w.ratio*100)+'% of lifespan';
  return '<div class="wear">'+
    '<div class="wear-meter" role="meter" aria-valuemin="0" aria-valuemax="'+g.lifespanKm+'" aria-valuenow="'+Math.round(w.km)+'" aria-label="Distance used of lifespan">'+
      '<span class="wear-fill wear-'+w.level+'" style="width:'+pct+'%"></span>'+
    '</div>'+
    '<div class="wear-text"><span class="wear-label wear-'+w.level+'">'+(w.level==='ok'?'':'⚠ ')+label+'</span>'+
    '<span>'+Math.round(w.km)+' / '+g.lifespanKm+' km</span></div>'+
  '</div>';
}
