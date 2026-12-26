// Remember a choice between visits; some browsers don't allow it, and that's fine
function remember(name, value) {
    try {
        if (value === undefined) return localStorage.getItem(name);
        localStorage.setItem(name, value);
    } catch (e) {}
    return null;
}

// ---------- Map and basemaps ----------
var map = L.map('map', {zoomControl: false});

function link(url, text) {
    return '<a href="' + url + '" target="_blank" rel="noopener">' + text + '</a>';
}

var osmCredit = 'Basemap: &copy; ' + link('https://www.openstreetmap.org/copyright', 'OpenStreetMap') + ' contributors';

// A quieter map that follows the light or dark theme, see setTheme()
function esriTiles(name, sharpest) {
    return L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/' + name + '/MapServer/tile/{z}/{y}/{x}', {
        minZoom: 2,
        maxZoom: 20,
        maxNativeZoom: sharpest,
        attribution: 'Basemap: &copy; ' + link('https://www.esri.com', 'Esri') + ', Garmin, USGS, OpenStreetMap contributors'
    });
}
var themeTiles = {
    light: [esriTiles('World_Topo_Map', 19)],
    dark: [esriTiles('Canvas/World_Dark_Gray_Base', 16), esriTiles('Canvas/World_Dark_Gray_Reference', 16)]     // map, labels
};
var themeMap = L.layerGroup();

var openStreetMap = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    minZoom: 2,
    maxZoom: 20,
    maxNativeZoom: 19,
    attribution: osmCredit
});

var esriStreets = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', {
    minZoom: 2,
    maxZoom: 20,
    maxNativeZoom: 19,
    attribution: 'Basemap: &copy; ' + link('https://www.esri.com', 'Esri') + ', HERE, Garmin, USGS, OpenStreetMap contributors'
}).addTo(map);       // the map that opens first

var esriImagery = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
    minZoom: 2,
    maxZoom: 20,
    maxNativeZoom: 19,
    attribution: 'Basemap: &copy; ' + link('https://www.esri.com', 'Esri') + ', Maxar, Earthstar Geographics, GIS User Community'
});

map.attributionControl.setPrefix(false);      // only the map sources; the author is on the About page
L.control.zoom({position: 'topright'}).addTo(map);
L.control.scale({position: 'topleft', maxWidth: 80}).addTo(map);


// ---------- Masjid data ----------
// The photo and website are stored as HTML in the data file, so take the addresses out of it
var masjids = masjidsinwisconsin.features.map(function(feature) {
    var p = feature.properties;
    var image = /src="([^"]+)"/.exec(p.Image);
    var website = /href="([^"]+)"/.exec(p.Prayertime);
    var place = p.Address.split(',').map(function(part) { return part.trim(); });
    var id = p.MasjidName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    var facts = masjidDetails[id] || {};
    return {
        name: p.MasjidName,
        address: p.Address,
        city: place[place.length - 2] + ', ' + place[place.length - 1].slice(0, 2),
        phone: p.Contact,
        photo: image ? image[1] : 'img/Masjid.png',
        drawn: !image,      // no photo yet: show the drawing
        website: website ? website[1] : '',
        id: id,
        since: facts.since || '',
        about: facts.about || '',
        also: facts.also || '',
        jumuah: facts.jumuah || [],
        services: facts.services || [],
        sources: facts.sources || [],
        latlng: L.latLng(feature.geometry.coordinates[1], feature.geometry.coordinates[0])
    };
});
masjids.sort(function(a, b) { return a.name.localeCompare(b.name); });


// ---------- Markers ----------
function pin(size, chosen) {
    return L.divIcon({
        className: 'pin' + (chosen ? ' chosen' : ''),
        html: '<img src="img/Masjid.png" alt="">',
        iconSize: [size, size]
    });
}
var normalPin = pin(42, false);
var chosenPin = pin(56, true);

var markers = L.markerClusterGroup({
    showCoverageOnHover: false,
    maxClusterRadius: 45,
    disableClusteringAtZoom: 13,
    iconCreateFunction: function(cluster) {
        // eight-point star: two squares, one turned by 45 degrees
        return L.divIcon({
            className: 'group',
            html: '<svg viewBox="0 0 54 54" aria-hidden="true">' +
                '<g class="edge"><rect x="9" y="9" width="36" height="36" rx="3"/><rect x="9" y="9" width="36" height="36" rx="3" transform="rotate(45 27 27)"/></g>' +
                '<g class="fill"><rect x="11.5" y="11.5" width="31" height="31" rx="2"/><rect x="11.5" y="11.5" width="31" height="31" rx="2" transform="rotate(45 27 27)"/></g>' +
                '</svg><b>' + cluster.getChildCount() + '</b>',
            iconSize: [54, 54]
        });
    }
});

