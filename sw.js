// Lets the app open without a connection.
// The app's own files: newest from the network, or the stored copy when offline.
// Photos and Quran text: the stored copy first, because they don't change.
// Map tiles and recitations are not stored.
// Raise the version, here and in index.html (?v=), after changing a css or js file or replacing a photo.
var version = 6;
var store = 'masjids-' + version;
var files = [
    './', 'privacy.html', 'manifest.webmanifest',
    'css/leaflet.css', 'css/MarkerCluster.css', 'css/style.css',
    'css/fonts/amiri-quran.woff2', 'css/fonts/el-messiri-700.woff2',
    'js/leaflet.js', 'js/smooth-wheel.js', 'js/leaflet.markercluster.js', 'js/adhan.min.js',
    'js/Masjids_Location.js', 'js/masjid-details.js', 'js/script.js', 'js/extras.js', 'js/azan.js', 'js/visitor.js', 'js/mymasjid.js', 'data/updates.json',
    'audio/mustafa-2.mp3', 'audio/mustafa-4.mp3', 'audio/shalqar-2.mp3', 'audio/shalqar-4.mp3', 'audio/makkah-2.mp3', 'audio/makkah-4.mp3', 'audio/azeez-2.mp3', 'audio/azeez-4.mp3',
    'img/Masjid.png', 'img/layers.svg', 'img/pattern.svg', 'img/skyline.svg', 'img/icon-192.png'
].map(function(file) {
    // the same address as in index.html, and past the browser's own cache
    return new Request(/\.(css|js)$/.test(file) ? file + '?v=' + version : file, {cache: 'reload'});
});

self.addEventListener('install', function(e) {
    e.waitUntil(caches.open(store).then(function(cache) { return cache.addAll(files); }).then(function() { return self.skipWaiting(); }));
});

self.addEventListener('activate', function(e) {
    e.waitUntil(caches.keys().then(function(names) {
        return Promise.all(names.filter(function(name) { return name.indexOf('masjids-') === 0 && name !== store; })
            .map(function(name) { return caches.delete(name); }));
    }).then(function() { return self.clients.claim(); }));
});

function fromNetwork(request) {
    return fetch(request).then(function(answer) {
        if (answer.status === 200) {
            var copy = answer.clone();
            caches.open(store).then(function(cache) { cache.put(request, copy); });
        }
        return answer;
    });
}

self.addEventListener('fetch', function(e) {
    var url = new URL(e.request.url);
    var own = url.origin === location.origin;
    if (e.request.method !== 'GET' || (!own && url.host !== 'api.alquran.cloud' && url.host !== 'quranenc.com')) return;

    if (!own || url.pathname.indexOf('/img/') !== -1) {
        e.respondWith(caches.match(e.request).then(function(copy) { return copy || fromNetwork(e.request); }));
    } else {
        e.respondWith(fromNetwork(e.request).catch(function() {
            return caches.match(e.request, {ignoreSearch: true}).then(function(copy) {
                return copy || (e.request.mode === 'navigate' ? caches.match('./') : Response.error());
            });
        }));
    }
});
