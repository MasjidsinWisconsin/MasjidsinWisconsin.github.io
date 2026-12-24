// ---------- Map and basemaps ----------
var map = L.map('map', {zoomControl: false});

function link(url, text) {
    return '<a href="' + url + '" target="_blank" rel="noopener">' + text + '</a>';
}

var googleMap = L.tileLayer('https://{s}.google.com/vt/lyrs=m&x={x}&y={y}&z={z}', {
    minZoom: 2,
    maxZoom: 20,
    subdomains: ['mt0', 'mt1', 'mt2', 'mt3'],
    attribution: 'Map data: ' + link('https://www.google.com/maps', 'Google Map'),
    className: 'soft'       // calmer colors, see style.css
}).addTo(map);

var openStreetMap = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    minZoom: 2,
    maxZoom: 20,
    maxNativeZoom: 19,
    attribution: 'Map data: &copy; ' + link('https://www.openstreetmap.org/copyright', 'OpenStreetMap') + ' contributors'
});

var esriStreets = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', {
    minZoom: 2,
    maxZoom: 20,
    maxNativeZoom: 19,
    attribution: 'Map data: ' + link('https://www.esri.com', 'Esri') + ', HERE, Garmin, USGS, OpenStreetMap contributors'
});

var esriImagery = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
    minZoom: 2,
    maxZoom: 20,
    maxNativeZoom: 19,
    attribution: 'Map data: ' + link('https://www.esri.com', 'Esri') + ', Maxar, Earthstar Geographics, GIS User Community'
});

map.attributionControl.setPrefix('Mapped by <a href="#about">Abdullah Ameen</a>');
L.control.zoom({position: 'topright'}).addTo(map);
L.control.scale({position: 'topleft'}).addTo(map);


