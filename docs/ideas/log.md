# Daily log

Newest first. Each run: date, research or polish, what was looked at,
what changed, anything for the owner.

## 2027-01-02 — research

- **Looked at:** pack weight against body weight (REI, Advnture, Section Hiker, Science Connected, Australian Hiker; 1 search, 0 fetches). The common rule is a loaded backpacking pack of about 20 % of body weight (about 10 % for day hikes). Several sources call it a rough starting point, not a firm limit; fitness and trip length matter too.
- **Changed:** Settings has a new "Pack load" card with an optional body weight (kg). It's stored only in this device's localStorage: not synced, not in backups, no DB change. With it set, a planned trip's planning card gets a "Pack load:" line, e.g. "3.4 kg in the pack is 5 % of your body weight — within the common guide of about 20 % (add water if it isn't listed)." It counts base and consumables, not worn gear. Above 20 % the line turns amber and points to the big three. Clearing the field removes the line.
- **Tests:** the forecast e2e test checks 22 % (amber) and 14 % at two body weights, and no line without one. 65 unit and 69 e2e tests pass. Cache bumped to v123.
- **For the owner:** body weight is personal, so it stays on the device. Should it sync with the account like the rest, or should this be dropped? The 20 % wording is also a judgement call.
- **Next:** polish day.

## 2027-01-01 — polish

- **Looked at:** a planned trip's forecast rows on a 390 px phone with a −1 °C night and a 33 °C day. The weather check flags both, but in the rows they looked like any other temperature. Only UV had a colour.
- **Changed:** in the forecast rows, a low of 0 °C or below is now shown in a cool blue, and a high of 30 °C or more in the same amber as high UV. These use the weather check's thresholds; everything else stays plain. The row text is unchanged; the numbers are now wrapped in spans.
- **Tests:** 65 unit and 69 e2e tests pass. Cache bumped to v122. Budget used: 0 searches, 0 fetches.
- **Next:** research day.

## 2026-12-31 — research

