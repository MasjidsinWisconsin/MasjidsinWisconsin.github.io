// My masjid: the one the visitor follows, with the iqamah times and notices it sends us. And the Jumu'ah finder.
// Uses make(), plainButton(), remember(), section(), prayerTimes(), clock(), wisconsinDay(), dayName(), miles(), choose(),
// writeTo(), masjids, mine, chosen and here from script.js, visitorAt() from visitor.js, azan and saveAzan() from azan.js.

// ---------- News from the masjids ----------
// data/updates.json is read each time the app opens. To add a masjid, use the name from its link (#darul-iman):
//   "masjids": {
//     "darul-iman": {
//       "updated": "2027-01-05",
//       "iqamah": {"fajr": "6:30 AM", "dhuhr": "12:30 PM", "asr": "3:00 PM", "maghrib": "+5", "isha": "7:30 PM"},
//       "notices": [{"title": "Eid prayer", "text": "8:00 AM in the main hall", "link": "https://...", "until": "2027-03-10"}]
//     }
//   }
// "+5" is five minutes after the prayer begins. A notice disappears after its "until" day.
var updates = {};

function dayText(day) {
    return day.getFullYear() + '-' + String(day.getMonth() + 1).padStart(2, '0') + '-' + String(day.getDate()).padStart(2, '0');
}

function noticesOf(masjid) {
    var today = dayText(wisconsinDay(0));
    return ((updates[masjid.id] || {}).notices || []).filter(function(notice) { return notice.title && (!notice.until || notice.until >= today); });
}

function noticeList(masjid) {
    var items = make('ul', 'notices');
    noticesOf(masjid).forEach(function(notice) {
        var item = make('li');
        item.append(make('b', '', notice.title));
        if (notice.text) item.append(make('span', '', notice.text));
        if (/^https?:\/\//.test(notice.link || '')) {
            var a = make('a', '', 'Read more');
            a.href = notice.link;
            a.target = '_blank';
            a.rel = 'noopener';
            item.append(a);
        }
        items.append(item);
    });
    return items;
}

// The iqamah times as a table, or a line that asks for them
function iqamahParts(masjid) {
    var news = updates[masjid.id] || {};
    if (!news.iqamah) {
        var ask = make('p', 'note', 'We don\u2019t have this masjid\u2019s iqamah times yet. Do you help run it? ');
        var tell = make('a', '', 'Send them to us');
        tell.href = writeTo('Iqamah times: ' + masjid.name);
        ask.append(tell, '.');
        return [ask];
    }
    var starts = prayerTimes(masjid, 0);
    var table = make('table', 'iqamah');
    prayers.forEach(function(prayer) {
        var time = news.iqamah[prayer[1]];
        if (!time) return;
        var later = /^\+(\d+)$/.exec(time);
        var row = table.insertRow();
        var head = make('th', '', prayer[0]);
        head.scope = 'row';
        row.append(head);
        row.insertCell().textContent = later ? clock(new Date(starts[prayer[1]].getTime() + later[1] * 60000)) : time;
    });
    var old = news.updated && news.updated < dayText(wisconsinDay(-45));
    return [table, make('p', 'note', 'Iqamah times from the masjid' + (news.updated ? ', updated ' + news.updated : '') + '.' +
        (old ? ' They may have changed since, so please check.' : ''))];
}

// ---------- The masjid that the visitor follows ----------
var mineCard = document.getElementById('mine');

function setMine(masjid) {
    mine = masjid;
    remember('mine', masjid ? masjid.id : '');
    if (masjid && !azan.on) {       // an azan that is on keeps the place it was set for
        azan.place = masjid.id;
        saveAzan();
    }
    drawMine();
    drawHeader();
}

function drawMine() {
    mineCard.hidden = !mine;
    if (!mine) return;
    var next = nextJumuah(mine);
    var buttons = make('div', 'away-links');
    var directions = make('a', '', 'Directions');
    directions.href = directionsTo(mine);
    directions.target = '_blank';
    directions.rel = 'noopener';
    buttons.append(plainButton('Open', '', function() { choose(mine, true); }), directions);
    mineCard.textContent = '';
    mineCard.append(make('span', 'tag', 'My masjid'), make('h2', '', mine.name), noticeList(mine));
    iqamahParts(mine).forEach(function(part) { mineCard.append(part); });
    if (next) mineCard.append(make('p', '', 'Jumu\u2019ah: ' + next.map(function(row) { return (row[0] ? row[0] + ' ' : '') + row[1]; }).join(', ')));
    mineCard.append(buttons);
}

