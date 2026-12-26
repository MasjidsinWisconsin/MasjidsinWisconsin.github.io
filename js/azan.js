// Azan alert: plays the opening takbirs at the prayer times the visitor chooses.
// A web page can only do this while it is open; phones stop it in the background.
// The recordings are cut after 2 or 4 takbirs; the About page names their authors.
// To add a voice: put NAME-2.mp3 and NAME-4.mp3 in audio/, and add it here, in sw.js and on the About page.
// Uses make(), plainButton(), remember(), prayerTimes(), clock() and masjids from script.js, stopPlaying() from extras.js.

var azanVoices = [['mustafa', 'Hafiz Mustafa \u00d6zcan'], ['makkah', 'Makkah'], ['shalqar', 'Shalqar masjid'], ['azeez', 'Aaqib Azeez']];
var azan = {on: false, voice: 'mustafa', picked: false, count: 2, place: 'islamic-center-of-madison', prayers: ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'], before: 0, awake: false, spot: null};
try { Object.assign(azan, JSON.parse(remember('azan')) || {}); } catch (e) {}

// Earlier defaults were saved for everyone; keep them only for those who chose a voice or a number of takbirs
if (!azan.picked) {
    azan.voice = 'mustafa';
    azan.count = 2;
}
if (!azanVoices.some(function(voice) { return voice[0] === azan.voice; })) azan.voice = azanVoices[0][0];

var azanBox = document.getElementById('azan');
var azanButton = document.getElementById('azan-open');
var azanBanner = document.getElementById('azan-banner');
var azanSound = new Audio();
var azanFiles = {};         // the recordings, kept in memory so that they start at once
var azanLast = Date.now();  // everything up to this moment has been dealt with

function saveAzan() {
    remember('azan', JSON.stringify(azan));
    azanButton.setAttribute('aria-pressed', String(azan.on));
    azanButton.setAttribute('aria-label', azan.on ? 'Azan alert is on. Change it' : 'Set up the azan alert');
    azanButton.title = azan.on ? 'Azan alert is on' : 'Azan alert';
    drawNextAzan();
    keepAwake();
}

function azanFile() { return azan.voice + '-' + azan.count; }

function loadAzan() {
    return Promise.all([2, 4].map(function(count) {
        var name = azan.voice + '-' + count;
        if (azanFiles[name]) return null;
        return fetch('audio/' + name + '.mp3').then(function(answer) {
            if (!answer.ok) throw new Error('Azan: ' + answer.status);
            return answer.blob();
        }).then(function(blob) { azanFiles[name] = URL.createObjectURL(blob); });
    }));
}

// The place the times are for: a masjid, or the visitor's own spot in their own time zone
function azanPlace() {
    if (azan.place === 'here' && azan.spot) {
        return {name: 'My location', latlng: L.latLng(azan.spot[0], azan.spot[1]), zone: Intl.DateTimeFormat().resolvedOptions().timeZone};
    }
    return masjids.filter(function(m) { return m.id === azan.place; })[0] || masjids[0];
}

// Alerts for today and tomorrow, in order
function azanAlerts() {
    var place = azanPlace();
    var alerts = [];
    [0, 1].forEach(function(add) {
        var times = prayerTimes(place, add);
        prayers.forEach(function(prayer) {
            if (azan.prayers.indexOf(prayer[1]) === -1) return;
            alerts.push({name: prayer[0], prayer: times[prayer[1]], at: times[prayer[1]].getTime() - azan.before * 60000, place: place});
        });
    });
    return alerts;
}

function playAzan() {
    stopPlaying();      // a Quran recitation
    return loadAzan().then(function() {
        azanSound.muted = false;
        azanSound.src = azanFiles[azanFile()];
        return azanSound.play();
    });
}

function stopAzan() {
    azanSound.pause();
    azanBanner.hidden = true;
}

function announce(alert) {
    azanBanner.textContent = '';
    var words = make('div');
    words.append(make('b', '', azan.before ? alert.name + ' is in ' + azan.before + ' minutes' : 'It is time for ' + alert.name),
        make('span', '', clock(alert.prayer, alert.place.zone) + ' \u00b7 ' + alert.place.name));
    var button = plainButton('Stop', '', stopAzan);
    azanBanner.append(words, button);
    azanBanner.hidden = false;
    playAzan().catch(function() {
        // the browser wants a tap before it lets a page make a sound
        button.replaceWith(plainButton('Play', '', function() { playAzan().catch(function() {}); }), plainButton('Close', '', stopAzan));
    });
}
azanSound.addEventListener('ended', function() {
    var button = azanBanner.querySelector('button');
    if (button) button.textContent = 'Close';
});

setInterval(function() {
    var now = Date.now();
    if (azan.on) {
        // not for a prayer that went by while the device was asleep
        var due = azanAlerts().filter(function(alert) { return alert.at > azanLast && alert.at <= now && now - alert.at < 120000; })[0];
        if (due) announce(due);
    }
    azanLast = now;
    if (azanBox.open) drawNextAzan();
}, 5000);

// After the page opens, the first tap gives permission for sound later on
document.addEventListener('pointerdown', function() {
    if (!azan.on || !azanFiles[azanFile()] || !azanSound.paused) return;
    azanSound.muted = true;
    azanSound.src = azanFiles[azanFile()];
    azanSound.play().then(function() {
        if (!azanSound.muted) return;       // the real azan started meanwhile
        azanSound.pause();
        azanSound.muted = false;
    }).catch(function() {});
}, {once: true});

// Keep the screen on, so that a phone on a table can still play the azan
var awakeLock = null;

function keepAwake() {
    if (!('wakeLock' in navigator)) return;
    var wanted = azan.on && azan.awake && document.visibilityState === 'visible';
    if (wanted && !awakeLock) {
        navigator.wakeLock.request('screen').then(function(lock) {
            awakeLock = lock;
            lock.addEventListener('release', function() { awakeLock = null; });
            if (!azan.on || !azan.awake) lock.release();
        }).catch(function() {});
    } else if (!wanted && awakeLock) awakeLock.release();
}
document.addEventListener('visibilitychange', keepAwake);


// ---------- Settings ----------
var azanNext = make('p', 'azan-next');
azanNext.setAttribute('role', 'status');

function drawNextAzan() {
    var next = azanAlerts().filter(function(alert) { return alert.at > Date.now(); })[0];
    var text = !azan.on ? 'The azan alert is off.' : !next ? 'Choose at least one prayer.'
        : 'Next: ' + next.name + ', ' + clock(new Date(next.at), next.place.zone) + ' \u00b7 ' + next.place.name;
    if (azanNext.textContent !== text) azanNext.textContent = text;
}

function choice(label, options, value, change) {
    var line = make('label', 'azan-line', label);
    var select = make('select');
    options.forEach(function(option) { select.add(new Option(option[1], option[0])); });
    select.value = String(value);
    select.addEventListener('change', function() { change(select.value, select); });
    line.append(select);
    return line;
}

function tick(label, on, change) {
    var line = make('label', 'azan-tick');
    var box = make('input');
    box.type = 'checkbox';
    box.checked = on;
    box.addEventListener('change', function() { change(box.checked); });
    line.append(box, label);
    return line;
}

function drawAzan() {
    var message = make('p', 'note');
    message.setAttribute('role', 'status');

    var power = plainButton('', 'azan-power', function() {
        azan.on = !azan.on;
        saveAzan();
        drawAzan();
        if (azan.on) playAzan().catch(function() { stopAzan(); });      // lets them hear it, and allows sound later
        else stopAzan();
        azanBox.querySelector('.azan-power').focus();
    });
    power.textContent = azan.on ? 'Turn the azan off' : 'Turn the azan on';

    var places = [['here', 'My location (local time)']].concat(masjids.map(function(m) { return [m.id, m.name]; }));
    var place = choice('Prayer times for', places, azanPlace().id || 'here', function(value, select) {
        message.textContent = '';
        if (value !== 'here') {
            azan.place = value;
            return saveAzan();
        }
        var before = azanPlace().id || 'here';
        message.textContent = 'Finding your location\u2026';
        if (!navigator.geolocation) {
            select.value = before;
            message.textContent = 'This browser can\u2019t share your location. Choose the masjid closest to you.';
            return;
        }
        navigator.geolocation.getCurrentPosition(function(position) {
            azan.place = 'here';
            azan.spot = [position.coords.latitude, position.coords.longitude];
            message.textContent = 'Using your location and your device\u2019s time zone. It is stored only on this device.';
            saveAzan();
            visitorAt(L.latLng(azan.spot[0], azan.spot[1]));
        }, function() {
            select.value = before;
            message.textContent = 'Your location wasn\u2019t found or is blocked. Choose the masjid closest to you.';
        }, {timeout: 15000, maximumAge: 600000});
    });

    var which = make('fieldset');
    which.append(make('legend', '', 'Play at'));
    prayers.forEach(function(prayer) {
        if (prayer[1] === 'sunrise') return;
        which.append(tick(prayer[0], azan.prayers.indexOf(prayer[1]) !== -1, function(on) {
            azan.prayers = azan.prayers.filter(function(key) { return key !== prayer[1]; }).concat(on ? prayer[1] : []);
            saveAzan();
        }));
    });

    var buttons = make('div', 'month-actions');
    buttons.append(plainButton('Listen', '', function() {
        playAzan().catch(function() { message.textContent = 'The sound didn\u2019t play. Check your connection and volume, then try again.'; });
    }), plainButton('Done', '', function() { azanBox.close(); }));

    azanBox.textContent = '';
    azanBox.append(make('h2', '', 'Azan alert'), azanNext, power, place, message,
        choice('Voice', azanVoices, azan.voice, function(value) { azan.voice = value; azan.picked = true; saveAzan(); playAzan().catch(function() {}); }),
        choice('Allahu Akbar', [[2, '2 times'], [4, '4 times']], azan.count, function(value) { azan.count = Number(value); azan.picked = true; saveAzan(); }),
        choice('When', [[0, 'At the prayer time'], [5, '5 minutes before'], [10, '10 minutes before'], [15, '15 minutes before'], [30, '30 minutes before']],
            azan.before, function(value) { azan.before = Number(value); saveAzan(); }),
        which);
    if ('wakeLock' in navigator) azanBox.append(tick('Keep the screen on while the app is open', azan.awake, function(on) { azan.awake = on; saveAzan(); }));
    azanBox.append(make('p', 'note', 'The azan plays only while this app is open on your screen. If the phone is locked or the app is closed, it stays silent, so don\u2019t rely on it alone to wake up for Fajr.'), buttons);
    drawNextAzan();
}

// Opened from the bell, or with a masjid or the visitor's location (away) chosen
function openAzan(masjid) {
    if (masjid) {
        azan.place = masjid.id || 'here';
        if (!masjid.id) azan.spot = [masjid.latlng.lat, masjid.latlng.lng];
        saveAzan();
    }
    drawAzan();
    loadAzan().catch(function() {});
    azanBox.showModal();
}
azanButton.addEventListener('click', function() { openAzan(); });
azanBox.addEventListener('click', function(e) { if (e.target === azanBox) azanBox.close(); });
azanBox.addEventListener('close', function() { if (azanBanner.hidden) azanSound.pause(); });

saveAzan();
if (azan.on) loadAzan().catch(function() {});
