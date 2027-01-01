// Pengganti server untuk contoh ini saja, supaya bisa dicoba tanpa backend. Pemeriksaan di browser
// tidak melindungi apa pun: di aplikasi sungguhan semua langkah ini dikerjakan library WebAuthn di server.
import { deleteLocal, getLocal, setLocal } from "https://cdn.jsdelivr.net/gh/crootjs/lib@0.0.44/min/storage.js";

export const ALAMAT = "https://api.example.com/passkey";
const KUNCI = "contoh-passkey";
const ES256 = -7;
const RS256 = -257;
const RP_ID = location.hostname;
let challenge = null;

export const lupakan = () => deleteLocal(KUNCI);

const toBase64url = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const fromBase64url = text => Uint8Array.from(atob(text.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
const sha256 = async bytes => new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
const terdaftar = () => getLocal(KUNCI) || [];

function challengeBaru() {
    challenge = toBase64url(crypto.getRandomValues(new Uint8Array(32)));
    return challenge;
}

// Tanda tangan ES256 dari perangkat berformat DER (SEQUENCE berisi r dan s); WebCrypto minta r||s 64 byte.
function derKeRaw(der) {
    const raw = new Uint8Array(64);
    let offset = 2;
    for (const akhir of [32, 64]) {
        const panjang = der[offset + 1];
        const angka = der.subarray(offset + 2, offset + 2 + panjang);
        const isi = angka.subarray(Math.max(0, panjang - 32));   // buang byte nol di depan
        raw.set(isi, akhir - isi.length);
        offset += 2 + panjang;
    }
    return raw;
}

async function periksaUmum(response, authenticatorData, jenis) {
    const client = JSON.parse(new TextDecoder().decode(fromBase64url(response.clientDataJSON)));
    const cocok = client.type === jenis && client.challenge === challenge && client.origin === location.origin;
    challenge = null;   // satu challenge hanya untuk satu kali pakai
    const rpHash = await sha256(new TextEncoder().encode(RP_ID));
    const penggunaTerverifikasi = (authenticatorData[32] & 0x05) === 0x05;   // bit hadir (UP) dan terverifikasi (UV)
    return cocok && penggunaTerverifikasi && rpHash.every((byte, i) => byte === authenticatorData[i]);
}

const RUTE = {
    "/daftar/mulai": async () => [200, {
        challenge: challengeBaru(),
        rp: { id: RP_ID, name: "Contoh CrootJS" },
        user: { id: toBase64url(crypto.getRandomValues(new Uint8Array(16))), name: "Contoh CrootJS", displayName: "Contoh CrootJS" },
        // ES256, dan RS256 untuk Windows Hello.
        pubKeyCredParams: [{ type: "public-key", alg: ES256 }, { type: "public-key", alg: RS256 }],
        excludeCredentials: terdaftar().map(({ id }) => ({ type: "public-key", id })),
        authenticatorSelection: { residentKey: "required", userVerification: "required" }
    }],
    "/daftar/selesai": async ({ id, response }) => {
        if (!await periksaUmum(response, fromBase64url(response.authenticatorData), "webauthn.create")) return [400, { pesan: "Pendaftaran tidak sah." }];
        setLocal(KUNCI, [...terdaftar(), { id, kunci: response.publicKey, alg: response.publicKeyAlgorithm }]);
        return [200, {}];
    },
    "/masuk/mulai": async () => [200, { challenge: challengeBaru(), rpId: RP_ID, userVerification: "required" }],
    "/masuk/selesai": async ({ id, response }) => {
        const pemilik = terdaftar().find(kredensial => kredensial.id === id);
        if (!pemilik) return [404, { pesan: "Passkey ini belum terdaftar di halaman ini. Daftarkan dulu." }];
        const authenticatorData = fromBase64url(response.authenticatorData);
        const sah = await periksaUmum(response, authenticatorData, "webauthn.get");
        const algoritma = pemilik.alg === ES256 ? { name: "ECDSA", namedCurve: "P-256", hash: "SHA-256" } : { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" };
        const kunci = await crypto.subtle.importKey("spki", fromBase64url(pemilik.kunci), algoritma, false, ["verify"]);
        const tandaTangan = fromBase64url(response.signature);
        const ditandatangani = new Uint8Array([...authenticatorData, ...await sha256(fromBase64url(response.clientDataJSON))]);
        const cocok = await crypto.subtle.verify(algoritma, kunci, pemilik.alg === ES256 ? derKeRaw(tandaTangan) : tandaTangan, ditandatangani);
        return sah && cocok ? [200, {}] : [401, { pesan: "Tanda tangan tidak cocok." }];
    }
};

const fetchAsli = window.fetch;
window.fetch = async (url, options) => {
    const rute = String(url).startsWith(ALAMAT) && RUTE[String(url).slice(ALAMAT.length)];
    if (!rute) return fetchAsli(url, options);
    const [status, isi] = await rute(JSON.parse(options.body));
    return new Response(JSON.stringify(isi), { status, headers: { "Content-Type": "application/json" } });
};
