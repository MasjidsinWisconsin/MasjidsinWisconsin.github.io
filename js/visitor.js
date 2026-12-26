// Visitors outside Wisconsin: says that their masjid isn't in the app yet, and shows prayer times for where they are.
// The location is asked for only when the visitor taps a button; before that, only the device's time zone is used.
// Uses make(), plainButton(), remember(), timesTable(), showMonth(), showTab(), drawHeader(), masjids and away from script.js, openAzan() from azan.js.

// Border of the state with its part of the lakes, [longitude, latitude], simplified from US Census TIGERweb
var wisconsinBorder = [[-89.555,46.228],[-90.121,46.337],[-90.119,46.359],[-90.217,46.502],[-90.273,46.505],[-90.277,46.524],[-90.317,46.517],[-90.309,46.537],[-90.332,46.553],[-90.393,46.532],[-90.418,46.566],[-89.957,47.291],[-90.655,47.31],[-91.5,46.913],[-92.02,46.704],[-92.089,46.749],[-92.138,46.74],[-92.149,46.715],[-92.189,46.718],[-92.205,46.698],[-92.176,46.686],[-92.207,46.652],[-92.271,46.651],[-92.292,46.666],[-92.294,46.074],[-92.333,46.063],[-92.352,46.016],[-92.429,46.024],[-92.47,45.974],[-92.525,45.984],[-92.55,45.968],[-92.552,45.952],[-92.639,45.934],[-92.639,45.925],[-92.708,45.895],[-92.74,45.846],[-92.765,45.83],[-92.758,45.807],[-92.785,45.764],[-92.869,45.718],[-92.889,45.641],[-92.884,45.575],[-92.823,45.561],[-92.773,45.568],[-92.746,45.553],[-92.725,45.539],[-92.727,45.514],[-92.647,45.44],[-92.65,45.399],[-92.703,45.358],[-92.705,45.327],[-92.762,45.288],[-92.752,45.219],[-92.767,45.185],[-92.752,45.174],[-92.74,45.116],[-92.803,45.062],[-92.762,45.024],[-92.769,44.972],[-92.751,44.937],[-92.775,44.898],[-92.766,44.836],[-92.808,44.751],[-92.632,44.649],[-92.622,44.615],[-92.569,44.603],[-92.549,44.568],[-92.519,44.575],[-92.439,44.553],[-92.336,44.554],[-92.314,44.538],[-92.291,44.485],[-92.231,44.444],[-92.056,44.403],[-91.967,44.364],[-91.919,44.323],[-91.925,44.292],[-91.896,44.275],[-91.893,44.231],[-91.875,44.201],[-91.808,44.159],[-91.722,44.13],[-91.707,44.104],[-91.682,44.097],[-91.592,44.031],[-91.439,44.001],[-91.367,43.937],[-91.284,43.847],[-91.244,43.775],[-91.273,43.667],[-91.262,43.642],[-91.269,43.615],[-91.232,43.582],[-91.243,43.54],[-91.217,43.512],[-91.216,43.481],[-91.233,43.455],[-91.198,43.395],[-91.215,43.366],[-91.204,43.35],[-91.107,43.314],[-91.058,43.255],[-91.178,43.129],[-91.179,43.067],[-91.146,42.961],[-91.145,42.906],[-91.101,42.883],[-91.094,42.831],[-91.079,42.828],[-91.054,42.738],[-90.949,42.686],[-90.709,42.636],[-90.645,42.541],[-90.643,42.508],[-88.777,42.492],[-87.02,42.493],[-87.147,43.38],[-87.114,43.734],[-87.013,44.132],[-86.686,44.881],[-86.5,45.081],[-86.25,45.236],[-86.754,45.444],[-87.101,45.444],[-87.171,45.353],[-87.315,45.241],[-87.406,45.202],[-87.443,45.076],[-87.66,45.108],[-87.684,45.144],[-87.736,45.172],[-87.742,45.197],[-87.726,45.209],[-87.687,45.298],[-87.648,45.339],[-87.657,45.369],[-87.694,45.39],[-87.754,45.349],[-87.833,45.352],[-87.85,45.34],[-87.869,45.366],[-87.888,45.355],[-87.849,45.404],[-87.862,45.434],[-87.813,45.464],[-87.793,45.5],[-87.803,45.538],[-87.834,45.562],[-87.792,45.563],[-87.777,45.588],[-87.781,45.615],[-87.824,45.648],[-87.824,45.662],[-87.782,45.673],[-87.782,45.683],[-87.81,45.71],[-87.855,45.727],[-87.877,45.754],[-87.963,45.758],[-87.99,45.772],[-87.981,45.777],[-87.991,45.795],[-88.072,45.78],[-88.13,45.81],[-88.135,45.822],[-88.07,45.873],[-88.101,45.882],[-88.102,45.922],[-88.192,45.953],[-88.237,45.948],[-88.247,45.964],[-88.327,45.955],[-88.381,45.992],[-88.416,45.975],[-88.459,46.0],[-88.489,45.991],[-88.515,46.02],[-88.588,46.005],[-88.601,46.018],[-88.616,45.988],[-88.671,45.989],[-88.663,45.993],[-88.679,46.014],[-88.718,46.013],[-88.739,46.027],[-88.78,46.015],[-88.779,46.032],[-88.796,46.034],[-88.796,46.024],[-88.816,46.021],[-89.092,46.138]];

