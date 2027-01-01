import { onClick, setInnerText } from "https://cdn.jsdelivr.net/gh/crootjs/lib@0.0.44/min/element.js";
import { loginPasskey, passkeySupport, registerPasskey } from "https://cdn.jsdelivr.net/gh/crootjs/lib@0.0.44/min/passkey.js";
import { ALAMAT, lupakan } from "./simulasi.js";

const PESAN = {
    cancelled: "Dibatalkan.",
    exists: "Perangkat ini sudah terdaftar. Langsung masuk saja.",
    unsupported: "Browser atau perangkat ini belum mendukung passkey.",
    domain: "Passkey tidak bisa dipakai di alamat ini.",
    abort: "Dibatalkan.",
    failed: "Gagal. Rinciannya ada di console."
};

function tampilkan({ status, data, error, step }, berhasil) {
    if (step === "verify" && status === 200) setInnerText("keadaan", berhasil);
    else setInnerText("keadaan", step === "browser" ? PESAN[error] : data?.pesan ?? "Server tidak bisa dihubungi.");
}

onClick("daftar", async () => {
    tampilkan(await registerPasskey(ALAMAT + "/daftar/mulai", ALAMAT + "/daftar/selesai"), "Passkey terdaftar. Sekarang coba masuk.");
});
onClick("masuk", async () => {
    tampilkan(await loginPasskey(ALAMAT + "/masuk/mulai", ALAMAT + "/masuk/selesai"), "Berhasil masuk: tanda tangan perangkat Anda cocok.");
});
onClick("lupakan", () => {
    lupakan();
    setInnerText("keadaan", "Kunci publik dihapus dari halaman ini. Passkey di perangkat harus dihapus sendiri.");
});

const { supported, platform } = await passkeySupport();
document.getElementById("daftar").disabled = !supported;
document.getElementById("masuk").disabled = !supported;
setInnerText("keadaan", platform ? "Perangkat ini siap memakai passkey."
    : supported ? "Perangkat ini tidak punya sidik jari, wajah, atau PIN yang siap, tetapi Anda bisa memakai ponsel atau kunci keamanan."
        : PESAN.unsupported);