// On a masjid's own page
function drawNews() {
    var place = document.getElementById('masjid-news');
    if (!place || !chosen) return;
    var follow = plainButton('', 'follow', function() {
        setMine(mine === chosen ? null : chosen);
        name();
    });
    function name() {
        follow.textContent = mine === chosen ? '\u2713 This is my masjid' : 'Make this my masjid';
        follow.setAttribute('aria-pressed', String(mine === chosen));
    }
    name();
    place.textContent = '';
    place.append(follow);
    if (noticesOf(chosen).length) {
        var news = section('News');
        news.append(noticeList(chosen));
        place.append(news);
    }
    var iqamah = section('Iqamah');
    iqamahParts(chosen).forEach(function(part) { iqamah.append(part); });
    place.append(iqamah);
}
document.addEventListener('masjid', drawNews);


// ---------- Jumu'ah finder ----------
var finder = document.getElementById('finder');
var finderButton = document.getElementById('finder-open');

function minutesOf(text) {
    var parts = /^(\d+):(\d+) (AM|PM)$/.exec(text);
    return parts ? parts[1] % 12 * 60 + Number(parts[2]) + (parts[3] === 'PM' ? 720 : 0) : null;
}

function timeOf(minutes) {
    var hour = Math.floor(minutes / 60);
    return (hour % 12 || 12) + ':' + String(minutes % 60).padStart(2, '0') + (hour < 12 ? ' AM' : ' PM');
}

// Minutes since midnight in Wisconsin
function minuteNow() {
    var parts = new Date().toLocaleTimeString('en-GB', {timeZone: zone, hour: '2-digit', minute: '2-digit'}).split(':');
    return parts[0] % 24 * 60 + Number(parts[1]);
}

// Days until the next Friday; a Friday counts until its last known Jumu'ah has begun
function daysToFriday() {
    var days = (5 - wisconsinDay(0).getDay() + 7) % 7;
    if (days) return days;
    var now = minuteNow();
    return masjids.some(function(m) { return m.jumuah.some(function(row) { return minutesOf(row[1]) > now; }); }) ? 0 : 7;
}

// Its Jumu'ah rows for the coming Friday, or null when they aren't known. "Until March 14, 2027" is a time that ends then
function nextJumuah(masjid) {
    var friday = wisconsinDay(daysToFriday());
    var rows = masjid.jumuah.filter(function(row) {
        return row[0].indexOf('Until ') !== 0 || friday <= new Date(row[0].slice(6));
    }).map(function(row) { return [row[0].indexOf('Until ') === 0 ? '' : row[0], row[1]]; });
    return rows.length ? rows : null;
}

// A careful guess: roads are longer than a straight line, slower in town, and parking takes a few minutes
function driveMinutes(masjid) {
    var road = miles(masjid) * 1.3;
    return Math.ceil((5 + Math.min(road, 10) / 25 * 60 + Math.max(road - 10, 0) / 50 * 60) / 5) * 5;
}

function finderRow(masjid, words, late) {
    var item = make('li', late ? 'late' : '');
    var button = plainButton('', '', function() {
        finder.close();
        choose(masjid, true);
    });
    button.append(make('b', '', masjid.name), make('span', '', masjid.city + (here ? ' \u00b7 ' + miles(masjid).toFixed(1) + ' mi' : '')));
    words.forEach(function(line) { button.append(make('span', line[1], line[0])); });
    item.append(button);
    return item;
}