masjids.forEach(function(masjid) {
    masjid.marker = L.marker(masjid.latlng, {icon: normalPin, alt: masjid.name, title: ''});
    masjid.marker.bindTooltip(masjid.name, {direction: 'top', offset: [0, -20]});
    masjid.marker.on('click', function() { choose(masjid, false); });
    markers.addLayer(masjid.marker);
});
map.addLayer(markers);

function showAll() {
    map.fitBounds(markers.getBounds(), {padding: [30, 30]});
}

L.Control.ShowAll = L.Control.extend({
    onAdd: function() {
        var bar = L.DomUtil.create('div', 'leaflet-bar');
        var button = L.DomUtil.create('a', 'show-all', bar);
        button.href = '#';
        button.title = 'Show all masjids';
        button.setAttribute('role', 'button');
        button.setAttribute('aria-label', 'Show all masjids');
        button.innerHTML = '&#8962;';
        L.DomEvent.disableClickPropagation(bar);
        L.DomEvent.on(button, 'click', function(e) {
            L.DomEvent.preventDefault(e);
            showAll();
        });
        return bar;
    }
});
new L.Control.ShowAll({position: 'topright'}).addTo(map);

// Phones: a button that gives the map the whole screen, and back
var bigMapButton = null;

function setBigMap(on) {
    document.body.classList.toggle('big-map', on);
    bigMapButton.setAttribute('aria-pressed', String(on));
    bigMapButton.title = on ? 'Show the list' : 'Make the map bigger';
    bigMapButton.setAttribute('aria-label', bigMapButton.title);
    map.invalidateSize({pan: false});
}

L.Control.BigMap = L.Control.extend({
    onAdd: function() {
        var bar = L.DomUtil.create('div', 'leaflet-bar big-map-bar');
        bigMapButton = L.DomUtil.create('a', '', bar);
        bigMapButton.href = '#';
        bigMapButton.setAttribute('role', 'button');
        bigMapButton.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7"/></svg>';
        L.DomEvent.disableClickPropagation(bar);
        L.DomEvent.on(bigMapButton, 'click', function(e) {
            L.DomEvent.preventDefault(e);
            setBigMap(!document.body.classList.contains('big-map'));
            if (chosen) map.panTo(chosen.latlng);
        });
        return bar;
    }
});
new L.Control.BigMap({position: 'topleft'}).addTo(map);
setBigMap(false);

L.control.layers({
    'Esri Streets': esriStreets,
    'Light or dark, like the app': themeMap,
    'OpenStreetMap': openStreetMap,
    'Esri Satellite': esriImagery
}, null, {position: 'topright'}).addTo(map);


// ---------- List ----------
var panel = document.querySelector('.pages');   // the part that scrolls
var listView = document.getElementById('list-view');
var list = document.getElementById('list');
var detail = document.getElementById('detail');
var search = document.getElementById('search');
var statusLine = document.getElementById('status');
var near = document.getElementById('near');

// Tabs: the masjid list, the Quran, resources and the author
var tab = 'masjids';
var tabButtons = document.querySelectorAll('.tabs button');

function openTab(name) {
    showTab(name);
    history.replaceState(null, '', '#' + name);
}

function showTab(name) {
    if (tab === 'masjids' && name !== tab && !chosen) listScroll = panel.scrollTop;
    var changed = tab !== name;
    setBigMap(false);
    tab = name;
    document.body.dataset.tab = name;
    tabButtons.forEach(function(button) {
        var open = button.dataset.tab === name;
        button.setAttribute('aria-current', open ? 'page' : 'false');
        document.getElementById('page-' + button.dataset.tab).hidden = !open;
    });
    if (changed) panel.scrollTop = name === 'masjids' && !chosen ? listScroll : 0;
    map.invalidateSize();       // phones hide the map on the other tabs
    document.dispatchEvent(new CustomEvent('tab', {detail: name}));
}

tabButtons.forEach(function(button) {
    button.addEventListener('click', function() {
        var name = button.dataset.tab;
        if (name === 'masjids' && tab === name) {
            setBigMap(false);
            return closeDetail();
        }
        showTab(name);
        history.replaceState(null, '', name !== 'masjids' ? '#' + name : chosen ? '#' + chosen.id : location.pathname + location.search);
    });
});

var chosen = null;      // the masjid shown in the panel
var here = null;        // the visitor's location, after "Near me"
var listScroll = 0;

// Make an element with a class and text
function make(tag, className, text) {
    var element = document.createElement(tag);
    if (className) element.className = className;
    if (text) element.textContent = text;
    return element;
}

function miles(masjid) {
    return here.distanceTo(masjid.latlng) / 1609.344;
}

// Saved masjids stay on this device
var saved = (remember('saved') || '').split(' ').filter(Boolean);

function isSaved(masjid) { return saved.indexOf(masjid.id) !== -1; }

function toggleSaved(masjid) {
    saved = isSaved(masjid) ? saved.filter(function(id) { return id !== masjid.id; }) : saved.concat(masjid.id);
    remember('saved', saved.join(' '));
    showList();
}

