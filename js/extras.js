// Quran reader, resources, Islamic dates, tasbih counter and the author's contact.
// Uses make(), remember(), hijri(), masjids and writeTo() from script.js.

// ---------- Quran ----------
var quranService = 'https://api.alquran.cloud/v1/';
var translations = [
    ['en.sahih', 'English: Saheeh International'],
    ['en.yusufali', 'English: Yusuf Ali'],
    ['en.pickthall', 'English: Pickthall'],
    ['ps.abdulwali', 'Pashto: Abdul Wali'],
    ['dari', 'Dari: Muhammad Anwar Badakhshani'],
    ['ur.jalandhry', 'Urdu: Jalandhry'],
    ['es.cortes', 'Spanish: Cortes'],
    ['so.abduh', 'Somali: Abduh'],
    ['sq.ahmeti', 'Albanian: Ahmeti'],
    ['tr.diyanet', 'Turkish: Diyanet'],
    ['my.ghazi', 'Burmese: Ghazi'],
    ['bn.bengali', 'Bengali: Muhiuddin Khan'],
    ['fr.hamidullah', 'French: Hamidullah'],
    ['id.indonesian', 'Indonesian']
];
var dailyVerses = ['2:152', '2:153', '2:186', '2:255', '2:286', '3:139', '3:200', '4:36', '5:8', '7:56', '13:28', '14:7',
    '16:90', '16:97', '17:23', '20:114', '25:63', '29:69', '30:21', '31:17', '33:41', '39:53', '40:60', '41:34', '49:10',
    '49:13', '50:16', '57:4', '64:11', '65:3', '94:6'];
var surahSelect = document.getElementById('surah');
var translationSelect = document.getElementById('translation');
var reader = document.getElementById('reader');
var player = new Audio();
var playing = null;         // the verse being recited
var quranStarted = false;
var latest = 0;             // number of the last request, so that a slow old answer is ignored

function ask(path) {
    return fetch(quranService + path).then(function(answer) {
        if (!answer.ok) throw new Error('Quran service: ' + answer.status);
        return answer.json();
    }).then(function(answer) { return answer.data; });
}

// A surah in Arabic and in the chosen translation. Dari comes from another service, so give it the same form
function askSurah(number, translation) {
    if (translation !== 'dari') return ask('surah/' + number + '/editions/quran-uthmani,' + translation);
    var dari = fetch('https://quranenc.com/api/v1/translation/sura/dari_badkhashani/' + number).then(function(answer) {
        if (!answer.ok) throw new Error('QuranEnc: ' + answer.status);
        return answer.json();
    });
    return Promise.all([ask('surah/' + number + '/quran-uthmani'), dari]).then(function(both) {
        return [both[0], {
            edition: {language: 'prs', direction: 'rtl'},
            ayahs: both[1].result.map(function(ayah) { return {text: ayah.translation}; })
        }];
    });
}

function noQuran(place, retry) {
    place.textContent = '';
    var message = make('p', 'note', 'The Quran text didn\u2019t load. Check your connection, or read on ');
    var other = make('a', '', 'Quran.com');
    other.href = 'https://quran.com';
    other.target = '_blank';
    other.rel = 'noopener';
    var again = make('button', '', 'Try again');
    again.type = 'button';
    again.addEventListener('click', retry);
    message.append(other, '. ', again);
    place.append(message);
}

function arabic(text, className) {
    var line = make('p', 'arabic' + (className ? ' ' + className : ''), text);
    line.lang = 'ar';
    return line;
}

function meaning(text, edition) {
    var line = make('p', 'meaning', text);
    line.lang = edition.language;
    line.dir = edition.direction || 'ltr';
    return line;
}

// The service puts the bismillah in front of verse 1; show it on its own line instead
function splitBismillah(text) {
    var words = text.replace(/^\uFEFF/, '').split(' ');
    var bare = words.slice(0, 4).join(' ').replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '').replace(/\u0671/g, '\u0627');
    if (bare !== '\u0628\u0633\u0645 \u0627\u0644\u0644\u0647 \u0627\u0644\u0631\u062D\u0645\u0646 \u0627\u0644\u0631\u062D\u064A\u0645' || words.length < 5) return null;
    return [words.slice(0, 4).join(' '), words.slice(4).join(' ')];
}

function stopPlaying() {
    player.pause();
    if (!playing) return;
    playing.classList.remove('playing');
    playing.querySelector('button').textContent = 'Listen';
    playing = null;
}