function inWisconsin(spot) {
    var inside = false;
    wisconsinBorder.forEach(function(a, i) {
        var b = wisconsinBorder[(i || wisconsinBorder.length) - 1];
        if ((a[1] > spot.lat) !== (b[1] > spot.lat) && spot.lng < (b[0] - a[0]) * (spot.lat - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
    });
    return inside;
}

var awayCard = document.getElementById('away');
var deviceZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
// UTC: some browsers hide the real time zone this way
var zoneFits = ['America/Chicago', 'America/Menominee', 'US/Central', 'CST6CDT', 'UTC', 'Etc/UTC', undefined].indexOf(deviceZone) !== -1;

// Called with the visitor's location, also from "Near me" and the azan settings
function visitorAt(spot) {
    // a listed masjid close by counts too: one of them is across the river in Minnesota
    var covered = inWisconsin(spot) || masjids.some(function(m) { return spot.distanceTo(m.latlng) < 16000; });
    away = covered ? null : {name: 'Your location', city: 'Your location', latlng: spot, zone: deviceZone};
    remember('away', covered ? '' : spot.lat + ',' + spot.lng);
    awayCard.hidden = covered;
    if (away) drawAway();
    drawHeader();
}

function findVisitor(message) {
    if (!navigator.geolocation) {
        message.textContent = 'This browser can\u2019t share your location.';
        return;
    }
    message.textContent = 'Finding your location\u2026';
    navigator.geolocation.getCurrentPosition(function(position) {
        visitorAt(L.latLng(position.coords.latitude, position.coords.longitude));
    }, function(error) {
        message.textContent = error.code === 1 ? 'Location is blocked. Allow it in your browser to see your prayer times.' : 'Your location wasn\u2019t found. Please try again.';
    }, {timeout: 15000, maximumAge: 600000});
}

function drawAway() {
    var message = make('p', 'note');
    message.setAttribute('role', 'status');
    var close = plainButton('\u00d7', 'away-close', function() { awayCard.hidden = true; });
    close.setAttribute('aria-label', 'Hide this message');
    awayCard.textContent = '';
    awayCard.append(close, make('h2', '', 'Your masjid isn\u2019t in this app yet'),
        make('p', '', (away ? 'You are outside Wisconsin' : 'It looks like you are outside Wisconsin') +
            ', and this app only lists masjids there for now. You can still use the standard prayer times for your location, and the other resources here.'));
    if (away) {
        var times = make('div', 'prayers');
        times.append(make('h3', '', 'Prayer start times today'), timesTable(away, 0),
            plainButton('See the next 30 days', 'month-button', function() { showMonth(away); }),
            plainButton('Set the azan for these times', 'month-button', function() { openAzan(away); }));
        awayCard.append(times, make('p', 'note', 'Calculated with the ISNA method, which is used in North America. Masjids in your area may use another method, so check with them, above all for Fajr and Isha.'));
    } else {
        awayCard.append(plainButton('Show prayer times for my location', 'write', function() { findVisitor(message); }));
    }
    var others = make('div', 'away-links');
    others.append(plainButton('Read the Quran', '', function() { openTab('quran'); }), plainButton('Resources', '', function() { openTab('more'); }));
    if (away) others.append(plainButton('Update my location', '', function() { findVisitor(message); }));
    awayCard.append(message, others);
    awayCard.hidden = false;
}

setInterval(function() {
    if (away && !awayCard.hidden) awayCard.querySelector('.times').replaceWith(timesTable(away, 0));
}, 30000);

(function() {
    var last = (remember('away') || '').split(',').map(Number);
    if (last.length === 2) visitorAt(L.latLng(last[0], last[1]));
    else if (!zoneFits) drawAway();
    // Visitors who allowed their location before are not asked again
    if (navigator.permissions && navigator.geolocation) navigator.permissions.query({name: 'geolocation'}).then(function(answer) {
        if (answer.state === 'granted') navigator.geolocation.getCurrentPosition(function(position) {
            visitorAt(L.latLng(position.coords.latitude, position.coords.longitude));
        }, function() {}, {timeout: 15000, maximumAge: 600000});
    }).catch(function() {});
})();