// Filter chips above the list: name, test, colour (see style.css) and icon. More than one can be on
function has(service) {
    return function(masjid) { return masjid.services.indexOf(service) !== -1; };
}
var filters = [
    ['Saved', isSaved, 'rose', '<path d="M12 20.5S3.5 15.6 3.5 9.3A4.6 4.6 0 0 1 12 6.8a4.6 4.6 0 0 1 8.5 2.5c0 6.3-8.5 11.2-8.5 11.2z"/>'],
    ['Jumu\u2019ah times', function(masjid) { return masjid.jumuah.length > 0; }, 'amber', '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/>'],
    ['Children\u2019s classes', has('school'), 'blue', '<path d="M12 6.5C10 5 7 4.5 3.5 4.5v13c3.5 0 6.5.5 8.5 2 2-1.5 5-2 8.5-2v-13c-3.5 0-6.5.5-8.5 2zM12 6.5v13"/>'],
    ['Women\u2019s space', has('women'), 'violet', '<path d="M12 3a4.5 4.5 0 0 1 4.5 4.5c0 2-.6 3.300-1.600 4.300L19.500 20.500h-15l4.600-8.700c-1-1-1.600-2.300-1.600-4.300A4.500 4.500 0 0 1 12 3z"/><circle cx="12" cy="8" r="1.800"/>'],
    ['Funeral services', has('funeral'), 'slate', '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>'],
    ['Wheelchair', has('wheelchair'), 'green', '<circle cx="10" cy="4" r="1.6"/><path d="M10 8v6.500h5.500l2.500 5M10 11h4.500M7.300 11.800a5 5 0 1 0 6.900 6.400"/>']
];
var activeFilters = [];

filters.forEach(function(filter) {
    var chip = make('button', filter[2]);
    chip.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + filter[3] + '</svg>';
    chip.append(filter[0]);
    chip.type = 'button';
    chip.setAttribute('aria-pressed', 'false');
    chip.addEventListener('click', function() {
        var at = activeFilters.indexOf(filter);
        if (at === -1) activeFilters.push(filter); else activeFilters.splice(at, 1);
        chip.setAttribute('aria-pressed', String(at === -1));
        showList();
    });
    document.getElementById('filters').append(chip);
});

function showList() {
    var words = search.value.trim().toLowerCase().split(/\s+/);
    var found = masjids.filter(function(masjid) {
        var text = (masjid.name + ' ' + masjid.also + ' ' + masjid.address).toLowerCase();
        return words.every(function(word) { return text.indexOf(word) !== -1; }) &&
            activeFilters.every(function(filter) { return filter[1](masjid); });
    });
    if (here) found.sort(function(a, b) { return miles(a) - miles(b); });

    list.innerHTML = '';
    found.forEach(function(masjid) {
        var button = make('button');
        button.type = 'button';
        var text = make('span', 'words');
        text.append(make('b', '', masjid.name), make('span', 'city', masjid.city));
        if (masjid.jumuah.length) text.append(make('span', 'tag', 'Jumu\u2019ah ' + masjid.jumuah[0][1]));
        if (isSaved(masjid)) text.append(make('span', 'tag saved', '\u2665 Saved'));
        var arch = make('span', 'arch');
        arch.append(make('span', 'drawing'));       // the same drawing for all; the photo is on the masjid's page
        var shadow = make('span', 'arch-shadow');       // the arch is cut out with a mask, which would cut its own shadow too
        shadow.append(arch);
        button.append(shadow, text);
        if (here) button.append(make('span', 'miles', miles(masjid).toFixed(1) + ' mi'));
        button.addEventListener('click', function() { choose(masjid, true); });
        var item = make('li');
        item.append(button);
        list.append(item);
    });

    var savedOnly = activeFilters.indexOf(filters[0]) !== -1;
    statusLine.textContent = !found.length
        ? (savedOnly && !saved.length ? 'Nothing saved yet. Open a masjid and tap the heart to keep it here.'
            : activeFilters.length ? 'No masjid matches. Try turning off a filter.' : 'No masjid found. Try a city, such as Madison.')
        : found.length + (found.length === 1 ? ' masjid' : ' masjids') + (here ? ', nearest first' : '') +
            (activeFilters.length && !savedOnly ? ' known to match. Others may too, so ask them.' : '');
}

search.addEventListener('input', showList);
search.addEventListener('keydown', function(e) {
    if (e.key === 'Enter' && list.querySelector('button')) list.querySelector('button').click();
});