function drawFinder(message) {
    var days = daysToFriday();
    var now = days ? -1 : minuteNow();
    var known = [], unknown = [];
    masjids.forEach(function(masjid) {
        var rows = nextJumuah(masjid);
        if (!rows) return unknown.push(masjid);
        var drive = here ? driveMinutes(masjid) : 0;
        if (drive > 180) return;
        // the first part that can still be reached: a khutbah, or else the prayer after it
        var at = rows.findIndex(function(row) { return minutesOf(row[1]) - drive > now; });
        var row = rows[at === -1 ? rows.length - 1 : at];
        known.push({masjid: masjid, row: row, missed: at > 0 ? rows[at - 1] : null, late: at === -1, drive: drive, leave: minutesOf(row[1]) - drive});
    });
    known.sort(function(a, b) { return a.late - b.late || (here ? a.drive - b.drive : 0) || minutesOf(a.row[1]) - minutesOf(b.row[1]); });

    var status = make('p', 'note', message);
    status.setAttribute('role', 'status');
    var items = make('ul', 'finder-list');
    known.forEach(function(k) {
        var words = [[(k.row[0] || 'Jumu\u2019ah') + ' at ' + k.row[1], 'when']];
        if (k.late) words.push([here ? 'Too late to get there today' : 'Already begun', '']);
        else if (here) words.push(['Leave by ' + timeOf(k.leave) + ' (about ' + k.drive + ' min drive)', 'leave']);
        if (k.missed && !k.late) words.push([k.missed[0] + ' at ' + k.missed[1] + (here ? ' is too soon to reach' : ' has begun'), '']);
        items.append(finderRow(k.masjid, words, k.late));
    });

    finder.textContent = '';
    finder.append(make('h2', '', 'Which Jumu\u2019ah can I make?'),
        make('p', 'finder-day', (days ? '' : 'Today, ') + dayName(days)));
    if (!here) finder.append(plainButton('Use my location', 'azan-power', locateFinder));
    finder.append(status);
    if (known.length) finder.append(items);
    else finder.append(make('p', '', 'No Jumu\u2019ah in this app is within about three hours\u2019 drive of you.'));

    if (here) unknown = unknown.filter(function(m) { return miles(m) < 40; }).sort(function(a, b) { return miles(a) - miles(b); }).slice(0, 4);
    if (here && unknown.length) {
        var others = make('ul', 'finder-list');
        unknown.forEach(function(m) { others.append(finderRow(m, [['Time not known. ' + (m.phone ? 'Call ' + m.phone : 'Ask them first'), '']])); });
        finder.append(make('h3', '', 'Also close to you'), others);
    }
    var buttons = make('div', 'month-actions');
    buttons.append(plainButton('Close', '', function() { finder.close(); }));
    finder.append(make('p', 'note', 'We know the time for ' + masjids.filter(nextJumuah).length + ' of ' + masjids.length + ' masjids. Drive times are rough guesses without traffic. Times can change, so check with the masjid.'), buttons);
}

function locateFinder() {
    if (!navigator.geolocation) return drawFinder('This browser can\u2019t share your location.');
    drawFinder('Finding your location\u2026');
    navigator.geolocation.getCurrentPosition(function(position) {
        here = L.latLng(position.coords.latitude, position.coords.longitude);
        showList();
        visitorAt(here);
        drawFinder('');
    }, function(error) {
        drawFinder(error.code === 1 ? 'Location is blocked. Allow it in your browser to see when to leave.' : 'Your location wasn\u2019t found. Please try again.');
    }, {timeout: 15000, maximumAge: 60000});
}

function openFinder() {
    drawFinder('');
    if (!finder.open) finder.showModal();
}
finderButton.addEventListener('click', openFinder);
finder.addEventListener('click', function(e) { if (e.target === finder) finder.close(); });


// ---------- Start ----------
function refreshMine() {
    finderButton.textContent = wisconsinDay(0).getDay() === 5 && daysToFriday() === 0 ? 'Jumu\u2019ah today: which can I make?' : 'Which Jumu\u2019ah can I make?';
    if (!mineCard.contains(document.activeElement)) drawMine();
}
refreshMine();
drawNews();
setInterval(refreshMine, 60000);
if (location.hash === '#jumuah') openFinder();

fetch('data/updates.json').then(function(answer) { return answer.ok ? answer.json() : {}; }).then(function(news) {
    updates = news.masjids || {};
    refreshMine();
    drawNews();
}).catch(function(error) { console.warn('data/updates.json was not read:', error.message); });