function play(verse) {
    stopPlaying();
    playing = verse;
    verse.classList.add('playing');
    verse.querySelector('button').textContent = 'Stop';
    player.src = 'https://cdn.islamic.network/quran/audio/64/ar.alafasy/' + verse.dataset.number + '.mp3';
    player.play().catch(function(error) {
        if (error.name === 'AbortError' || playing !== verse) return;
        stopPlaying();
        verse.querySelector('button').textContent = 'Couldn\u2019t play. Try again';
    });
}

player.addEventListener('ended', function() {
    var next = playing && playing.nextElementSibling;
    if (!next) return stopPlaying();
    play(next);
    if (tab === 'quran') next.scrollIntoView({block: 'nearest'});
});

function readSurah() {
    stopPlaying();
    var request = ++latest;
    var number = surahSelect.value;
    remember('surah', number);
    remember('translation', translationSelect.value);
    reader.textContent = '';
    reader.append(make('p', 'note', 'Loading\u2026'));
    askSurah(number, translationSelect.value).then(function(both) {
        if (request !== latest) return;
        var surah = both[0];
        reader.textContent = '';
        reader.append(make('h2', '', surah.englishName),
            make('p', 'note', surah.englishNameTranslation + ' \u00b7 ' + surah.numberOfAyahs + ' verses \u00b7 ' + surah.revelationType));
        surah.ayahs.forEach(function(ayah, i) {
            var text = ayah.text;
            var parts = i === 0 && surah.number !== 1 ? splitBismillah(text) : null;
            if (parts) {
                reader.append(arabic(parts[0], 'bismillah'));
                text = parts[1];
            }
            var verse = make('div', 'ayah');
            verse.dataset.number = ayah.number;
            var listen = make('button', '', 'Listen');
            listen.type = 'button';
            listen.setAttribute('aria-label', 'Listen to verse ' + ayah.numberInSurah);
            listen.addEventListener('click', function() { playing === verse ? stopPlaying() : play(verse); });
            verse.append(arabic(text), meaning(ayah.numberInSurah + '. ' + both[1].ayahs[i].text, both[1].edition), listen);
            reader.append(verse);
        });
    }).catch(function() {
        if (request === latest) noQuran(reader, readSurah);
    });
}

function dailyVerse() {
    var place = document.getElementById('verse');
    var day = Math.floor(wisconsinDay(0).getTime() / 86400000);
    ask('ayah/' + dailyVerses[day % dailyVerses.length] + '/editions/quran-uthmani,en.sahih').then(function(both) {
        var words = both[1].text;
        // a quotation that starts or ends in another verse leaves a single quote mark here
        if (words.split('"').length % 2 === 0) words = words.replace('"', '');
        place.append(arabic(both[0].text), meaning(words, both[1].edition),
            make('p', 'where', both[0].surah.englishName + ' ' + both[0].surah.number + ':' + both[0].numberInSurah + ' \u00b7 Saheeh International'));
    }).catch(function() { place.hidden = true; });
}

function startQuran() {
    if (quranStarted) return;
    quranStarted = true;
    translations.forEach(function(t) { translationSelect.add(new Option(t[1], t[0])); });
    translationSelect.value = remember('translation') || 'en.sahih';
    if (!translationSelect.value) translationSelect.value = 'en.sahih';
    dailyVerse();
    loadSurahs();
}

function loadSurahs() {
    ask('surah').then(function(surahs) {
        surahs.forEach(function(s) { surahSelect.add(new Option(s.number + '. ' + s.englishName, s.number)); });
        surahSelect.value = remember('surah') || '1';
        if (!surahSelect.value) surahSelect.value = '1';
        readSurah();
    }).catch(function() { noQuran(reader, loadSurahs); });
}

surahSelect.addEventListener('change', readSurah);
translationSelect.addEventListener('change', readSurah);


// ---------- Islamic dates ----------
var specialDays = {
    '1/1': 'Islamic New Year', '1/10': 'Day of Ashura', '9/1': 'First day of Ramadan',
    '10/1': 'Eid al-Fitr', '12/9': 'Day of Arafah', '12/10': 'Eid al-Adha'
};

