// Service worker contoh ini. Harus berada di domain dan folder situs sendiri; isinya dari CrootJS.
importScripts("https://cdn.jsdelivr.net/gh/crootjs/lib@0.0.44/min/serviceworker.js");

crootjsServiceWorker({
    version: "1",
    precache: [
        "./",
        "style.css",
        "index.js",
        "manifest.webmanifest",
        "icons/icon-192.png",
        "icons/icon-512.png",
        "https://cdn.jsdelivr.net/gh/crootjs/lib@0.0.44/min/croot.css",
        "https://cdn.jsdelivr.net/gh/crootjs/lib@0.0.44/min/pwa.js",
        "https://cdn.jsdelivr.net/gh/crootjs/lib@0.0.44/min/storage.js"
    ]
});