// ---------- Prayer times ----------
var zone = 'America/Chicago';
var hanafi = remember('asr') === 'hanafi';      // later Asr
var hijriText = new Intl.DateTimeFormat('en-US-u-ca-islamic-umalqura', {timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric'});

var hijriNumbers = new Intl.DateTimeFormat('en-US-u-ca-islamic-umalqura', {timeZone: 'UTC', day: 'numeric', month: 'numeric', year: 'numeric'});

// Day, month and year in the Islamic calendar, as numbers
function hijriParts(day) {
    var parts = {};
    hijriNumbers.formatToParts(Date.UTC(day.getFullYear(), day.getMonth(), day.getDate(), 12)).forEach(function(part) { parts[part.type] = parseInt(part.value, 10); });
    return parts;
}

// This Ramadan, or the next one: its year, and its first and last day counted from today
function ramadan() {
    var found = null;
    for (var i = -30; i < 390; i++) {
        var date = hijriParts(wisconsinDay(i));
        if (date.month === 9) {
            if (!found) found = {year: date.year, first: i};
            found.last = i;
        } else if (found && found.last >= 0) break;
        else found = null;
    }
    return found;
}

// Islamic date of a calendar day from wisconsinDay()
function hijri(day) {
    return hijriText.format(Date.UTC(day.getFullYear(), day.getMonth(), day.getDate(), 12)).replace(/ (AH|ERA\d)$/, '');
}

// Calendar day in Wisconsin (or another time zone), wherever the visitor is; "add" moves it by days
function wisconsinDay(add, otherZone) {
    var parts = new Date().toLocaleDateString('en-CA', {timeZone: otherZone || zone}).split('-').map(Number);
    return new Date(parts[0], parts[1] - 1, parts[2] + add);
}

function prayerTimes(masjid, add) {
    var place = new adhan.Coordinates(masjid.latlng.lat, masjid.latlng.lng);
    var method = adhan.CalculationMethod.NorthAmerica();
    if (hanafi) method.madhab = adhan.Madhab.Hanafi;
    return new adhan.PrayerTimes(place, wisconsinDay(add, masjid.zone), method);
}

function clock(time, otherZone) {
    return time.toLocaleTimeString('en-US', {timeZone: otherZone || zone, hour: 'numeric', minute: '2-digit'});
}

var prayers = [['Fajr', 'fajr'], ['Sunrise', 'sunrise'], ['Dhuhr', 'dhuhr'], ['Asr', 'asr'], ['Maghrib', 'maghrib'], ['Isha', 'isha']];

// The next prayer; after Isha that is tomorrow's Fajr
function nextPrayer(masjid) {
    var today = prayerTimes(masjid, 0);
    var now = new Date();
    var next = prayers.filter(function(prayer) { return prayer[1] !== 'sunrise' && today[prayer[1]] > now; })[0];
    return next ? {name: next[0], key: next[1], time: today[next[1]]}
        : {name: 'Fajr tomorrow', key: '', time: prayerTimes(masjid, 1).fajr};
}

function timeLeft(time) {
    var minutes = Math.max(1, Math.ceil((time - new Date()) / 60000));
    var hours = Math.floor(minutes / 60);
    return 'in ' + (hours ? hours + ' h ' : '') + (minutes % 60 || !hours ? minutes % 60 + ' min' : '').trim();
}

function timesTable(masjid, add) {
    var today = prayerTimes(masjid, add);
    var next = add ? {} : nextPrayer(masjid);       // only today has a next prayer
    var table = make('table', 'times');
    function addRow(name, time, isNext) {
        var line = table.insertRow();
        var head = make('th', '', name);
        head.scope = 'row';
        if (isNext) {
            line.className = 'next';
            head.append(make('small', '', timeLeft(time)));
        }
        line.append(head);
        line.insertCell().textContent = clock(time, masjid.zone);
    }
    prayers.forEach(function(prayer) { addRow(prayer[0], today[prayer[1]], prayer[1] === next.key); });
    if (next.time && !next.key) addRow(next.name, next.time, true);
    return table;
}

// Header: the sky follows the sun, and the line names the next prayer.
// It uses the open masjid, or else the visitor's location outside Wisconsin, their own masjid, or Madison.
var madison = {city: 'Madison, WI', latlng: L.latLng(43.0731, -89.4012)};
var mine = masjids.filter(function(m) { return m.id === remember('mine'); })[0] || null;     // the masjid they follow, see mymasjid.js
var away = null;        // where the visitor is, when that is outside Wisconsin, see visitor.js

function drawHeader() {
    var place = chosen || away || mine || madison;
    var t = prayerTimes(place, 0);
    var now = new Date();
    var next = nextPrayer(place);
    document.getElementById('top').dataset.sky =
        now < t.fajr || now >= t.isha ? 'night' : now < t.sunrise ? 'dawn' : now < t.asr ? 'day' : now < t.maghrib ? 'late' : 'sunset';
    var line = document.getElementById('next');
    line.textContent = '';
    line.append(make('b', '', next.name + ' ' + clock(next.time, place.zone)), ' ' + timeLeft(next.time) + ' \u00b7 ' + place.city.split(',')[0]);
    document.getElementById('hijri').textContent = hijri(wisconsinDay(0, place.zone));

    // all of today's prayers in one strip; after Isha it marks tomorrow's Fajr
    var strip = document.getElementById('strip');
    strip.textContent = '';
    prayers.forEach(function(prayer) {
        if (prayer[1] === 'sunrise') return;
        var isNext = prayer[1] === (next.key || 'fajr');
        var time = isNext ? next.time : t[prayer[1]];
        var cell = make('li', isNext ? 'now' : time < now ? 'past' : '');
        cell.append(make('span', '', prayer[0]), make('b', '', clock(time, place.zone).replace(/ [AP]M/, '')));
        strip.append(cell);
    });
}


// ---------- One masjid ----------
// The author's email, put together here so that simple spam robots don't find it in the page
var authorEmail = ['abdullah.ameenn', 'gmail.com'].join('@');

function writeTo(subject) {
    return 'mailto:' + authorEmail + '?subject=' + encodeURIComponent(subject);
}

var icons = {
    directions: '<path d="M12 2.5 21.5 12 12 21.5 2.5 12z"/><path d="M9 14.5V11h5.5M12.5 8.5 15 11l-2.5 2.5"/>',
    call: '<path d="M5 3.5h3.5l1.8 4.5-2.3 1.7a12 12 0 0 0 6.3 6.3l1.7-2.3 4.5 1.8V19a2 2 0 0 1-2.2 2A17 17 0 0 1 3 5.7 2 2 0 0 1 5 3.5z"/>',
    website: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3.8 6 3.8 9s-.8 6-3.8 9c-3-3-3.8-6-3.8-9S9 6 12 3z"/>',
    share: '<circle cx="18" cy="5" r="2.7"/><circle cx="6" cy="12" r="2.7"/><circle cx="18" cy="19" r="2.7"/><path d="m8.4 10.7 7.2-4.3M8.4 13.3l7.2 4.3"/>'
};

// Round icon with its label below; a link when it has an address, otherwise a button
function action(icon, text, url) {
    var element = make(url ? 'a' : 'button');
    element.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + icons[icon] + '</svg>';
    element.append(make('span', '', text));
    if (!url) element.type = 'button';
    else {
        element.href = url;
        if (url.indexOf('tel:') !== 0) {
            element.target = '_blank';
            element.rel = 'noopener';
        }
    }
    return element;
}

function directionsTo(masjid) {
    return 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(masjid.name + ', ' + masjid.address);
}

function share(masjid, button) {
    var url = location.href.split('#')[0] + '#' + masjid.id;
    if (navigator.share) {
        navigator.share({title: masjid.name, text: masjid.name + ', ' + masjid.address, url: url}).catch(function() {});
    } else if (navigator.clipboard) {
        navigator.clipboard.writeText(url).then(function() {
            button.lastChild.textContent = 'Link copied';
            setTimeout(function() { button.lastChild.textContent = 'Share'; }, 2000);
        }, function() { window.prompt('Copy this link', url); });
    } else {
        window.prompt('Copy this link', url);
    }
}

function dayName(add) {
    return wisconsinDay(add).toLocaleDateString('en-US', {weekday: 'long', month: 'long', day: 'numeric'});
}

function plainButton(text, className, click) {
    var button = make('button', className, text);
    button.type = 'button';
    button.addEventListener('click', click);
    return button;
}

// Prayer times with buttons for other days, both Asr opinions and a whole month
var shownDay = 0;       // days from today

function prayerCard(masjid) {
    var card = make('div', 'prayers');
    var move = make('div', 'days');
    var back = plainButton('\u2039', '', function() { shownDay--; drawTimes(masjid); });
    var on = plainButton('\u203a', '', function() { shownDay++; drawTimes(masjid); });
    back.id = 'day-back';
    back.setAttribute('aria-label', 'Day before');
    on.setAttribute('aria-label', 'Day after');
    var date = make('p', 'date');
    date.setAttribute('aria-live', 'polite');
    move.append(back, date, on);

    var asr = make('div', 'asr');
    asr.setAttribute('role', 'group');
    asr.setAttribute('aria-label', 'Asr time');
    asr.append(make('span', '', 'Asr'));
    [['Standard', false], ['Hanafi (later)', true]].forEach(function(choice) {
        var button = plainButton(choice[0], '', function() {
            hanafi = choice[1];
            remember('asr', hanafi ? 'hanafi' : 'standard');
            asr.querySelectorAll('button').forEach(function(b) { b.setAttribute('aria-pressed', String(b === button)); });
            drawTimes(masjid);
            drawHeader();
        });
        button.setAttribute('aria-pressed', String(hanafi === choice[1]));
        asr.append(button);
    });
    card.append(make('h3', '', 'Prayer start times'), move, make('table', 'times'), asr,
        plainButton('See the next 30 days', 'month-button', function() { showMonth(masjid); }),
        plainButton('Set the azan for these times', 'month-button', function() { openAzan(masjid); }));
    return card;
}

function drawTimes(masjid) {
    detail.querySelector('.times').replaceWith(timesTable(masjid, shownDay));
    detail.querySelector('#day-back').disabled = shownDay === 0;
    var date = detail.querySelector('.prayers .date');
    date.textContent = '';
    date.append(make('b', '', dayName(shownDay)), make('span', '', hijri(wisconsinDay(shownDay))));
}

var monthBox = document.getElementById('month');

function asrName() { return hanafi ? 'Hanafi' : 'standard'; }

function showMonth(masjid) {
    showTimes(masjid, 'Prayer start times for 30 days. ISNA method, ' + asrName() + ' Asr. Fridays are highlighted.', 0, 29,
        ['Day'].concat(prayers.map(function(p) { return p[0]; })), prayers.map(function(p) { return p[1]; }));
}

function showRamadan(masjid) {
    var month = ramadan();
    showTimes(masjid, 'Ramadan ' + month.year + ', expected dates. The fast is from Fajr to Maghrib. ISNA method, ' + asrName() + ' Asr. Fridays are highlighted.',
        month.first, month.last, ['Day', 'Suhoor ends', 'Dhuhr', 'Asr', 'Iftar', 'Isha'], ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'], true);
}

// A table of days, counted from today, in the pop-up
function showTimes(masjid, words, first, last, names, keys, numbered) {
    var table = make('table');
    var head = table.createTHead().insertRow();
    names.forEach(function(name) {
        var cell = make('th', '', name);
        cell.scope = 'col';
        head.append(cell);
    });
    var rows = table.createTBody();
    for (var i = first; i <= last; i++) {
        var times = prayerTimes(masjid, i);
        var day = wisconsinDay(i, masjid.zone);
        var row = rows.insertRow();
        if (day.getDay() === 5) row.className = 'friday';
        var name = make('th', '', day.toLocaleDateString('en-US', {weekday: 'short', month: 'short', day: 'numeric'}));
        if (numbered) name.prepend(make('b', 'fast', String(i - first + 1)));
        name.scope = 'row';
        row.append(name);
        keys.forEach(function(key) { row.insertCell().textContent = clock(times[key], masjid.zone).replace(/ [AP]M/, ''); });
    }
    var buttons = make('div', 'month-actions');
    buttons.append(plainButton('Print', '', function() { window.print(); }), plainButton('Close', '', function() { monthBox.close(); }));
    var scroll = make('div', 'month-scroll');
    scroll.append(table);
    monthBox.textContent = '';
    monthBox.append(make('h2', '', masjid.name),
        make('p', '', words), scroll, buttons);
    monthBox.showModal();
}
monthBox.addEventListener('click', function(e) { if (e.target === monthBox) monthBox.close(); });

function section(title) {
    var part = make('section', 'part');
    part.append(make('h3', '', title));
    return part;
}

function jumuahCard(masjid) {
    var part = section('Jumu\u2019ah');
    part.classList.add('jumuah');
    if (masjid.jumuah.length) {
        var table = make('table');
        masjid.jumuah.forEach(function(row) {
            var line = table.insertRow();
            var head = make('th', '', row[0]);
            head.scope = 'row';
            line.append(head);
            line.insertCell().textContent = row[1];
        });
        part.append(table, make('p', 'note', 'Published by the source below, read on ' + detailsChecked + '. Times can change with the season.'));
    } else {
        var ask = make('p', 'note', 'We don\u2019t have a confirmed time for this one yet. Please ask them, and ');
        var tell = make('a', '', 'send it to us');
        tell.href = writeTo('Jumu\u2019ah time: ' + masjid.name);
        ask.append(tell, ' if you know it.');
        part.append(ask);
    }
    return part;
}

function shortDay(add) {
    return wisconsinDay(add).toLocaleDateString('en-US', {weekday: 'short', month: 'short', day: 'numeric'});
}

// First and last day of Ramadan, or today and the last day once it has begun
function ramadanPart(masjid) {
    var month = ramadan();
    var part = section('Ramadan ' + month.year);
    part.classList.add('ramadan');
    var table = make('table');
    var head = table.createTHead().insertRow();
    ['', 'Suhoor ends', 'Iftar'].forEach(function(name) {
        var cell = make(name ? 'th' : 'td', '', name);
        if (name) cell.scope = 'col';
        head.append(cell);
    });
    var rows = table.createTBody();
    [Math.max(month.first, 0), month.last].forEach(function(add) {
        var times = prayerTimes(masjid, add);
        var row = rows.insertRow();
        var day = make('th', '', add === 0 ? 'Today' : shortDay(add));
        day.scope = 'row';
        day.append(make('small', '', 'Day ' + (add - month.first + 1)));
        row.append(day);
        row.insertCell().textContent = clock(times.fajr);
        row.insertCell().textContent = clock(times.maghrib);
    });
    part.append(table, plainButton('See every day of Ramadan', 'ramadan-button', function() { showRamadan(masjid); }),
        make('p', 'note', 'Expected dates. Your masjid announces the first day, and sets its own iqamah and Taraweeh times.'));
    return part;
}

function qiblaPart(masjid) {
    var degrees = Math.round(adhan.Qibla(new adhan.Coordinates(masjid.latlng.lat, masjid.latlng.lng)));
    var part = section('Qibla');
    part.classList.add('qibla');
    part.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46"/>' +
        '<path class="ticks" d="M50 4v7M50 89v7M4 50h7M89 50h7"/><text x="50" y="23">N</text>' +
        '<g transform="rotate(' + degrees + ' 50 50)"><path class="needle" d="M50 14 57 52H43z"/></g><circle class="hub" cx="50" cy="50" r="5"/></svg>');
    var words = make('div');
    words.append(make('b', '', degrees + '\u00b0 northeast'), make('p', 'note', 'Measured clockwise from true north. A compass points to magnetic north, which is a few degrees off.'));
    part.append(words);
    return part;
}

function nearbyPart(masjid) {
    var part = section('Closest to here');
    var items = make('ul', 'nearby');
    masjids.filter(function(other) { return other !== masjid; }).map(function(other) {
        return {masjid: other, miles: masjid.latlng.distanceTo(other.latlng) / 1609.344};
    }).sort(function(a, b) { return a.miles - b.miles; }).slice(0, 3).forEach(function(other) {
        var button = plainButton('', '', function() { choose(other.masjid, true); });
        button.append(make('span', '', other.masjid.name), make('small', '', other.miles.toFixed(1) + ' mi'));
        var item = make('li');
        item.append(button);
        items.append(item);
    });
    part.append(items);
    return part;
}

function drawDetail(masjid) {
    detail.innerHTML = '';
    var back = make('button', 'back', '\u2190 All masjids');
    back.type = 'button';
    back.addEventListener('click', closeDetail);

    var hero = make('div', 'hero');
    var photo = make('img');
    photo.src = masjid.photo;
    photo.alt = masjid.drawn ? '' : 'Photo of ' + masjid.name;
    if (masjid.drawn) photo.className = 'drawn';
    var title = make('div', 'title');
    if (masjid.since) title.append(make('span', 'since', masjid.since));
    title.append(make('h2', '', masjid.name));
    hero.append(photo, title);

    var heart = plainButton('', 'heart', function() {
        toggleSaved(masjid);
        heart.setAttribute('aria-pressed', String(isSaved(masjid)));
    });
    heart.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5S3.5 15.6 3.5 9.3A4.6 4.6 0 0 1 12 6.8a4.6 4.6 0 0 1 8.5 2.5c0 6.3-8.5 11.2-8.5 11.2z"/></svg>';
    heart.setAttribute('aria-label', 'Save this masjid');
    heart.setAttribute('aria-pressed', String(isSaved(masjid)));

    var body = make('div', 'body');
    var phoneLink = 'tel:' + masjid.phone.replace(/[^0-9+]/g, '');
    var phone = make('a', 'phone', masjid.phone);
    phone.href = phoneLink;
    body.append(make('p', '', masjid.address));
    if (masjid.phone) body.append(phone);
    if (here) body.append(make('p', 'note', miles(masjid).toFixed(1) + ' miles from you, in a straight line'));

    var actions = make('div', 'actions');
    actions.append(action('directions', 'Directions', directionsTo(masjid)));
    if (masjid.phone) actions.append(action('call', 'Call', phoneLink));
    if (masjid.website) actions.append(action('website', 'Website', masjid.website));
    var shareButton = action('share', 'Share');
    shareButton.addEventListener('click', function() { share(masjid, shareButton); });
    actions.append(shareButton);

    var news = make('div');
    news.id = 'masjid-news';        // filled by mymasjid.js
    body.append(actions, news);

    if (masjid.about || masjid.services.length) {
        var about = section('About');
        if (masjid.about) about.append(make('p', '', masjid.about));
        if (masjid.services.length) {
            var services = make('ul', 'services');
            masjid.services.forEach(function(key) { services.append(make('li', '', serviceNames[key])); });
            about.append(services);
        }
        body.append(about);
    }
    shownDay = 0;
    body.append(jumuahCard(masjid), prayerCard(masjid),
        make('p', 'note', 'Times are calculated for this location with the ISNA method. The masjid sets its own iqamah times, so please check with them.'),
        ramadanPart(masjid), qiblaPart(masjid), nearbyPart(masjid));

    if (masjid.sources.length) {
        var from = make('p', 'note', 'Sources: ');
        masjid.sources.forEach(function(source, i) {
            var a = make(source[1] ? 'a' : 'span', '', source[0]);
            if (source[1]) {
                a.href = source[1];
                a.target = '_blank';
                a.rel = 'noopener';
            }
            from.append(i ? ', ' : '', a);
        });
        body.append(from);
    }
    var fix = make('a', 'fix', 'Something wrong? Tell the author');
    fix.href = writeTo('Correction: ' + masjid.name);
    body.append(fix);
    detail.append(back, heart, hero, body);
    drawTimes(masjid);
    document.dispatchEvent(new CustomEvent('masjid'));
}

function choose(masjid, move) {
    if (tab !== 'masjids') showTab('masjids');
    if (chosen) chosen.marker.setIcon(normalPin).setZIndexOffset(0);
    else listScroll = panel.scrollTop;
    chosen = masjid;
    masjid.marker.setIcon(chosenPin).setZIndexOffset(1000);
    drawDetail(masjid);
    drawHeader();
    listView.hidden = true;
    detail.hidden = false;
    panel.scrollTop = 0;
    detail.focus({preventScroll: true});
    document.body.classList.add('masjid-open');     // phones: smaller map, more room for the details
    setBigMap(false);
    if (move) map.setView(masjid.latlng, Math.max(map.getZoom(), 15));
    else if (!map.getBounds().pad(-0.15).contains(masjid.latlng)) map.panTo(masjid.latlng);
    history.replaceState(null, '', '#' + masjid.id);
}

function closeDetail() {
    if (!chosen) return;
    var last = chosen;
    chosen.marker.setIcon(normalPin).setZIndexOffset(0);
    chosen = null;
    drawHeader();
    detail.hidden = true;
    listView.hidden = false;
    document.body.classList.remove('masjid-open');
    map.invalidateSize({pan: false});
    panel.scrollTop = listScroll;
    history.replaceState(null, '', location.pathname + location.search);
    // put the keyboard back where it was in the list
    Array.prototype.some.call(list.querySelectorAll('button'), function(button) {
        if (button.querySelector('b').textContent !== last.name) return false;
        button.focus({preventScroll: true});
        return true;
    });
}

document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape' && tab === 'masjids' && !document.querySelector('dialog[open]')) closeDetail();
});