function drawDates() {
    var place = document.getElementById('dates');
    place.textContent = '';
    var now = wisconsinDay(0);
    var start = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate(), 12);
    place.append(make('h2', '', 'Islamic dates'), make('p', 'big', hijri(now)));
    var table = make('table');
    var found = {};
    for (var i = 0; i < 360; i++) {
        var date = new Date(start + i * 86400000);
        var parts = hijriParts(wisconsinDay(i));
        var name = specialDays[parts.month + '/' + parts.day];
        if (!name || found[name]) continue;
        found[name] = true;
        var line = table.insertRow();
        var head = make('th', '', name);
        head.scope = 'row';
        line.append(head);
        var cell = line.insertCell();
        cell.textContent = date.toLocaleDateString('en-US', {timeZone: 'UTC', weekday: 'short', month: 'short', day: 'numeric', year: 'numeric'});
        cell.append(make('small', '', i === 0 ? 'today' : i === 1 ? 'tomorrow' : 'in ' + i + ' days'));
    }
    place.append(table, make('p', 'note', 'Expected dates from the Umm al-Qura calendar. Your masjid may announce a different day, based on moon sighting. Each Islamic day begins at sunset the evening before.'));
}


// ---------- Ramadan and the clock change ----------
// Both cards use the masjid chosen in the Ramadan card
var cardMasjid = null;

function drawRamadanCard() {
    var place = document.getElementById('ramadan-card');
    cardMasjid = chosen || cardMasjid || mine || masjids.filter(isSaved)[0] || masjids.filter(function(m) { return m.id === 'islamic-center-of-madison'; })[0];
    var month = ramadan();
    var select = make('select');
    masjids.forEach(function(m) { select.add(new Option(m.name, m.id)); });
    select.value = cardMasjid.id;
    select.addEventListener('change', function() {
        cardMasjid = masjids.filter(function(m) { return m.id === select.value; })[0];
    });
    var label = make('label', 'pick', 'Masjid');
    label.append(select);
    place.textContent = '';
    place.append(make('h2', '', 'Ramadan ' + month.year),
        make('p', '', month.first > 0 ? 'Expected to begin on ' + dayName(month.first) + ', in ' + month.first + (month.first === 1 ? ' day.' : ' days.')
            : 'Today is day ' + (1 - month.first) + '. Ramadan Mubarak!'),
        label, plainButton('See suhoor and iftar times', 'write', function() { showRamadan(cardMasjid); }));
}

// Hours between Wisconsin and UTC on a day counted from today
function clockOffset(add) {
    var day = wisconsinDay(add);
    return new Intl.DateTimeFormat('en-US', {timeZone: zone, timeZoneName: 'shortOffset'})
        .formatToParts(Date.UTC(day.getFullYear(), day.getMonth(), day.getDate(), 18))
        .filter(function(part) { return part.type === 'timeZoneName'; })[0].value;
}

function drawClockCard() {
    var place = document.getElementById('clock-card');
    var change = 1;
    while (change < 370 && clockOffset(change) === clockOffset(change - 1)) change++;
    place.hidden = change === 370;      // the clocks no longer change
    if (place.hidden) return;
    var summer = clockOffset(0) === 'GMT-5';
    place.textContent = '';
    place.append(make('h2', '', 'Daylight saving time'),
        make('p', '', 'It is ' + (summer ? 'on' : 'off') + ' now. Clocks go ' + (summer ? 'back' : 'forward') + ' one hour on ' + dayName(change) + '.'),
        make('p', '', 'You don\u2019t need to change anything: prayer times, Ramadan times and the azan alert adjust by themselves.'),
        plainButton('See the times around the change', 'write', function() {
            showTimes(cardMasjid, 'Clocks go ' + (summer ? 'back' : 'forward') + ' one hour on ' + dayName(change) + '. These times already include it. ISNA method, ' + asrName() + ' Asr.',
                Math.max(0, change - 4), change + 4, ['Day'].concat(prayers.map(function(p) { return p[0]; })), prayers.map(function(p) { return p[1]; }));
        }),
        make('p', 'note', 'Jumu\u2019ah and iqamah times are set by each masjid, and many change them around this date.'));
}


// ---------- Tasbih ----------
var beads = 0;

function drawBeads() {
    var step = beads <= 33 ? [beads, 'SubhanAllah'] : beads <= 66 ? [beads - 33, 'Alhamdulillah'] : [beads - 66, 'Allahu Akbar'];
    document.getElementById('bead-count').textContent = step[0];
    document.getElementById('bead-text').textContent = step[1];
}

document.getElementById('bead').addEventListener('click', function() {
    beads = beads === 100 ? 1 : beads + 1;      // 33, 33 and 34
    drawBeads();
});
document.getElementById('bead-reset').addEventListener('click', function() {
    beads = 0;
    drawBeads();
});