// ---------- Masjid data ----------
// The photo and website are stored as HTML in the data file, so take the addresses out of it
var masjids = masjidsinwisconsin.features.map(function(feature) {
    var p = feature.properties;
    var image = /src="img\/([^"]+)\.PNG"/i.exec(p.Image);
    var website = /href="([^"]+)"/.exec(p.Prayertime);
    var place = p.Address.split(',').map(function(part) { return part.trim(); });
    return {
        name: p.MasjidName,
        address: p.Address,
        city: place[place.length - 2] + ', ' + place[place.length - 1].slice(0, 2),
        phone: p.Contact,
        photo: image ? 'img/small/' + image[1] + '.jpg' : 'img/Masjid.png',
        drawn: !image,      // no photo yet: show the drawing
        website: website ? website[1] : '',
        id: p.MasjidName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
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

L.control.layers({
    'Google Map': googleMap,
    'OpenStreetMap': openStreetMap,
    'Esri Streets': esriStreets,
    'Esri Satellite': esriImagery
}, null, {position: 'topright'}).addTo(map);


// ---------- List ----------
var panel = document.querySelector('.pages')   // the part that scrolls;
var listView = document.getElementById('list-view');
var list = document.getElementById('list');
var detail = document.getElementById('detail');
var search = document.getElementById('search');
var statusLine = document.getElementById('status');
var near = document.getElementById('near');

// Tabs: the masjid list, the Quran, resources and the author
var tab = 'masjids';
var tabButtons = document.querySelectorAll('.tabs button');

function showTab(name) {
    if (tab === 'masjids' && name !== tab && !chosen) listScroll = panel.scrollTop;
    var changed = tab !== name;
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
        if (name === 'masjids' && tab === name) return closeDetail();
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

function showList() {
    var words = search.value.trim().toLowerCase().split(/\s+/);
    var found = masjids.filter(function(masjid) {
        var text = (masjid.name + ' ' + masjid.address).toLowerCase();
        return words.every(function(word) { return text.indexOf(word) !== -1; });
    });
    if (here) found.sort(function(a, b) { return miles(a) - miles(b); });

    list.innerHTML = '';
    found.forEach(function(masjid) {
        var button = make('button');
        button.type = 'button';
        var photo = make('img');
        photo.loading = 'lazy';
        photo.alt = '';
        photo.src = masjid.photo;
        if (masjid.drawn) photo.className = 'drawn';
        var text = make('span', 'words');
        text.append(make('b', '', masjid.name), make('span', 'city', masjid.city));
        var arch = make('span', 'arch');
        arch.append(photo);
        button.append(arch, text);
        if (here) button.append(make('span', 'miles', miles(masjid).toFixed(1) + ' mi'));
        button.addEventListener('click', function() { choose(masjid, true); });
        var item = make('li');
        item.append(button);
        list.append(item);
    });

    statusLine.textContent = !found.length ? 'No masjid found. Try a city, such as Madison.'
        : found.length + (found.length === 1 ? ' masjid' : ' masjids') + (here ? ', nearest first' : '');
}

search.addEventListener('input', showList);
search.addEventListener('keydown', function(e) {
    if (e.key === 'Enter' && list.querySelector('button')) list.querySelector('button').click();
});


// ---------- Prayer times ----------
var zone = 'America/Chicago';

// Calendar day in Wisconsin, wherever the visitor is; "add" moves it by days
function wisconsinDay(add) {
    var parts = new Date().toLocaleDateString('en-CA', {timeZone: zone}).split('-').map(Number);
    return new Date(parts[0], parts[1] - 1, parts[2] + add);
}

function prayerTimes(masjid, add) {
    var place = new adhan.Coordinates(masjid.latlng.lat, masjid.latlng.lng);
    return new adhan.PrayerTimes(place, wisconsinDay(add), adhan.CalculationMethod.NorthAmerica());
}

function clock(time) {
    return time.toLocaleTimeString('en-US', {timeZone: zone, hour: 'numeric', minute: '2-digit'});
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

function timesTable(masjid) {
    var today = prayerTimes(masjid, 0);
    var next = nextPrayer(masjid);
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
        line.insertCell().textContent = clock(time);
    }
    prayers.forEach(function(prayer) { addRow(prayer[0], today[prayer[1]], prayer[1] === next.key); });
    if (!next.key) addRow(next.name, next.time, true);
    return table;
}

// Header: the sky follows the sun, and the line names the next prayer.
// It uses the open masjid, or Madison when none is open.
var madison = {city: 'Madison, WI', latlng: L.latLng(43.0731, -89.4012)};

function drawHeader() {
    var place = chosen || madison;
    var t = prayerTimes(place, 0);
    var now = new Date();
    var next = nextPrayer(place);
    document.getElementById('top').dataset.sky =
        now < t.fajr || now >= t.isha ? 'night' : now < t.sunrise ? 'dawn' : now < t.asr ? 'day' : now < t.maghrib ? 'late' : 'sunset';
    var line = document.getElementById('next');
    line.textContent = '';
    line.append(make('b', '', next.name + ' ' + clock(next.time)), ' ' + timeLeft(next.time) + ' \u00b7 ' + place.city.split(',')[0]);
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

function today() {
    return new Date().toLocaleDateString('en-US', {timeZone: zone, weekday: 'long', month: 'long', day: 'numeric'});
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
    hero.append(photo, make('h2', '', masjid.name));

    var body = make('div', 'body');
    var phoneLink = 'tel:' + masjid.phone.replace(/[^0-9+]/g, '');
    var phone = make('a', 'phone', masjid.phone);
    phone.href = phoneLink;
    body.append(make('p', '', masjid.address));
    if (masjid.phone) body.append(phone);
    if (here) body.append(make('p', 'note', miles(masjid).toFixed(1) + ' miles from you, in a straight line'));

    var actions = make('div', 'actions');
    actions.append(action('directions', 'Directions', 'https://www.google.com/maps/dir/?api=1&destination=' +
        encodeURIComponent(masjid.name + ', ' + masjid.address)));
    if (masjid.phone) actions.append(action('call', 'Call', phoneLink));
    if (masjid.website) actions.append(action('website', 'Website', masjid.website));
    var shareButton = action('share', 'Share');
    shareButton.addEventListener('click', function() { share(masjid, shareButton); });
    actions.append(shareButton);

    var qibla = adhan.Qibla(new adhan.Coordinates(masjid.latlng.lat, masjid.latlng.lng));
    var card = make('div', 'prayers');
    card.append(make('h3', '', 'Prayer start times'), make('p', 'date', today()), timesTable(masjid));
    body.append(actions, card,
        make('p', 'note', 'Qibla: ' + Math.round(qibla) + '\u00b0 from true north (northeast)'),
        make('p', 'note', 'Times are calculated for this location with the ISNA method and standard Asr. ' +
            'Iqamah and Jumu\u2019ah times are set by the masjid, so please check with them.'));
    var fix = make('a', 'fix', 'Something wrong? Tell the author');
    fix.href = writeTo('Correction: ' + masjid.name);
    body.append(fix);
    detail.append(back, hero, body);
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
    if (move) map.setView(masjid.latlng, Math.max(map.getZoom(), 15));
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
    if (e.key === 'Escape' && tab === 'masjids') closeDetail();
});

// Keep the header and the next prayer right while the page stays open
setInterval(function() {
    drawHeader();
    if (!chosen) return;
    detail.querySelector('.times').replaceWith(timesTable(chosen));
    detail.querySelector('.date').textContent = today();
}, 30000);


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