- **Looked at:** hiking in the heat (NPS heat-illness pages for Glacier, Big Bend and Grand Canyon, the National Weather Service, Texas Parks & Wildlife; 1 search, 0 fetches). They agree: walk in the cooler morning and evening, not in the heat of the day; rest in shade; eat salty snacks with water (plain water alone risks hyponatremia); stop at the first warning signs.
- **Changed:** the amber "Weather:" check in a planned trip's planning card now flags a forecast high of 30 °C or more: "heat up to 33 °C on Sun 3 Jan 2027 — walk in the cooler morning and evening, rest in shade at midday, and eat salty snacks with your water". It sits in date order with the other warnings.
- **Tests:** the forecast e2e test checks it (29.9 °C on day 1 doesn't count, 32.6 °C on day 2 does). 65 unit and 69 e2e tests pass. Cache bumped to v121.
- **For the owner:** the 30 °C threshold is a judgement call; no source gives one number.
- **Next:** polish day.

## 2026-12-30 — polish

- **Looked at:** the "Weather:" check in a planned trip's planning card, with snow and frost on different days. Warnings were listed by type, so "snow on Sat" came before "frost on Fri", which reads backwards when planning day by day.
- **Changed:** warnings are now listed in date order. Warnings on the same day keep their usual order (storms, wind, freezing rain, snow, frost, UV). The words are unchanged.
- **Tests:** the forecast e2e test now expects day 1's storm and frost before day 2's wind, freezing rain and UV. 65 unit and 69 e2e tests pass. Cache bumped to v120. Budget used: 0 searches, 0 fetches.
- **Next:** research day.

## 2026-12-29 — research

- **Looked at:** hiking in fresh snow (Columbia, Advnture, Ordnance Survey, Utah State Parks, Backcountry; 1 search, 0 fetches). Snow can bury trail markers and sometimes the whole path. Other people's tracks can lead astray. A route line on a phone or map helps. A two-hour summer walk can take four or five hours in snow.
- **Changed:** the amber "Weather:" check in a planned trip's planning card now also warns of snow in the forecast (weather codes 71–77, 85–86): "snow possible on Sat 2 Jan 2027 — it can hide the path and its markers and slows walking a lot; keep the route on your phone or map". The "Rain gear:" line now says "chance of snow" when that day's forecast is snow.
- **Tests:** the forecast e2e test checks the snow warning. 65 unit and 69 e2e tests pass. Cache bumped to v119.
- **Next:** polish day.

## 2026-12-28 — polish

- **Looked at:** a planned trip's planning card on a 390 px phone with a wet, frosty forecast. It had up to five amber "check" lines (food, sleep, rain gear, weather, essentials) above four plain ones. Only small dots told the two kinds apart.
- **Changed:** the lines to act on now sit together on a faint amber band across the top of the card, with amber dividers between them. The information lines below stay white. With no lines to check, the card looks as before. The band colour fades when a line changes (no fade under reduced motion). It's CSS only; text and order are unchanged.
- **Tests:** 65 unit and 69 e2e tests pass. Cache bumped to v118. Budget used: 0 searches, 0 fetches.
- **Next:** research day.

## 2026-12-27 — research

- **Looked at:** rain-gear advice for hikers (REI, Popular Science, Andrew Skurka, Backpacking Light forum; 1 search, 0 fetches). There is no fixed percentage rule. The common advice is to bring a real hooded rain jacket when rain is likely or the forecast is uncertain, because wet and windy conditions speed up getting cold.
- **Changed:** a planned trip's planning card gets an amber "Rain gear:" line when a forecast day has a 50 % or higher chance of rain and nothing waterproof is packed. It reads, for example: "80 % chance of rain on Thu 31 Dec 2026 (12.5 mm) and no rain jacket packed — wet and windy is how hikers get cold; a hooded waterproof keeps you dry." It matches names like rain jacket, shell, waterproof, poncho, Gore-Tex or anorak; a pack's rain cover doesn't count. The line stays hidden with no gear packed, and once a waterproof is packed.
- **Tests:** the forecast e2e test checks the line, and that it hides for a rain jacket or a poncho. 65 unit and 69 e2e tests pass. Cache bumped to v117.
- **For the owner:** the 50 % threshold is a judgement call.
- **Next:** polish day.

## 2026-12-26 — polish

- **Looked at:** a planned trip's page on a 390 px phone. The Directions button and the new "Getting there" link both leave the app for the maps app in a new tab, but nothing said so.
- **Changed:** both now show a small "↗" arrow after their text. It nudges up and right on hover or keyboard focus, and stays still under reduced motion. Screen readers hear "(opens in a new tab)" instead of the arrow. It's CSS only, so link text and tests are unchanged. Credit links (Open-Meteo, BRouter, Waymarked Trails) are left plain.
- **Tests:** 65 unit and 69 e2e tests pass. Cache bumped to v116. Budget used: 0 searches, 0 fetches.
- **Next:** research day.

## 2026-12-25 — research

- **Looked at:** Outdooractive's app listing and recent reviews (1 search, 0 fetches). Its route planner lets hikers pick routes they can reach by train or bus. Reviewers also value its difficulty labels; this app already has those.
- **Changed:** a planned trip's planning card now ends with a "Getting there:" line. Its "bus and train to the start" link opens public-transport directions to the route's start in the maps app, followed by "check the last ride back too." It shows only for planned trips with a route. The Directions button (driving) stays as it was.
- **Idea noted:** showing bus and train stops near a planned start (L, needs stop data).
- **Tests:** the "Trip plan" e2e test checks the line's text and link. 65 unit and 69 e2e tests pass. Cache bumped to v115.
- **Next:** polish day.

## 2026-12-24 — polish

- **Looked at:** yesterday's wishlist line in the Gear Room, on a 390 px phone. It was a bare 13 px text link: a small tap target with no hint that it opens anything, and no hover or focus state of its own.
- **Changed:** the line now has a comfortable padded tap area. On hover or keyboard focus it gets a soft background, and a small "›" arrow after the text nudges right. The text still lines up with the stat cards. Under reduced motion the arrow doesn't move. The arrow is CSS only, so the line's text is unchanged.
- **Tests:** 65 unit and 69 e2e tests pass. Cache bumped to v114. Budget used: 0 searches, 0 fetches.
- **Next:** research day.

## 2026-12-23 — research

- **Looked at:** packing-list apps on the App Store (The Pack List, HikerKit, Backpacking List, Packstack). Several keep a wishlist next to owned gear and show what it would cost.
- **Changed:** the Gear Room stats now show a small "Wishlist: N items · cost · weight" line when the wishlist has items. Tapping it opens the gear list filtered to the wishlist. The line stays hidden when the wishlist is empty.
- **Tests:** new e2e test "gear: the wishlist line totals its cost and weight, and opens the wishlist". 65 unit and 69 e2e tests pass. Cache bumped to v113.
- **Next:** polish day.

## 2026-12-22 — polish

Looked at: a planned trip's planning card on a 390 px phone with a
stormy, windy, frosty, sunny forecast. The amber "Weather:" line had
grown to up to five warnings run together with semicolons, a long
block that was hard to scan.
Changed: when there are two or more weather warnings, they show as a
short bulleted list under the bold "Weather:" lead-in; a single
warning stays one sentence. The words are the same (the line's text
reads identically), and the dot marking it as needing action stays.
The forecast e2e test checks the five-item list. Service worker cache
`waypoints-v112`. All tests pass: 65 unit, 68 e2e. Budget used:
0 searches, 0 fetches.
For the owner: nothing to decide.

## 2026-12-21 — research

Looked at: icy trails. Gear guides (Section Hiker, Altitude Sports,
Walks4All, Backpacker) agree that light traction such as microspikes
suits icy paths, packed snow and low-angle ice (crampons for steep or
glaciated ground), and that freezing rain can glaze surfaces that only
look wet. Budget used: 1 search, 0 fetches.
Changed: the amber "Weather:" line in a planned trip's planning card
now also flags a night at or below 0 °C ("frost down to −4 °C on Thu
— expect icy patches; light traction (microspikes) helps") and
freezing rain or drizzle in the forecast's weather codes ("freezing
rain possible on Fri, which glazes paths that only look wet"). The
forecast e2e test checks both alongside storms, wind and UV. Service
worker cache `waypoints-v111`. All tests pass: 65 unit, 68 e2e.
For the owner: the forecast is for the route's start; higher up it is
colder, so frost can show up there even when the start stays above 0.

## 2026-12-20 — polish

Looked at: a planned trip's forecast rows on a 390 px phone after
yesterday's UV change: the UV index was fetched but only appeared in
the warning line, not on the days themselves.
Changed: each forecast day ends with its UV index ("UV 3"), in amber
bold from 6 (high), and "UV 8" never breaks across lines. Forecasts
without UV data look as before. The forecast e2e test checks the
values and the amber mark. Service worker cache `waypoints-v110`. All
tests pass: 65 unit, 68 e2e. Budget used: 0 searches, 0 fetches.
For the owner: nothing to decide.

## 2026-12-19 — research

Looked at: UV for hikers. WHO-based guidance bands the UV index as
moderate (3–5), high (6–7) and very high (8–10), with sun protection
essential from high, and says UV rises about 10 % per 1,000 m of
altitude (snow adds more). I found no source for an "extreme 11+" band,
so 8 and up is called very high. Budget used: 1 search, 0 fetches.
Changed: the trip forecast now also asks Open-Meteo for each day's
maximum UV index, and when it reaches 6 or more the amber "Weather:"
line in the planning card adds "UV up to 8 (very high) on Sat 5 Dec —
sun protection is essential, and UV is stronger up high". The forecast
e2e test checks it alongside thunder and wind. Service worker cache
`waypoints-v109`. All tests pass: 65 unit, 68 e2e.
For the owner: nothing to decide.

## 2026-12-18 — polish

Looked at: yesterday's "Emergency:" line in a planned trip's planning
card, as it would be used on a phone in a hurry: the number was plain
text, so you had to remember it and dial it yourself.
Changed: each emergency number in the line (112, 911, 999, 000; both
in "999 or 112") is a tap-to-call link, underlined in the card's dark
text colour and read out as "Call 112". The line's text is unchanged.
The Trip plan e2e test checks the link. Service worker cache
`waypoints-v108`. All tests pass: 65 unit, 68 e2e. Budget used:
0 searches, 0 fetches.
For the owner: nothing to decide.

## 2026-12-17 — research

Looked at: emergency numbers for the places a trip goes. EENA and the
European Commission list 112 across all EU countries plus Switzerland,
Norway, Iceland, the UK, Türkiye and much of the Balkans; 112 calls on
mobiles are forwarded to 911 in North America, 999 in the UK and Hong
Kong, and 000 in Australia. Budget used: 2 searches, 0 fetches.
Changed: the app already works out which countries a track passes
through (offline). A planned trip whose route has known countries now
shows "Emergency: 112 (Switzerland and Italy) — save it before you
lose signal." in its planning card, and the "Trip plan" text adds
"Emergency number there: …". Only the numbers above, which have a clear
source, are used; for other countries nothing is shown rather than a
guess. The Trip plan e2e test checks both lines, the 911 grouping for
the USA and Canada, and an unknown country. Service worker cache
`waypoints-v107`. All tests pass: 65 unit, 68 e2e.
For the owner: say if you'd like more countries added (each needs a
checked source), or local mountain-rescue numbers where they exist.

## 2026-12-16 — polish

Looked at: yesterday's pack-weight change on a 390 px phone. The
skin-out total (with worn items) was only in a hover tooltip, and
phones don't hover, so it was invisible there.
Changed: when anything packed is worn, the Pack weight card adds a
small grey line under its label, e.g. "3.6 kg with worn"; the tooltip
stays for desktop. The packing e2e test checks the line. Service worker
cache `waypoints-v106`. All tests pass: 65 unit, 68 e2e. Budget used:
0 searches, 0 fetches.
For the owner: nothing to decide.

## 2026-12-15 — research

Looked at: how hikers define pack weights. Base weight is the loaded
pack minus consumables (food, water, fuel), worn items are kept out of
it, and "skin-out" weight is everything including what you wear (REI,
Section Hiker, Backpacking Light). "Pack weight" is used both ways, but
commonly means base plus consumables. A trip's "Pack weight" card added
up everything, worn boots and jacket included. Budget used: 1 search,
0 fetches.
Changed: the trip's "Pack weight" card now shows what's in the pack
(base + consumables, worn items left out), matching the Base / Worn /
Consumable line below it. Hovering it says so, and when anything is
worn it also gives the skin-out total. The packing e2e test checks the
card and its hover text. Service worker cache `waypoints-v105`. All
tests pass: 65 unit, 68 e2e.
For the owner: the next-trip countdown card on the Trips list still
shows the total of all packed gear; say if that should match.

## 2026-12-14 — polish

Looked at: the Gear Room's new reminder for gear past its lifespan on
a 390 px phone. It named the items but left you to find each one in
the list to act on it.
Changed: each named item is now an underlined button in the notice
that opens that item's edit dialog, where you can retire it or set a
new lifespan; the notice text is unchanged. The wear e2e test clicks
the name and checks the right item opens. Service worker cache
`waypoints-v104`. All tests pass: 65 unit, 68 e2e. Budget used:
0 searches, 0 fetches.
For the owner: nothing to decide.

## 2026-12-13 — research

Looked at: gear wear reminders. Strava lets you set a distance on each
pair of shoes and emails you when you reach or pass it (until you
retire them); Garmin Connect has a similar maximum-distance alert. This
app already tracks wear against the lifespan you set, but only on each
gear card and on planned trips. Budget used: 1 search, 0 fetches.
Changed: the Gear Room shows a notice under its totals when active gear
has reached its lifespan: "2 items have reached the lifespan you set:
Poles (640 of 50 km), Trail shoes (640 of 600 km). Time to check or
replace them." (most worn first, three named, then "and N more").
Retiring an item clears it. Items only near their lifespan aren't
listed here (the cards and trips already say "Replace soon"). The wear
e2e test checks the notice and that retiring clears it. Service worker
cache `waypoints-v103`. All tests pass: 65 unit, 68 e2e.
For the owner: nothing to decide.

## 2026-12-12 — polish

Looked at: the Gear Room right after importing a gear list from a CSV
on a 390 px phone. The weight-by-category list re-rendered silently, so
you couldn't see where the new items went, which matters now that
other sites' categories are mapped onto ours.
Changed: after an import, each category that gained owned items gets a
"+N new" tag next to its count and a soft green highlight that fades
over about 2 s (no fade with reduced motion; the tag stays until the
list redraws). The CSV import e2e test checks which categories are
marked. Service worker cache `waypoints-v102`. All tests pass: 65 unit,
68 e2e. Budget used: 0 searches, 0 fetches.
For the owner: nothing to decide.

## 2026-12-11 — research

Looked at: bringing a gear list over from another pack-list site. The
CSV import already finds the usual columns (Item Name, qty, weight with
a unit, worn, consumable…), but those sites let people name categories
freely ("Sleep", "Kitchen", "Hydration", "Big 3"), and anything not
spelled exactly like one of ours landed in Other. Two searches for
LighterPack's exact export header found nothing useful, so I stopped
there. Budget used: 2 searches, 0 fetches.
Changed: the import maps common category names, and words inside them,
to ours: e.g. Sleep/Bed → Sleep system, Kitchen/Cook → Cooking,
Hydration → Water, Toiletries → Hygiene, First aid/Emergency → Safety,
Meals/Snacks → Food, Tent/Tarp → Shelter, Shoes/Boots → Footwear,
Tech/Power → Electronics. The sheet's own category name is still kept as
a tag; unknown ones stay Other. The CSV import e2e test checks Meals,
Sleep, Kitchen and an unknown Misc. Service worker cache
`waypoints-v101`. All tests pass: 65 unit, 68 e2e.
For the owner: if you use another site's export, an actual file would
let me check its columns.

## 2026-12-10 — polish

Looked at: the new moon line under a planned trip's daylight line,
rendered for a month of nights (new moon to new moon) at 3× scale. The
percentage alone takes a moment to picture.
Changed: the line starts with a small drawn moon: a pale disc with a
shadow sliding across it, so a thin crescent, half moon or full moon
reads at a glance, lit on the right while waxing and the left while
waning (as seen from the northern hemisphere). Pure CSS on one span,
hidden from screen readers (the text already says it). The trips e2e
test checks it's there. Service worker cache `waypoints-v100`. All tests
pass: 65 unit, 68 e2e. Budget used: 0 searches, 0 fetches.
For the owner: south of the equator the moon looks mirrored; say if
you'd like the drawing to flip for trips there.

## 2026-12-09 — research

Looked at: moonlight for hikers. Moon apps (Moon Tracker, Moon Phase
Calendar Smart, Luna) show illumination for any date; Clime notes a
first-quarter moon gives enough light for night hiking and camping
while a full moon washes out stargazing; Trail Sense lists "can I hike
at night by moonlight?" as a user need. Budget used: 1 search,
0 fetches.
Changed: under a planned trip's sunrise/sunset line, a new line gives
the moon on the first night (about 3 h after sunset): "Moon on the
first night: 12 % lit (waxing) — a dark night: good for stars, but rely
on your headlamp." From 25 % it says "some moonlight; keep a headlamp
handy", from 75 % "bright enough to see by on open ground, though it
hides fainter stars". `TrackCore.moonPhase` works it out from the mean
lunar month (good to a few percent), with a unit test against known new,
full and first-quarter moons; the trips e2e test checks the line and a
known full-moon night. Service worker cache `waypoints-v99`. All tests
pass: 65 unit, 68 e2e.
For the owner: nothing to decide.

## 2026-12-08 — polish

Looked at: a planned trip's page while its forecast loads. When the
forecast arrived, the Sleep and Weather lines popped into the planning
card and, being lines to act on, jumped to the top, which was easy to
miss or felt like the card glitched.
Changed: lines that appear because the forecast arrived fade in and
drop into place over 0.35 s. Lines already showing don't animate, and
nothing moves with reduced motion. The forecast e2e test packs a rated
quilt before the forecast is released and checks its Sleep line fades
in. Service worker cache `waypoints-v98`. All tests pass: 64 unit,
68 e2e. Budget used: 0 searches, 0 fetches.
For the owner: nothing to decide.

## 2026-12-07 — research

Looked at: wind and thunderstorm advice for hill walkers. The Met
Office says about 30 mph (48 km/h) makes walking difficult and 40 mph
(64 km/h) knocks walkers off balance; summits are often two or three
times windier than the valleys, and there's no single safe cut-off. For
thunder, guides (14ers, OS, Salomon) agree on being off summits and
ridges before afternoon storms build. Budget used: 1 search, 0 fetches.
Changed: when a planned trip's forecast has a thunderstorm day or wind
of 48 km/h or more, its planning card gets an amber-marked "Weather:"
line naming the day: "thunderstorms possible on Fri 4 Dec — aim to be
off ridges and summits by early afternoon" and/or "wind up to 70 km/h
on Sat 5 Dec, enough to knock you off balance (or: which makes walking
hard) on exposed ground, and summits are often windier". Like other
lines to act on, it moves to the top of the card. The forecast e2e test
checks a calm forecast (no line) and a stormy, windy one. Service
worker cache `waypoints-v97`. All tests pass: 64 unit, 68 e2e.
For the owner: the forecast is for the route's start point, not the
summit; the line says summits are often windier for that reason.

## 2026-12-06 — polish

Looked at: the planning card on a 390 px phone with a short food list,
a quilt rated too warm and missing essentials. The amber-marked lines
could sit below four lines of plain information (big three, base
weight, water, altitude), so the things to act on were easy to miss.
Changed: whenever a line updates, lines that need action move to the
top of the card and the rest keep their usual order. It reorders the
page itself, not just the look, so screen readers and the divider
lines follow it. The packing e2e test checks which lines lead, before
and after packing the Ten Essentials. Service worker cache
`waypoints-v96`. All tests pass: 64 unit, 68 e2e. Budget used:
0 searches, 0 fetches.
For the owner: nothing to decide.

## 2026-12-05 — research

Looked at: altitude guidance for hikers. The CDC Yellow Book says
unacclimatised people sleeping at about 2,450 m or higher are at risk
of altitude illness, that above 3,000 m sleeping altitude should rise
by no more than 500 m a day, and that day trips that come down for the
night are much easier on the body; UK TravelHealthPro and MSD Manuals
add a rest day every 3–4 days. Budget used: 1 search, 0 fetches.
Changed: a planned route that reaches 2,450 m or more adds an
"Altitude:" line to the planning card with its highest point. A
multi-day route above 3,000 m gets "sleep no more than 500 m higher
each night, with a rest day every 3–4 days"; otherwise "altitude
sickness is possible from about 2,500 m, mostly when you sleep high —
go up slowly and head down if you feel unwell". It updates with the
daily distance. It is information, not a warning mark. The days e2e
test checks both texts and that a low route has none. Service worker
cache `waypoints-v95`. All tests pass: 64 unit, 68 e2e.
For the owner: this is general guidance, not medical advice; say if
you'd like the wording softer or a link to the CDC page.

## 2026-12-04 — polish

Looked at: a planned trip's planning card on a 390 px phone, with a
forecast, a warm-rated quilt and a short food list. After the recent
research days it has six lines (big three, base weight, food, water,
sleep, essentials) all in the same grey, so the ones asking you to do
something didn't stand out from plain information.
Changed: lines that need action get a small amber dot before their bold
lead-in: food that's short (or none packed), a sleep system rated above
the forecast low, and missing Ten Essentials. Screen readers hear the
dot as "Check:" (CSS alternative text), and the line's text is
unchanged. The packing e2e test checks the mark comes and goes. Service
worker cache `waypoints-v94`. All tests pass: 64 unit, 68 e2e. Budget
used: 0 searches, 0 fetches.
For the owner: nothing to decide.

## 2026-12-03 — research

Looked at: the Ten Essentials, first published by The Mountaineers in
1974 and now grouped as "systems" by REI and Leave No Trace:
navigation, headlamp, sun protection, first aid, knife (or repair kit),
fire, emergency shelter, extra food, extra water and extra clothes.
Budget used: 1 search, 0 fetches.
Changed: a planned trip with gear adds an "Essentials:" line to its
planning card, naming the systems with nothing packed yet ("nothing
packed yet for navigation, a headlamp and fire — part of the Ten
Essentials for any trip"), or "all ten covered". A system counts as
packed when an item's category fits (Navigation, Safety for first aid,
Shelter, Food, Water, Clothing) or its name does (map, headlamp,
sunscreen, knife, lighter, bivy, bottle and the like). The packing e2e
test checks both messages. Service worker cache `waypoints-v93`. All
tests pass: 64 unit, 68 e2e.
For the owner: the name matching is a best guess (e.g. "hat" counts as
sun protection); say if any category should count differently.

## 2026-12-02 — polish

Looked at: the track editor's Trim, Split and Join tabs on a 390 px
phone. Trim and Split show what will change on the small map, but Join
only showed the current track, so you had to trust the menu's name and
date to pick the right track to join.
Changed: on the Join tab the selected track is drawn on the map as a
purple dashed line (with its name on hover), and the map fits both
tracks; picking another track in the menu redraws and refits. Nothing
changes until "Join tracks" is pressed. The track editor e2e test
checks the dashed line. Service worker cache `waypoints-v92`. All tests
pass: 64 unit, 68 e2e. Budget used: 0 searches, 0 fetches.
For the owner: nothing to decide.

## 2026-12-01 — research

Looked at: getting to the start of a hike. AllTrails' Directions
button hands off to Google Maps (or the phone's preferred maps app) to
drive to the trailhead, then its own navigation takes over on the
trail; HiiKER's car app does the same drive-to-the-start job. Budget
used: 1 search, 0 fetches.
Changed: a planned trip with a route gets a "Directions" button among
its track buttons. It opens driving directions to the route's start in
the maps app (a Google Maps directions link, new tab); the start point
leaves the device only when tapped. On phones the track buttons now
sit two to a row, an odd one taking the whole row, so "Share with
partners" no longer wraps (the backlog polish item). The "Trip plan"
e2e test checks the link and that completed trips have none. Service
worker cache `waypoints-v91`. All tests pass: 64 unit, 68 e2e.
For the owner: the link uses Google Maps, which phones open in their
maps app; say if you'd rather use OpenStreetMap directions.

## 2026-11-30 — polish

Looked at: a planned trip's forecast on a 390 px phone, with a mocked
forecast that includes a frosty night. A cold day read "−1–9 °C"
(really "-1–9"): a hyphen minus next to an en-dash range, easy to
misread as 1 to 9. Every row was the same grey text, so the days were
hard to scan.
Changed: forecast temperatures use a real minus and words, "−1 to 9
°C", and each day's weather word ("Partly cloudy", "Rain") is in bold
dark text before the details. The forecast e2e test checks the new
wording and the bold word. Service worker cache `waypoints-v90`. All
tests pass: 64 unit, 68 e2e. Budget used: 0 searches, 0 fetches.
For the owner: nothing to decide. Noticed for later: on phones "Share
with partners" wraps onto two lines in the trip's track buttons.

## 2026-11-29 — research

Looked at: sleeping bag ratings against the weather. REI, NEMO and
Western Mountaineering all say to choose a bag rated below the lowest
temperature you expect, and to aim a little lower; Sea to Summit
stresses that ratings are guidelines, not guarantees. I found no app
that checks this. Budget used: 1 search, 0 fetches.
Changed: once a planned trip's forecast has loaded, its planning card
adds a "Sleep:" line comparing the packed sleep system's temperature
rating with the coldest forecast night: "comfortably below" (3 °C or
more to spare), "just below — aim a little lower if you sleep cold", or
"above — bring a warmer bag or extra layers". With several rated items,
the one rated coldest decides. The rating is read from the gear's
free-text "Temp rating" (°C, or °F when it says F).
`TrackCore.tempRatingC` has a unit test; the forecast e2e test checks
two ratings. Service worker cache `waypoints-v89`. All tests pass:
64 unit, 68 e2e.
For the owner: the 3 °C margin is my choice; the sources only say
"a little lower".

## 2026-11-28 — polish

Looked at: Settings on desktop, the track editor on a phone, and the
pop-up message with an action button (Undo, Set a date) that several
recent features use. On a 390 px phone the message was a narrow
195 px block, three lines of centred text with the action as an
underlined word squeezed underneath. Cause: it is centred with
left: 50%, which held its width to half the screen, so its 90 % limit
never applied.
Changed: the message sizes to its text, up to the screen width minus
32 px (420 px at most). With an action, the text sits on the left and
the action is a small outlined button on the right; plain messages
stay centred. CSS only. Service worker cache `waypoints-v88`. All tests
pass: 63 unit, 68 e2e. Budget used: 0 searches, 0 fetches.
For the owner: nothing to decide.

## 2026-11-27 — research (owner asked for 3 research days: C of 3)

Looked at: trip recaps. Trailfold's recap shows time alongside
distance and climb, and AlpineQuest separates moving time from total
time. A trip page here showed tracks, km and metres climbed, but not
how long you were out. Budget used: 1 search, 0 fetches.
Changed: a trip with walked hikes gets a "Time out" stat card, e.g.
"4 h 10": the hikes' total time, stops included (the app keeps total
time, not moving time; the card's tooltip says so). Planned routes
don't count, and the card is hidden when no hike has a time. On phones
the stat cards now make a neat 3×2 grid. The trips e2e tests check it
on a walked trip and that a planned trip has none. Service worker cache
`waypoints-v87`. All tests pass: 63 unit, 68 e2e.
For the owner: moving time (without stops) would need the GPS points'
timestamps kept per hike; say if you'd like that later.

## 2026-11-27 — research (owner asked for 3 research days: B of 3)

Looked at: reusing a past trip. Packr lets you duplicate a previous
trip to reuse its packing list; Packstack treats a trip and its pack as
one thing, and travel planners (TripIt, Travefy, WeTravel) copy trips
too. Here the only way was to rebuild the gear list by hand or through
a loadout. Budget used: 1 search, 0 fetches.
Changed: a completed trip has a "Plan again" button. It makes a new
planned trip with the same name, notes, gear list, colour, daily
distance and planned routes, but not the walked tracks, photos, date or
packing ticks, opens it, and offers "Set a date" in the message. On
phones the trip buttons stay a tidy 2×2 block. New e2e test. Service
worker cache `waypoints-v86`. All tests pass: 63 unit, 68 e2e.
For the owner: nothing to decide.

## 2026-11-27 — research (owner asked for 3 research days: A of 3)

Looked at: year-on-year stats. HiiKER's public stats pages list hikes,
distance, climb and time per year, and their current-year rows are
"so far", which makes a straight comparison with last year misleading.
Budget used: 1 search, 0 fetches.
Changed: the map's Year in review adds a line against the year before,
e.g. "vs 2025 by 27 Nov: +4.6 km · −200 m up · +1 walk". For the year
we're in, both years count only up to today's date; a past year is set
against the whole year before. No line when the year before has no
walks. `TrackCore.yearCompare` has a unit test; the map overview e2e
test checks the line. Service worker cache `waypoints-v85`. All tests
pass: 63 unit, 67 e2e.
For the owner: nothing to decide.

## 2026-11-27 — polish (owner asked for 4 more polish days: 4 of 4)

Looked at: the "Get started" checklist on the map sidebar (desktop and
phone). Finished steps were struck through, which made them hard to
read and look cancelled rather than done, and the heading didn't say
how far along you were.
Changed: finished steps keep their green tick and turn grey, without
the strike-through, and the heading reads "Get started · 2 of 3 done",
counting only the steps that apply (the sign-in step only where sync is
set up). The getting-started e2e test checks the count and that done
steps aren't struck through. Service worker cache `waypoints-v84`. All
tests pass: 62 unit, 67 e2e. Budget used: 0 searches, 0 fetches.
For the owner: nothing to decide.

## 2026-11-27 — polish (owner asked for 4 more polish days: 3 of 4)

Looked at: the Trips page with a trip planned far ahead. The countdown
card said "1,316 days to go", which is hard to picture, while the other
planned-trip cards already say "In 4 years".
Changed: the countdown uses the same steps as those labels: days up to
60, then months (under 18), then years, e.g. "7 months to go" or "4
years to go". Hovering shows the exact number of days. The unit's two
lines are balanced ("months / to go") in the narrow box. The trips e2e
test checks 30 days, 200 days and 1,316 days. Service worker cache
`waypoints-v83`. All tests pass: 62 unit, 67 e2e. Budget used:
0 searches, 0 fetches.
For the owner: nothing to decide.

## 2026-11-27 — polish (owner asked for 4 more polish days: 2 of 4)

Looked at: packing mode on a 390 px phone. The progress bar's track
was so pale it was nearly invisible at "0 of 4 packed", and finishing
looked the same as any other step: the text just said "All 4 items
packed".
Changed: the bar is a little thicker (8 px) on a visible track. When
the last item is ticked, the text turns green with a ✓ and the full
bar gives one soft glow; unticking an item takes it back. The glow is
skipped with reduced motion. The packing e2e test ticks everything,
checks the finished state, and unticks again. Service worker cache
`waypoints-v82`. All tests pass: 62 unit, 67 e2e. Budget used:
0 searches, 0 fetches.
For the owner: nothing to decide.

## 2026-11-27 — polish (owner asked for 4 more polish days: 1 of 4)

Looked at: phone (390 px) and desktop (1280 px) screenshots of the map
sidebar with hikes, the Gear Room's Shelves view, packing mode and the
photos section, to pick this run's four fixes. On phones the Shelves
labels broke inside the weight ("1 owned · 1.2 / kg", "400 / g"). On
desktop the shelves ran the whole window while the List/Shelves switch
above them stopped at the list's 820 px column.
Changed: on phones each label is two tidy lines ("1 owned" / "1.2 kg");
on desktop it stays on one line and never breaks inside the weight. The
shelves scene now uses the same 820 px column as the list view. Service
worker cache `waypoints-v81`. All tests pass: 62 unit, 67 e2e. Budget
used: 0 searches, 0 fetches.
For the owner: nothing to decide.

## 2026-11-27 — polish (owner asked for 4 polish days: 4 of 4)

Looked at: the two dialogs that list your gear to tick (a trip's "Edit
gear" and "New loadout") on a 390 px phone. In "New loadout" the search
box ran past the list's right edge: the dialog's general rule for form
inputs (full width) beat the search box's own width, leaving its side
margins hanging out. In both, the category headers were heavy khaki
bars.
Changed: the search box keeps its own width in both dialogs, and the
category headers use the light page tone with a thin line above and
below. CSS only. Service worker cache `waypoints-v80`. All tests pass:
62 unit, 67 e2e. Budget used: 0 searches, 0 fetches.
For the owner: nothing to decide.

## 2026-11-27 — polish (owner asked for 4 polish days: 3 of 4)

Looked at: the new/edit trip dialog's "Tracks in this trip" list. Each
row has a checkbox and a bare "×", which reads like "take it off this
trip" but deleted the track from the whole app (every trip, the map and
the totals) at once, with no way back. Testing an Undo also showed that
every toast sat behind open dialogs (layer 950 against 1000), so a
message shown from inside a dialog couldn't be seen or tapped.
Changed: the × now says what it does ("Delete Ridge walk from the app";
tooltip "Delete this track from the app (all trips)"), and deleting
shows "Deleted “Ridge walk” from the app." with Undo for 8 s, which
puts the track back in its place, in every trip it was in, and ticked
again if it was ticked. Toasts now show above dialogs. New e2e test.
Service worker cache `waypoints-v79`. All tests pass: 62 unit, 67 e2e.
Budget used: 0 searches, 0 fetches.
For the owner: nothing to decide.

## 2026-11-27 — polish (owner asked for 4 polish days: 2 of 4)

Looked at: the "Import activities" dialog on a 390 px phone. Its three
how-to sections ("Getting your whole Strava history" and so on) were
heavy khaki bars with the browser's small ▶ markers, unlike every other
expandable section in the app.
Changed: they are now light cards with a thin border and the same
turning chevron as "More details" in the gear form; the title turns
orange on hover. The chevron turns without animation when reduced
motion is on. CSS only. Service worker cache `waypoints-v78`. All tests
pass: 62 unit, 66 e2e. Budget used: 0 searches, 0 fetches.
For the owner: nothing to decide.

## 2026-11-27 — polish (owner asked for 4 polish days: 1 of 4)

Looked at: phone (390 px) and desktop (1280 px) screenshots of the map,
a trip page, the new-trip dialog and the import dialog, to pick this
run's four fixes. On desktop a trip page ran the full window width, so
gear rows had the item name at one edge and its weight 1,200 px away,
and the profile was a thin strip.
Changed: on wide screens a trip page reads in a 1,000 px column: stats,
tracks, gear, photos and the rest stop at the same right edge, and the
header's buttons end there too (its divider line still spans the
window). Phones are unchanged. CSS only. Service worker cache
`waypoints-v77`. All tests pass: 62 unit, 66 e2e. Budget used:
0 searches, 0 fetches.
For the owner: nothing to decide.

## 2026-11-27 — research

Looked at: how planners show steep ground on an elevation profile.
AllTrails shades its profile by grade (from 6 %, red from 11 %),
Footpath and PeakVisor colour slopes along the route, and Plotaroute
marks the steepest part of a selection. Budget used: 1 search,
0 fetches.
Changed: every elevation profile (trip pages, route planner) now shades
the steepest half-kilometre of climbing with a soft orange band and its
grade ("14 %"), when it's 6 % or more. It's the same climb the line
above already names ("Steepest climb 14 % at km 2.3"), and it's added
to the profile's screen-reader label. Gentler walks show no band. The
trips e2e tests check the band matches the text, and that a 5 % route
gets none. Service worker cache `waypoints-v76`. All tests pass:
62 unit, 66 e2e.
For the owner: the 6 % threshold follows AllTrails' first warning
colour; say if you'd like it higher.

## 2026-11-26 — polish (owner asked for 4 polish days: 4 of 4)

Looked at: the "Add gear" catalog dialog while it loads. Its list area
showed only the word "Loading…" until results arrived, so the dialog
jumped in height when they did.
Changed: while a new list loads (opening the dialog, searching, or
changing a filter), four placeholder rows shaped like results (a square
for the photo, two bars for name and details) fill the list, with the
same soft sheen as the trip forecast's placeholders. They fade in after
0.15 s so quick answers don't flash, and with reduced motion they are
still bars with no sheen or fade. The catalog e2e test holds one answer
back to check the rows and that results replace them. Service worker
cache `waypoints-v75`. All tests pass: 62 unit, 66 e2e. Budget used:
0 searches, 0 fetches.
For the owner: nothing to decide.

## 2026-11-26 — polish (owner asked for 4 polish days: 3 of 4)

Looked at: empty sections on the Trips page and in the Gear Room
("Nothing planned yet", "No completed trips yet", "No loadouts yet") on
phone and desktop. Each took about 170 px, with the large drawing
centred mid-page and an empty card grid's padding above it, which on
desktop read as a hole in the page.
Changed: an empty section is now a compact dashed placeholder (smaller
drawing, same text) on the cards' left edge and capped at 820 px; the
empty grid above it takes no space. Whole-page empty states keep their
large drawing. CSS only. Service worker cache `waypoints-v74`. All
tests pass: 62 unit, 66 e2e. Budget used: 0 searches, 0 fetches.
For the owner: nothing to decide.

## 2026-11-26 — polish (owner asked for 4 polish days: 2 of 4)

Looked at: the route planner on a 390 px phone before any route is
drawn. Between the "Follow trails / Straight line" toggle and "Route
name" sat 54 px of nothing: an empty stats line kept 16 px tall, an
empty error line, and a gap for each. The map hint ("Tap the map to set
the start…") was also half hidden behind the two-line map credits.
Changed: with no route, the empty stats and error lines take no space,
so the name field follows the toggle. The stats line stays in place so
screen readers still announce it once a route appears. On phones the
hint sits above the map credits. CSS only. Service worker cache
`waypoints-v73`. All tests pass: 62 unit, 66 e2e. Budget used:
0 searches, 0 fetches.
For the owner: nothing to decide.

## 2026-11-26 — polish (owner asked for 4 polish days: 1 of 4)

Looked at: phone (390 px) and desktop (1280 px) screenshots of the Gear
Room, the add-gear catalog, the route planner and the Trips page, to
pick this run's four fixes. The gear breakdown card (donut and legend)
was the only khaki-grey card among white ones, and on desktop it ran
the full page width, its legend numbers far from their names and its
menu at the far right.
Changed: the breakdown card is white like the other cards, with the
same 12 px corners. On desktop it is capped at the width of the weight
list above it (820 px), the legend at 420 px, and the heading's menu
ends where the card does. The donut colours are unchanged. CSS only.
Service worker cache `waypoints-v72`. All tests pass: 62 unit, 66 e2e.
Budget used: 0 searches, 0 fetches.
For the owner: nothing to decide.

## 2026-11-26 — research

Looked at: how packing-list apps share a list. PackList shares its
checklist as text, GearsLib offers text or a long image, Packu shares
an image with weights, and PackLight and Packstack share a link or CSV.
None of the listings clearly show plain text with weights. Budget used:
1 search, 0 fetches.
Changed: a trip's gear section has a "Copy list" button. It shares
(through the phone's share sheet) or copies the trip's gear as plain
text: the trip and date, total/base/worn/consumable weights, then each
category with "☑" for packed and "☐" for not yet, plus quantities and
weights. "Trip plan" and "Copy list" now share one small helper. On
phones the loadout menu gets its own row and Pack, Copy list and Edit
gear share the next one evenly. The packing e2e test checks the copied
text. Service worker cache `waypoints-v71`. All tests pass: 62 unit,
66 e2e.
For the owner: nothing to decide.

## 2026-11-25 — polish (owner asked for more polish days: 3 of 3)

Looked at: the Account card on Settings, signed out and signed in. Its
lines are filled in by script inside a plain wrapper, so the card's
spacing didn't reach them: the "Sign in" button touched the text above,
and when signed in the email, sync status and "Sign out" were crammed
together.
Changed: the account lines now have the same 10 px spacing as the other
Settings cards, and an empty sync-status line takes no space. CSS only.
Service worker cache `waypoints-v70`. All tests pass: 62 unit, 66 e2e.
Budget used: 0 searches, 0 fetches.
For the owner: nothing to decide.

## 2026-11-25 — polish (owner asked for more polish days: 2 of 3)

Looked at: the gear form on a 390 px phone. The Name field was meant to
be twice as wide as Category, but on phones it came out narrower, so a
name like "Copper Spur" barely fit: the phone rule gave Category a
140 px starting width while Name started from nothing.
Changed: on phones the item name (and "Product name" in the add-to-
catalog form) gets a full row, with Category on the next row. The
"twice as wide" setting moved from an inline style into a CSS class so
the phone rule can apply. Desktop is unchanged. Service worker cache
`waypoints-v69`. All tests pass: 62 unit, 66 e2e. Budget used:
0 searches, 0 fetches.
For the owner: nothing to decide.

## 2026-11-25 — polish (owner asked for more polish days: 1 of 3)

Looked at: phone screenshots (390 and 320 px) of the map, Settings, a
trip page and the gear form, to pick this run's fixes. On a trip page
the action buttons wrapped right-aligned and ragged; on a planned trip
"Edit" was left alone on its own row.
Changed: on phones the trip actions sit in their own block under the
title, in two equal columns: a planned trip gets a 2×2 block (Trip plan,
Share image, View on map, Edit), and a completed trip has two buttons
and then Edit across the full width. Desktop is unchanged. CSS only.
Service worker cache `waypoints-v68`. All tests pass: 62 unit, 66 e2e.
Budget used: 0 searches, 0 fetches.
For the owner: nothing to decide.

## 2026-11-25 — polish (owner asked for 4 polish days: 4 of 4)

Looked at: the Trips page header on phones (390 and 320 px). "Import
activities" and "+ New trip" were stacked in a column, each at its own
width, which looked unfinished next to the full-width cards below.
Changed: on phones the two buttons sit side by side under the title as
an equal-width pair (each 40 px or taller to tap), with the main action
"Import activities" on the right, as on desktop. Desktop is unchanged.
CSS only. Service worker cache `waypoints-v67`. All tests pass: 62 unit,
66 e2e. Budget used: 0 searches, 0 fetches.
For the owner: nothing to decide.

## 2026-11-25 — polish (owner asked for 4 polish days: 3 of 4)

Looked at: where blocks start on a 390 px phone on the Trips page and in
the Gear Room. Stat cards, the next-trip card and the completed-trips
timeline started 12 px from the edge, but section labels ("Also
planned", "Completed trips") and card grids (planned trips, gear on a
shelf, loadouts) started at 24 px, so the page had two left edges.
Changed: on phones, section labels and card grids use the same 12 px
sides. Page titles keep their wider inset. Desktop is unchanged. CSS
only. Service worker cache `waypoints-v66`. All tests pass: 62 unit,
66 e2e. Budget used: 0 searches, 0 fetches.
For the owner: nothing to decide.

## 2026-11-25 — polish (owner asked for 4 polish days: 2 of 4)

Looked at: the Gear Room's shelf view (All items or a category) on a
390 px phone. The toolbar wrapped by itself: the search box squeezed
next to the title, the two menus at different widths, and "+ Add item"
alone on a third row.
Changed: on phones the toolbar now has three tidy rows: Garage, the
title and "+ Add item" on the first; a full-width search on the second;
the status and sort menus side by side, equal width, on the third.
Desktop is unchanged. CSS only. Service worker cache `waypoints-v65`.
All tests pass: 62 unit, 66 e2e. Budget used: 0 searches, 0 fetches.
For the owner: nothing to decide.

## 2026-11-25 — polish (owner asked for 4 polish days: 1 of 4)

Looked at: phone screenshots (390 px) of the Gear Room, Trips and
Settings pages, to pick four small fixes for this run.
Changed: gear cards said "Used on 2 trips · last 2026-05-01", the only
place in the app showing a raw date. They now say "last 1 May 2026", like
the trip pages. The "Most used" e2e test checks the line. Service worker
cache `waypoints-v64`. All tests pass: 62 unit, 66 e2e. Budget used:
0 searches, 0 fetches.
For the owner: nothing to decide.

## 2026-11-25 — polish

Looked at: a phone screenshot (390 px) of a planned trip's gear section.
After the last few research days it had four plain grey paragraphs in a
row (big three, base weight, food, water), which read as a wall of text.
Changed: those lines now sit together in one light card, separated by
thin lines, each starting with a bold lead-in ("Big three:", "Base
weight:", "Food for 2 days:", "Water:"). The wording is unchanged. The
card hides itself when none of the lines apply. Nothing moves, so there
is no motion to reduce. Service worker cache `waypoints-v63`. All tests
pass: 62 unit, 66 e2e. Budget used: 0 searches, 0 fetches.
For the owner: nothing to decide.

## 2026-11-24 — research (owner asked for 3 more research days: F of 3)

Looked at: how hikers track pack weight across trips. Base weight is the
number they compare, because it stays about the same whatever the trip
length. A common habit is to start from the gear list of the latest
similar trip. I found no app documenting such a comparison. Budget used:
1 search, 0 fetches.
Changed: a trip's gear shows "Base weight: 370 g lighter than on Old loop
(1 May 2029)." (or heavier, or "about the same as" within 50 g),
against the latest completed trip before it that has gear. It is hidden
when there's nothing to compare with. The packing e2e test checks it.
Service worker cache `waypoints-v62`. All tests pass: 62 unit, 66 e2e.
For the owner: it compares with the latest trip, whatever the season; a
winter trip will usually come out heavier than a summer one.

## 2026-11-24 — research (owner asked for 3 more research days: E of 3)

Looked at: reversing a planned route. komoot lets you reverse a route's
waypoints, and users note that you should check the route after doing so.
Budget used: 0 searches (from D's search), 0 fetches.
Changed: the route planner has a "Reverse" button on the map. It puts
the points in the opposite order and keeps how each leg was drawn (on
trails or a straight line), so the same path is fetched the other way.
The distance, climb, profile and difficulty update to match. Undo puts
it back. The route planner e2e test checks the points, the modes and
Undo. Service worker cache `waypoints-v61`. All tests pass: 62 unit,
66 e2e.
For the owner: nothing to decide.

## 2026-11-24 — research (owner asked for 3 more research days: D of 3)

Looked at: what route planners show while you draw. komoot's planner
shows distance, time and difficulty under the profile as the route
changes, and lets you reverse a route. Budget used: 1 search, 0 fetches.
Changed: the route planner's line under the map now ends with the same
difficulty label (Easy, Moderate, Hard, Strenuous) the trip page gives a
planned route, updating as you add, move or undo points. The route
planner e2e test checks it. Service worker cache `waypoints-v60`. All
tests pass: 62 unit, 66 e2e.
For the owner: nothing to decide.

## 2026-11-24 — research (owner asked for 3 research days: C of 3)

Looked at: gear-closet apps. HikerKit shows a usage rate per item, and
OutPack and PackTrack count how often each item was packed. Here the
gear cards already say "Used on N trips · last …", but there was no way
to see the most- and least-used gear together. Budget used: 1 search,
0 fetches.
Changed: the Gear Room's sort menu has "Sort: Most used", ordered by the
number of completed trips each item went on. Gear that was never used
comes last, so the end of the list shows what might not need keeping.
Planned trips don't count. New e2e test. Service worker cache
`waypoints-v59`. All tests pass: 62 unit, 66 e2e.
For the owner: nothing to decide.

## 2026-11-24 — research (owner asked for 3 research days: B of 3)

Looked at: how route planners finish a route. Gaia GPS, AllTrails,
HiiKER, Footpath and Apple Maps each have both "back to start" (one more
leg to the start) and "out and back" (the same way back). This planner
had only "Back to start". Budget used: 1 search, 0 fetches.
Changed: the route planner has an "Out and back" button on the map. It
adds the points in reverse, so the route goes back the same way, and
draws each leg back the way it went out (on trails or a straight line).
Undo takes it back off. It is disabled when the route already ends at
the start. The route planner e2e test checks the points and the modes.
Service worker cache `waypoints-v58`. All tests pass: 62 unit, 65 e2e.
For the owner: nothing to decide.

## 2026-11-24 — research (owner asked for 3 research days: A of 3)

Looked at: pack-planning apps (Packstack, OutPack, TrailBound, HikerKit,
PackTrack). They all split base, worn and consumable weight, which this
app already does; the other number lightweight hikers watch is the "big
three" (pack, shelter, sleep system), usually the heaviest part of the
base weight. Budget used: 1 search, 0 fetches.
Changed: a trip's gear shows a line like "Big three: 3.1 kg (pack 1.2 kg
· shelter 1.2 kg · sleep system 640 g) — usually the first place to save
weight." It counts the Backpack, Shelter and Sleep system categories and
is hidden when the trip has none of them. The packing e2e test checks
it. Service worker cache `waypoints-v57`. All tests pass: 62 unit,
65 e2e.
For the owner: nothing to decide.

## 2026-11-24 — polish

Looked at: phone screenshots (390 px) of a loadout page and a trip page,
measuring where each block starts and ends.
Changed: on a loadout page the breakdown card was indented twice (its
section's padding plus its own margin), so on phones it ran 36–354 px
while the stat cards above ran 12–378 px. The card no longer adds its own
margin inside a section, and on phones the sections use the same 12 px
sides as the stat cards. Trip pages share those sections, so their
daylight line, weather and track cards now line up with the stats too.
Desktop is unchanged apart from the loadout card matching its section.
Service worker cache `waypoints-v56`. All tests pass: 62 unit, 65 e2e.
Budget used: 0 searches, 0 fetches.
For the owner: nothing to decide.

## 2026-11-23 — research (owner asked for several research days: C of 3)

Looked at: multi-day stage planners. HiiKER, AllTrails Peak, komoot and
Bikemap all split a route into days and show each stage against the
elevation profile. Budget used: 1 search, 0 fetches.
Changed: when a planned trip is split into days, the planned route's
elevation profile on the trip page has a dashed line and a "Day 2",
"Day 3"... label where each day starts (also read out in the profile's
screen-reader label). The marks update as you change the daily distance
and go away when you clear it. They don't animate. The trips e2e test
checks the marks and the label. Service worker cache `waypoints-v55`.
All tests pass: 62 unit, 65 e2e.
For the owner: nothing to decide.

## 2026-11-23 — research (owner asked for several research days: B of 3)

Looked at: how much to drink by temperature. Trail Hiking Australia's
table gives about 0.35–0.5 L an hour of moderate walking at 15–25 °C,
0.45–0.65 L at 25–30 °C and more above that (double above about 32 °C);
REI's baseline is ½ L an hour. Budget used: 1 search, 0 fetches.
Changed: when a planned trip's forecast has loaded, the water line uses
the forecast high: 0.4 L an hour below 15 °C, 0.5 L to 25 °C, 0.65 L to
30 °C and 0.8 L above, and says which high it used, e.g. "(4 h 35 min of
walking, forecast high 28 °C)". Without a forecast it stays at ½ L an
hour as before. `TrackCore.waterLitresPerHour` has a unit test; the
weather e2e test checks the line. Service worker cache `waypoints-v54`.
All tests pass: 62 unit, 65 e2e.
For the owner: the rates are rough planning numbers, not medical advice;
the "up to" figure for heat or hard climbs is unchanged.

## 2026-11-23 — research (owner asked for several research days: A of 3)

Looked at: turnaround and start-time planning. Calculators (Trail
Hiking Australia) and WTA advice work back from sunset: the latest start
is the target finish minus the total time out, padded for breaks, with a
target finish about an hour before sunset. Budget used: 1 search, 0
fetches.
Changed: on a planned trip with a route, the daylight line adds the
latest start, e.g. "Day 1 is about 4 h 28 min with breaks: start by
1:55 PM to finish an hour before sunset." It uses the walking time already
shown (fitted to your pace) plus 10 minutes of breaks an hour, for the
whole route or the first day of a split trip. When it doesn't fit between
sunrise and sunset, it says so and suggests splitting into days.
`TrackCore.latestStart` has a unit test; the trips e2e test checks the
sentence. Service worker cache `waypoints-v53`. All tests pass: 61 unit,
65 e2e.
For the owner: times are in the device's time zone, as for sunrise and
sunset.

## 2026-11-23 — research

Looked at: water planning. NOLS and REI suggest about ½ L an hour of
moderate walking, rising to about 1 L an hour in heat or on hard climbs.
Trail Estimator works out water for a route, FarOut shows the distance to
the next water source, and HIIKER marks refill points. Budget used: 2
searches, 0 fetches.
Changed: planned trips with a planned route show a water line under the
food estimate, e.g. "Water: about 2.5 L on the longest day (4 h 35 min
of walking) — up to 4.5 L in heat or on hard climbs. Plan where to
refill." It uses the walking time already shown (fitted to your pace),
rounded to the half litre. It covers the whole route, or the longest day
when the trip is split into days. "Plan where to refill" is added for
multi-day trips and walks over 4 hours. Nothing new is saved. The days e2e
test checks both forms. Service worker cache `waypoints-v52`. All tests
pass: 60 unit, 65 e2e.
For the owner: these are rough planning numbers. The trip's forecast
could raise the figure on hot days, if you'd like that.

## 2026-11-22 — polish

Looked at: phone screenshots of the Gear Room and a loadout page. With no
prices entered, the Gear Room's "Total value" tile said "0", which reads
as if the gear were worth nothing, while other empty stats (metres
climbed) show "—".
Changed: the tile shows "—" until an item has a price, with a hover hint
on how to add one ("More details" in the gear form). Once prices exist it
shows the sum as before, with a hover note like "2 of 4 owned items have
a price". New e2e test. Service worker cache `waypoints-v51`. All tests
pass: 60 unit, 65 e2e.
Noticed for later: on phones the breakdown panel on a loadout page is
narrower than the rest of the page.
For the owner: nothing new. The category-colour question in backlog.md is
still open.

## 2026-11-21 — research

Looked at: gear apps that put a value on use. HikerKit (statistics with
cost per use and trip value), PackTrack (cost per adventure), Kit Book
(lifetime cost net of resale), and Packstack, Hikt and OutPack
(gear closet, weights, packing lists). Budget used: 2 searches, 0 fetches.
Changed: Gear Room cards show what each completed trip has cost so far,
e.g. "€100 per trip so far" for a €300 shell used on 3 completed trips.
It falls as the gear gets used. It's shown only when the item has a price
and has been on at least one completed trip, and planned trips don't
count. It uses the item's currency and the existing money format, and
nothing new is saved. New e2e test. Service worker cache `waypoints-v50`.
All tests pass: 60 unit, 64 e2e.
For the owner: nothing new. The category-colour question in backlog.md is
still open.

## 2026-11-20 — polish

Looked at: keyboard focus across the app's controls, following last
week's card focus rings. Buttons, segmented toggles, links and inputs
already shared one green ring. Select menus outside forms (breakdown
metric, "Apply a loadout…", gear status filter and sort, year picker) got
the browser's own dark ring instead, and so did textareas outside forms.
Changed: select menus and textareas get the same 2 px ring as everything
else. Form fields keep their own focus style (thin brass outline and
border), because their rule is more specific. CSS only. New e2e test
compares the select's ring with a button's and checks a form field keeps
its own. Service worker cache `waypoints-v49`. All tests pass: 60 unit,
63 e2e.
For the owner: nothing new. The category-colour question in backlog.md is
still open.

## 2026-11-19 — research

Looked at: gear-wear reminders. Strava emails when shoes pass a distance
you set, and keeps reminding until they're retired. Garmin Connect
notifies at a "max distance" you choose. The app already tracks walked
km against each item's lifespan (the wear meter on Gear Room cards), but
said nothing where it matters: when packing that gear for the next trip.
Budget used: 2 searches, 0 fetches.
Changed: on a planned trip, gear at 90 % or more of its lifespan gets a
"Replace soon" badge, and gear past it gets "Worn out", both in the gear
list and in packing mode. One line above the list names them ("⚠ Trail
shoes and Poles are at or near the end of the lifespan you set."). Past
trips don't show it. It uses the same wear calculation as the Gear Room,
and nothing new is saved. New e2e test. Service worker cache
`waypoints-v48`. All tests pass: 60 unit, 62 e2e.
For the owner: nothing new. The category-colour question in backlog.md is
still open.

## 2026-11-18 — polish

Looked at: the Settings page on a device with no timed walks. The
"Fit estimates to my own pace" box showed ticked but greyed out, which
read as a setting that was on even though there was no pace to use yet.
Changed: the switch is hidden until there are 3 timed walks to work out a
pace from. Before that, the card only explains the standard rule and
what's needed. Once a pace exists, the switch appears and works as
before. The pace e2e test now checks that the switch is hidden, then
shown. Service worker cache `waypoints-v47`. All tests pass: 60 unit,
61 e2e.
For the owner: nothing new. The category-colour question in backlog.md is
still open.

## 2026-11-17 — research

Synced: main had a new commit from another session (GR progress counts
only real GR sections). It fast-forwarded with no conflicts.
Looked at: SummitLynx (a hiking diary with entries, photos and comments,
badges, statistics) and "on this day" memory features. A journaling app
(Day One) has one, hikers ask for "one year ago today" in their apps, and
none of the hiking apps I found offers it. Budget used: 2 searches, 0
fetches.
Changed: the Trips page shows a small memory card when a completed trip
happened in the same week (±3 days) of an earlier year, e.g. "1 year ago
this week: Bergsee loop, Sat 15 Nov 2025 · 11.4 km". It says "today" on
the exact day, and the most recent year wins. Tapping it opens the trip.
Nothing shows when there's no match, and nothing new is saved.
`TrackCore.onThisDay` has a unit test, plus a new e2e test. Service worker
cache `waypoints-v46`. All tests pass: 60 unit, 61 e2e.
For the owner: nothing new. The category-colour question in backlog.md is
still open.

## 2026-11-16 — polish

Looked at: the Gear Room's "All items" list on a phone. Status badges read
"active", "retired" and "wishlist" in lower case, unlike the trip badges
("Planned", "Completed"). Retired gear and wishlist items looked exactly
like gear in use.
Changed: gear status badges are capitalised ("Active", "Retired",
"Wishlist"). This is display only; the saved value is unchanged. Retired
cards get a softer background with lighter name and weight. The tone
was picked to keep 4.7:1 contrast; my first try at 3.2:1 was too faint.
Wishlist cards are drawn with a dashed border and no fill. Cards now carry
their status as a class (`is-retired` etc.). New e2e test. Service worker
cache `waypoints-v44`. All tests pass: 57 unit, 60 e2e.
For the owner: nothing new. The category-colour question in backlog.md is
still open.

## 2026-11-15 — research

Looked at: Cairn (trail-safety app: a trip plan with where, what and when
you'll be back, sent to emergency contacts, alerts if you're overdue, live
location) and trip-plan guidance from park services and trail groups
(route with a map, distance, climb, time, return time with a buffer, and
when your contact should call for help). Budget used: 2 searches, 0
fetches.
Changed: planned trips with a route get a "Trip plan" button. It shares
(or copies) a plain-text plan to leave with someone at home: the trip name
and date, the route with distance, climb and walking time (fitted to your
pace), the start as an OpenStreetMap link, each day when the trip is split
into days, and the notes. It ends with blanks to fill in: who's going,
when you'll be back, and when to call for help. Nothing new is saved or
sent anywhere by the app. Overdue alerts and live tracking would need a
server, so they're left out. The trip page's buttons now wrap neatly on
phones. New e2e test reads the copied plan. Service worker cache
`waypoints-v43`. All tests pass: 57 unit, 59 e2e.
For the owner: nothing new. The category-colour question in backlog.md is
still open.

## 2026-11-14 — polish

Looked at: the forecast card on a planned trip page while it loads. It
showed a plain "Loading the forecast…" line, and the card jumped in size
when the forecast arrived.
Changed: while loading, the card shows its heading and two placeholder
rows shaped like forecast lines, with a soft sheen passing over them. They
are announced to screen readers as "Loading the forecast". The sheen loops
(1.2 s) until the forecast arrives, which is longer than the 150–300 ms
guideline for transitions but never blocks input. Reduced motion shows
still bars. The weather e2e test now holds back the mocked forecast to
check the placeholders, then that they are replaced. Service worker cache
`waypoints-v42`. All tests pass: 57 unit, 58 e2e.
For the owner: nothing new. The category-colour question in backlog.md is
still open.

## 2026-11-13 — research

Looked at: Footpath (draw a route with your finger, snapped to trails;
slope colouring; distance and climb at any point along the route;
adjustable speed) and Relive (animated recap videos; photos pinned where
they were taken). Budget used: 2 searches, 0 fetches.
Changed: in the route planner, pointing at the elevation profile (mouse,
touch or the arrow keys) shows that spot as a dot on the map; moving away
removes it. `buildElevationProfile` takes an optional callback with the km
under the cursor. `TrackCore.pointAtKm` finds the spot, scaled to the
profile's length, and has a unit test. The route-planner e2e test checks
the dot. Service worker cache `waypoints-v41`. All tests pass: 57 unit,
58 e2e.
For the owner: nothing new. The category-colour question in backlog.md is
still open.

## 2026-11-12 — polish

Looked at: trip cards and the next-trip card. They act as buttons (open a
trip, reachable by Tab), but only their border colour changed on hover.
There was no press feedback and no clear focus ring for keyboard users.
Changed (CSS only): trip cards, the next-trip card and the full-width row
links lift by 1 px with a soft shadow on hover (pointer devices only), press
in slightly when tapped, and show a green focus ring for keyboard focus.
With reduced motion, only the colour and shadow change, with no movement. New
e2e test (hover lift, focus ring, reduced motion). Service worker cache
`waypoints-v40`. All tests pass: 56 unit, 58 e2e.
For the owner: nothing new. The category-colour question in backlog.md is
still open.

## 2026-11-11 — research

Synced: main had a new commit from another session (GR routes in the
route planner and the overview). The service worker conflicted on both the
cache version and the app's file list. main added `gr-routes`, and my
first resolution dropped the file-list line. The updates e2e test caught
it, and I restored main's list exactly (cache `waypoints-v38`). A second
run then hit an intermittent failure in the backup test: it read the
"isn't a backup" message before the file had been read. The test now waits
for the message. 2 full runs in a row passed (57/57).
Looked at: Locus Map (planner with elevation profile, surfaces and way
types; route line coloured by steepness to avoid steep climbs; share a
route by link) and OsmAnd (split a track by time, distance, or
uphill/downhill/flat; track analysis on the map). Budget used: 2 searches,
0 fetches.
Changed: each hike on a trip page gets a line saying how its distance
splits between climbing, descending and about level ground, e.g. "4.0 km
up · 5.6 km down". It's judged over 100 m stretches, with ±3 % counting as
flat. `TrackCore.gradeBreakdown` has a unit test, plus the trips e2e test.
Service worker cache `waypoints-v39`. All tests pass: 56 unit, 57 e2e.
For the owner: nothing new. The category-colour question in backlog.md is
still open.

## 2026-11-10 — polish

Synced: main had a new commit from another session (show my location on
the map, following until the map is dragged). Only the service worker
cache version conflicted; I set it above both sides. All tests passed on
the merge, which was pushed as its own commit.
Looked at: focusing a trip on the map ("View on map" or a track's popup).
The "Showing … · Show all" chip, the kilometre markers and the high-point
label all popped in at once.
Changed: the chip slides in from the left (200 ms) whenever what's in
focus changes. The markers and the high-point label fade in once (220 ms)
the first time they show for a new focus. The map redraws them on every
pan and zoom, so they don't fade again then. Off under reduced motion. The
map e2e test checks the fade, that panning doesn't replay it, and the chip
animation. Service worker cache `waypoints-v37`. All tests pass: 49 unit,
56 e2e.
For the owner: nothing new. The category-colour question in backlog.md is
still open.

## 2026-11-09 — research

Synced: main had a new commit from another session (Download GPX for
Garmin, whole route or per day). Only the service worker cache version
conflicted; I set it above both sides. All tests passed on the merge,
which was pushed as its own commit.
Looked at: Peakbagger (log ascents, filter peaks by climbed or not,
custom peak lists), Trailforks (trail reports with photos pinned to a
spot) and Wikiloc (waypoints and photos along recorded routes). Budget
used: 2 searches, 0 fetches.
Changed: on the main map, the trip or hike in focus also marks where it
tops out, with a small "▲ 2,412 m" label at its highest point. Walks with
under 30 m between their lowest and highest points get no label. It uses
the track's per-point elevation, or the profile for older tracks
(`TrackCore.highestPoint`, unit test; the map e2e test checks the label).
A small step toward the peak-list idea without needing summit data.
Service worker cache `waypoints-v35`. All tests pass: 49 unit, 55 e2e.
For the owner: nothing new. The category-colour question in backlog.md is
still open.

## 2026-11-08 — polish

Looked at: screenshots (phone) of a trip page, Settings and the map
sidebar. In the Year in review, the summary rounded distance to whole
kilometres ("10 km"), while the line under it and Personal bests showed
"9.6 km" for the same walk. Switching years swapped the text abruptly.
Changed: the year summary shows one decimal under 100 km (e.g. "9.6 km";
larger totals stay short like "1.2k"). Picking another year fades the new
numbers in (200 ms), replayed on each change and off under reduced motion.
The map e2e test checks the decimal and the fade. Service worker cache
`waypoints-v33`. All tests pass: 47 unit, 54 e2e.
For the owner: nothing new. The category-colour question in backlog.md is
still open.

## 2026-11-07 — research

Looked at: Mapy.com (A-to-B and round-trip planning with time, distance
and climb; custom speeds; users asking for a "terrain profile ahead") and
bergfex (tap start and end for distance, climb and time; intermediate
stops; GPX in and out). Most of this the app already has (round trips,
your own pace, GPX). Budget used: 2 searches, 0 fetches.
Changed: kilometre markers, until now only in the route planner, also
show on the main map for the trip or hike in focus (from "View on map" or
a track's popup), once zoomed in as far as the start and finish dots, and
on the shared-route page partners open. They sit in their own map layer
(`trackKmGroup`), so the start/finish dots layer is unchanged. The marker
style is now one shared class (`km-marker`). E2e tests cover the map
(markers only while something is in focus) and the shared page. Service
worker cache `waypoints-v32`. All tests pass: 47 unit, 54 e2e.
For the owner: nothing new. The category-colour question in backlog.md is
still open.

## 2026-11-06 — polish

Looked at: the backlog item "Gear breakdown donut should use the category
colours". I checked the 13 category colours against the chart background
(#DAD7CD): Water 2.7, Electronics 2.6, Hygiene 2.4, Food 2.6 and Other
1.6 are below the 3:1 contrast that chart shapes need. The donut's own
palette was chosen to stay apart for colour-blind viewers. So switching
the donut would make it harder to read, and fixing it properly means
changing the category colours themselves (dots, shelf scene, donut). I
left it as a question for the owner.
Changed instead: in the Gear Room list, opening a category makes its items
fade in and drop into place (200 ms, 30 ms apart). Only the category just
opened animates; other redraws don't replay it. Off under reduced motion.
The Gear Room e2e test checks it. Service worker cache `waypoints-v31`.
All tests pass: 47 unit, 54 e2e.
For the owner: see the colour question in backlog.md.

## 2026-11-05 — research

Synced: main had one new commit from another session (the track editor
keeps an estimated time when trimming older hikes). It merged without
conflicts.
Looked at: HIIKER (multi-day planner with stages showing daily distance
and climb, plus waypoints for campsites, resupply and pick-up points) and
Wanderer (self-hosted trail catalogue with search, filters and custom
lists). Budget used: 2 searches, 0 fetches.
Changed: Completed trips get a search box next to the difficulty chips,
shown once there are 3 or more completed trips. Every word must appear in
the trip's name, notes or one of its hike names, ignoring case and accents.
It works together with the difficulty chips, and the empty message says
what didn't match (e.g. "No trips match “lake week” and have a strenuous
hike yet."). The search box is full width on phones. Extended the
difficulty e2e test. Service worker cache `waypoints-v30` (main had already
used v29). All tests pass: 47 unit, 54 e2e.
For the owner: nothing to decide.

## 2026-11-04 — polish (3 of 3)

Looked at: screenshots of the Gear Room (phone and desktop) and keyboard
focus.
Changed: the category weight bars in the Gear Room grow in from the left
(300 ms, 40 ms apart down the list) when the list is drawn or the Gear
Room is opened. Opening or closing a category re-renders the list without
replaying it. Off under reduced motion. The Gear Room e2e test checks the
stagger and that opening a category doesn't replay it. Service worker cache
`waypoints-v28`. All tests pass: 46 unit, 53 e2e.
Noticed for later (in the backlog): the "Gear breakdown" donut uses
different colours from the category dots above it (Shelter has an orange
dot but a blue slice).
For the owner: nothing to decide.

## 2026-11-04 — polish (2 of 3)

Looked at: closing dialogs. They opened with a fade-and-scale but
vanished at once on closing. Every close function hides its dialog
directly, so the change lives in one place, `onModalClosed`.
Changed: when a dialog closes, the real one is hidden at once as before,
and a copy (no ids or names, inert, no pointer events) fades and shrinks
away for 180 ms, then is removed. Clicks right after closing reach the
page, never the copy. Off under reduced motion. New e2e test.
Also fixed the flaky track-editor test. Switching to the Map tab refreshes
the map layers 50 ms later, which closed a popup the test had opened
within those 50 ms. People can't click that fast, so the test now waits
for the refresh first. 3 full runs in a row passed (53/53). Service worker
cache `waypoints-v27`.
For the owner: nothing to decide.

## 2026-11-04 — polish (owner asked for some polish days: 1 of 3)

Looked at: packing mode. Ticking an item swapped the circle for a tick
with no feedback, and the whole list re-renders on each tap, so a plain
CSS animation would replay on every packed row.
Changed: only the row just ticked plays a short pop on its circle (240 ms)
and a brief sage glow on the row (300 ms). Un-ticking stays quiet. Both are
off under reduced motion. The packing e2e test checks that only the tapped
row animates. Service worker cache `waypoints-v26`.
For the owner: nothing to decide.

## 2026-11-04 — owner request: difficulty on hikes, not trips

The owner asked for the difficulty label only on individual hikes, not on
the whole trip. Changed: the badge moved from trip cards and the trip
header to each track row on the trip page (walked hikes and planned
routes alike, from each one's own distance and climb). The Completed
trips filter now shows trips that contain at least one hike of the chosen
difficulty, with a message like "No trips with a hard hike yet." when none
match. The e2e test was rewritten for this (a trip with an easy and a
strenuous hike shows under both filters). Service worker cache
`waypoints-v25`. All tests pass: 46 unit, 52 e2e.

## 2026-11-04 — research (7 of 7)

Looked at: hike-log apps (HIKE.SH: personal records for longest
distance, biggest climb and longest duration plus streaks; SummitLynx:
badges via a digital hiking passport; APPEAK: summit stamps). Budget used:
1 search, 0 fetches.
Changed: under the year in review on the map, a "Personal bests" list
covers all time: longest walk, biggest climb, longest day out and highest
point, each with the walk it came from (name shown, name and date on
hover). Planned routes don't count. `TrackCore.personalBests` has a unit
test, plus an assertion in the map e2e test. Service worker cache
`waypoints-v24`.
For the owner: nothing to decide. Badges and streaks are possible
follow-ups if you'd like them; they're not in the backlog yet.

## 2026-11-04 — research (6 of 7)

Looked at: Gaia GPS (waypoints with icons, notes and photos for water and
camps; distance to the next water; markers dropped every 1, 10 or 50 miles
to break a route into chunks) and CalTopo (markers listed and searchable
beside the map). Budget used: 1 search, 0 fetches.
Changed: the route planner shows small kilometre markers along the route.
The step is picked to give about 5–12 markers (1, 2, 5, 10, 20 or 50 km),
and none sits right at the end. `TrackCore.kmMarkers` has a unit test; the
route-planner e2e test checks the markers on the map. Service worker cache
`waypoints-v23`.
For the owner: nothing to decide. Water/camp spots along a route stay in
the backlog as a medium idea.

## 2026-11-04 — research (5 of 7)

Looked at: Hiking Project (community difficulty ratings, line colours by
difficulty) and AllTrails / other trail apps (filter trails by Easy,
Moderate, Hard, Strenuous). Budget used: 1 search, 0 fetches.
Changed: trips get a difficulty badge (Easy, Moderate, Hard or
Strenuous) on their cards and on the trip page. It uses effort km, our own
choice of rule: distance plus 1 km per 100 m of climb, with cut-offs at 10,
20 and 30. Once there are 3 or more completed trips, the Completed trips
heading gets filter chips (All / Easy / Moderate / Hard / Strenuous), with
a message like "No hard trips yet." when a level is empty.
`TrackCore.difficulty` has a unit test, plus an e2e test.
For the owner: the cut-offs are a judgement call. Say if trips feel rated
too hard or too easy and I'll shift them.

## 2026-11-04 — research (owner asked for 4 more research days: 4 of 7)

Synced first: main had new commits from other sessions (map lines,
basemaps, layers button, update handling). Only the service worker cache
version conflicted, and I set it above both sides. All tests passed on the
merged code (pushed as its own merge commit).
Looked at: onX Backcountry (route builder with distance, climb and the
hardest sections, but no time estimate based on your own pace) and a
separate paid app that only does pace-based time estimates. Budget used:
1 search, 0 fetches.
Changed: walking-time estimates (planned routes, the planner, multi-day
days) now fit your own pace. It's the median of recorded time ÷ rule
estimate over timed walks of 2 km or more, needs 3 walks, and is kept
between 0.5× and 2×. Settings has a "Walking times" card saying how you
compare ("18 % slower than the rule, breaks included") and a switch back
to the standard rule. `TrackCore.personalPace` has a unit test, plus an
e2e test. Service worker cache `waypoints-v22`.
For the owner: recorded durations include breaks, so estimates come out
as total time out, not moving time. Say if you'd prefer moving time.

## 2026-11-04 — research (3 of 3)

Looked at: FATMAP / Strava routes (FATMAP was shut down by Strava in
October 2024 and folded into Strava) and summit-log apps (yearly
summaries, highest point, busiest months, personal records, progress
toward peak lists). Budget used: 2 searches, 0 fetches.
Changed: the map overview has a "Year in review" line with a year picker
(every year you've walked in, newest first), for example "2 walks on 2 days
· 22 km · 1,490 m up / Longest: Gornergrat ridge, 14.2 km · Highest:
3,104 m on Gornergrat ridge · Busiest month: July". Planned routes don't
count. The numbers come from `TrackCore.yearSummary` (unit test); the
map e2e test checks the line.
Note: the first test run broke the whole page because a new global name
(`MONTHS`) clashed with one in `import.js`. Since all scripts share one
scope, I fixed it by reusing `MONTHS_LONG`, and checked that no other
global names are duplicated. All tests pass: 42 unit, 47 e2e.
For the owner: nothing to decide.

## 2026-11-04 — research (2 of 3)

Looked at: Outdooractive (tour planner with snap-to-path, filters by
length, ascent and duration) and Packstack / PackWizard (gear closet,
reusable kits, calorie planning, lighter-gear suggestions from a catalog).
Budget used: 2 searches, 0 fetches.
Changed: a planned trip's gear section now shows a food estimate, for
example "Food for 2 days: about 1.4–1.8 kg. Packed so far: 1 kg, 400 g
short." It uses the common rule of 700–900 g of food a day, takes the
number of days from the day split (1 day otherwise), and compares it with
the trip's Food items. It says "about right" when the packed food is
within range and "more than you'll likely eat" when it's well over. The
days e2e test checks all three messages.
For the owner: the 700–900 g a day rule is a rough guide for full hiking
days. Say if you'd rather have it in calories, or adjustable.

## 2026-11-04 — research (owner asked for several research days: 1 of 3)

Looked at: Komoot (route planner: one-way or round trip, adjustable pace
for time estimates, multi-day planner, community highlights) and AllTrails
(viewpoints, water sources and campsites along trails; custom routes).
Budget used: 2 searches, 0 fetches.
Changed: the route planner has a "Back to start" button on the map. It adds
one more leg, drawn the current way (trail or straight line), back to the
start point, and can be undone like any other change. It is greyed out until
there are two points, or once the route already ends at its start. Tested in
the route-planner e2e test. Service worker cache bumped to `waypoints-v16`.
For the owner: nothing to decide.

## 2026-11-04 — polish

Looked at: the message bubble at the bottom (toast), which yesterday's
features now use a lot (CSV import with Undo, route sharing, link copied).
It popped in and vanished at once.
Changed: the toast now slides up and fades in (220 ms) and fades out
(180 ms) before hiding. A new message while one is showing or fading
replays the slide and cancels the fade. With reduced motion it only fades
in. New e2e test.
Also fixed a flaky test from yesterday's route sharing: the partner page
drew the route only after a 60 ms delayed fit, so the route line appeared
a moment late and the test sometimes looked too early. The map now sets
its view at once and refits after layout; the test waits for the line.
Tests: 41 unit, 47 e2e, all passing. Service worker cache bumped to
`waypoints-v14`.
For the owner: nothing to decide. The `004_shared_routes.sql` migration
still needs running in Supabase if you haven't yet.

## 2026-11-03 — owner request: build every backlog idea

The owner asked to build all 12 backlog ideas, including the ones that need
new saved fields, Open-Meteo forecasts and a database change. This was well
beyond the usual one-idea budget, done on the owner's instruction, with one
commit per idea. All tests pass: 41 unit, 46 e2e, and the SQL tests
including the new migration.

Polish:
- Pages fade in when switching tabs (map page: fade only).
- Map stat tiles count up for 300 ms when they change on screen.
- Empty states show a small line drawing (peaks, trail, sun) in sage.
- Elevation profiles sweep in from the left the first time they show.

Features:
- Packing mode on a trip: big tap rows and a progress bar. New saved field
  `trip.packedIds`.
- Base / worn / consumable split. New saved field `gear.packRole`, set as
  "Carried as" in the gear form; Food is consumable unless set otherwise.
  The CSV download gains a column for it.
- Terrain summary under each track: steepest climb and descent, top, km
  above a round height.
- Split a planned route into days. New saved field `trip.dailyKm`.
- Import gear from a CSV (this app's own download and common gear-list
  layouts), with Undo.
- Forecast at a planned trip's start from Open-Meteo, within 16 days. Sends
  only the start point rounded to ~1 km and the dates.
- Share a trip as a 1080×1350 image, drawn on the device.
- Share a route with partners by link. They need no account and can leave
  suggestions, optionally pinned to a spot. This adds
  `supabase/migrations/004_shared_routes.sql`.

For the owner:
- Run `004_shared_routes.sql` once in the Supabase SQL Editor before using
  "Share with partners". Until then, sharing shows an error and nothing else
  is affected.
- Open-Meteo replied "daily request limit exceeded" to this cloud machine,
  so the live forecast call was only tested against a mocked answer. Worth a
  quick look on a real trip within 16 days.
- New saved fields (`packedIds`, `packRole`, `dailyKm`) ride along in the
  existing synced JSON, so no schema change is needed for them.

## 2026-11-03 — research (extra run, asked for by the owner)

Looked at: LighterPack (gear lists with weight totals, spreadsheet
import/export, shareable links) and Gaia GPS (multi-day planner with daily
distance goals, weather overlay). Budget used: 2 searches, 0 fetches.
Changed: the Gear Room has a "Download CSV" button. It saves the whole gear
list (wishlist included) as a spreadsheet with these columns: name, category,
brand, model, weight, quantity, status, price, currency, purchase date,
condition and tags. Rows follow the Gear Room's category order. Cells are
quoted properly, and a cell starting with = + - @ gets a leading ' so a
spreadsheet won't run it as a formula. A byte-order mark lets Excel show
accents correctly. New e2e test checks the download. Service worker
cache bumped to `waypoints-v12`.
For the owner: I chose this over the "check off while packing" idea
because that one needs a new saved field on trips, which the bot rules
leave to you. Say if you want that field and I can build it.
Next run should be a polish day.

## 2026-11-03 — research

Looked at: PeakVisor (sunrise/sunset times for a spot, aimed at planning
photo and early starts) and CalTopo (terrain stats, sharing route maps
with partners, viewshed). Budget used: 2 searches, 0 fetches.
Changed: a planned trip's page now shows sunrise, sunset and hours of
daylight at the route's start on the trip's date, for example "Sunrise 05:55 ·
sunset 21:14 · 15 h 19 min of daylight on Sat 18 Jul 2026 at the start".
It is worked out on the device with the standard sunrise equation in
`track-core.js` (`sunTimes`), so no new service is used. It also handles
midnight sun and polar night. Unit tests check it against published
London and Sydney times. The e2e trips test checks the line appears once the
planned trip has a route. Service worker cache bumped to `waypoints-v11`.
For the owner: times use this device's time zone (the line says so). For
a trip in another time zone they will be off by the difference.
Showing the trip location's own local time would need time-zone data
(a library or a lookup service); say if you want that.

## 2026-11-03 — polish

Looked at: how dialogs open (every `.modal-overlay` is shown by switching
`display` from none to flex, so a CSS animation restarts on each open).
Changed: dialogs now open with a short animation. The backdrop fades in
(180 ms) and the panel rises 8 px and scales from 97 % (220 ms). This is CSS
only, in `css/app.css`, so it covers every dialog with no JS changes. With
reduced motion, the panel only fades (120 ms). Closing is still instant, so
input is never blocked. Checked at 390×844 and 1280×900. Unit and e2e tests
pass. Service worker cache bumped to `waypoints-v10`.
For the owner: nothing to decide. A matching close animation would need a
small JS helper, because closing sets display:none at once. That can be
added later if wanted.

## 2026-11-03 — setup

Branch and instructions created. First run is a polish day.