// ---------- Links ----------
var resources = [
    ['Quran, hadith and dua', [
        ['Quran.com', 'https://quran.com', 'Quran with translations, tafsir and recitation'],
        ['QuranicAudio', 'https://quranicaudio.com', 'Recitations by many reciters, free to download'],
        ['Sunnah.com', 'https://sunnah.com', 'Search the main hadith collections in Arabic and English'],
        ['Fortress of the Muslim', 'https://sunnah.com/hisn', 'Hisn al-Muslim: duas for every part of the day']
    ]],
    ['Learn', [
        ['Yaqeen Institute', 'https://yaqeeninstitute.org', 'Articles, videos and lessons on Islam today'],
        ['SeekersGuidance', 'https://seekersguidance.org', 'Free online courses and answers to questions'],
        ['WhyIslam', 'https://www.whyislam.org', 'An introduction for anyone new to Islam']
    ]],
    ['Daily life', [
        ['Qibla Finder', 'https://qiblafinder.withgoogle.com', 'See the direction of the Kaaba with your phone'],
        ['Zabihah', 'https://www.zabihah.com', 'Halal restaurants and shops near you'],
        ['IslamicFinder', 'https://www.islamicfinder.org', 'Prayer times and the Islamic calendar for any city']
    ]],
    ['Help and support', [
        ['Khalil Center', 'https://khalilcenter.com', 'Counseling and mental health care for Muslims'],
        ['Naseeha', 'https://www.naseeha.org', 'A confidential mental health helpline'],
        ['ICNA Relief', 'https://icnarelief.org', 'Food, shelter and disaster help across the USA']
    ]],
    ['In Wisconsin', [
        ['Wisconsin Muslim Journal', 'https://wisconsinmuslimjournal.org', 'News and stories from Muslims in the state'],
        ['Milwaukee Muslim Women\u2019s Coalition', 'https://mmwconline.org', 'Programs, events and the Islamic Resource Center'],
        ['Islamic Society of Milwaukee', 'https://www.ismonline.org', 'Services, schools and events in the Milwaukee area']
    ]]
];

resources.forEach(function(group) {
    var links = make('ul', 'links');
    group[1].forEach(function(site) {
        var a = make('a');
        a.href = site[1];
        a.target = '_blank';
        a.rel = 'noopener';
        a.append(make('b', '', site[0]), make('span', '', site[2]));
        var item = make('li');
        item.append(a);
        links.append(item);
    });
    document.getElementById('links').append(make('h2', 'group-title', group[0]), links);
});


// ---------- Author ----------
document.getElementById('write').href = writeTo('My Masjid: an idea');


// ---------- The map in numbers ----------
function countOf(test) { return masjids.filter(test).length; }

(function() {
    var cities = {};
    masjids.forEach(function(m) { cities[m.city] = true; });
    [[masjids.length, 'masjids and centers'], [Object.keys(cities).length, 'cities and towns'],
        [countOf(function(m) { return m.jumuah.length; }), 'with Jumu\u2019ah times'],
        [countOf(function(m) { return m.services.indexOf('school') !== -1; }), 'with children\u2019s classes']
    ].forEach(function(fact) {
        var item = make('li');
        item.append(make('b', '', String(fact[0])), make('span', '', fact[1]));
        document.getElementById('numbers').append(item);
    });
    document.getElementById('checked').textContent = 'Details last checked on ' + detailsChecked + '.';
})();


// ---------- Install as an app ----------
// Android and desktop browsers offer a prompt; on iPhone the visitor does it from the Share menu
var installPrompt = null;
var installButton = document.getElementById('install');

if (window.matchMedia('(display-mode: standalone)').matches || navigator.standalone) document.getElementById('install-card').hidden = true;

window.addEventListener('beforeinstallprompt', function(e) {
    e.preventDefault();
    installPrompt = e;
    installButton.hidden = false;
    document.getElementById('install-help').hidden = true;
});
installButton.addEventListener('click', function() {
    if (!installPrompt) return;
    installPrompt.prompt();
    installPrompt = null;
    installButton.hidden = true;
});
window.addEventListener('appinstalled', function() { document.getElementById('install-card').hidden = true; });

// Keeps the app working without a connection, see sw.js
if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) {
    navigator.serviceWorker.register('sw.js').catch(function() {});
}


// ---------- Open the right page ----------
function pageOpened(name) {
    if (name === 'quran') startQuran();
    if (name === 'more') {
        drawRamadanCard();
        drawDates();
        drawClockCard();
    }
}
document.addEventListener('tab', function(e) { pageOpened(e.detail); });
pageOpened(tab);