// Keep the header and the next prayer right while the page stays open
setInterval(function() {
    drawHeader();
    if (!chosen) return;
    drawTimes(chosen);
}, 30000);


// ---------- Light and dark ----------
// The first theme is set in index.html, before the page is drawn
var themeButton = document.getElementById('theme');

function setTheme(theme) {
    document.documentElement.dataset.theme = theme;
    themeButton.setAttribute('aria-label', theme === 'dark' ? 'Use the light theme' : 'Use the dark theme');
    themeButton.title = themeButton.getAttribute('aria-label');
    themeMap.clearLayers();
    themeTiles[theme].forEach(function(tiles) { themeMap.addLayer(tiles); });
}
setTheme(document.documentElement.dataset.theme);
themeButton.addEventListener('click', function() {
    var theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    remember('theme', theme);
    setTheme(theme);
});


// ---------- Near me ----------
var hereDot = null;

near.addEventListener('click', function() {
    if (!navigator.geolocation) {
        statusLine.textContent = 'This browser can\u2019t share your location. Search for your city instead.';
        return;
    }
    near.disabled = true;
    statusLine.textContent = 'Finding your location\u2026';
    navigator.geolocation.getCurrentPosition(function(position) {
        near.disabled = false;
        here = L.latLng(position.coords.latitude, position.coords.longitude);
        if (hereDot) hereDot.remove();
        hereDot = L.circleMarker(here, {radius: 9, color: 'white', weight: 3, fillColor: '#1a73e8', fillOpacity: 1})
            .bindTooltip('You are here').addTo(map);
        search.value = '';
        showList();
        visitorAt(here);
        panel.scrollTop = 0;
        var nearest = masjids.slice().sort(function(a, b) { return miles(a) - miles(b); }).slice(0, 3);
        map.fitBounds(L.latLngBounds([here].concat(nearest.map(function(m) { return m.latlng; }))), {padding: [50, 50], maxZoom: 14});
    }, function(error) {
        near.disabled = false;
        statusLine.textContent = error.code === 1
            ? 'Location is blocked. Allow it in your browser, or search for your city.'
            : 'Your location wasn\u2019t found. Search for your city instead.';
    }, {timeout: 15000, maximumAge: 60000});
});


// ---------- Start ----------
map.setView([43.079, -89.405], 11);      // open on Madison; the house button shows every masjid
showList();
drawHeader();
showTab('masjids');

// Open the masjid named in a shared link
function openFromLink() {
    var wanted = location.hash.slice(1);
    if (['quran', 'more', 'about'].indexOf(wanted) !== -1) return showTab(wanted);
    var masjid = masjids.filter(function(m) { return m.id === wanted; })[0];
    if (masjid && masjid !== chosen) choose(masjid, true);
}
window.addEventListener('hashchange', openFromLink);
openFromLink();
