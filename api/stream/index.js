import { onClick, setInnerText } from "https://cdn.jsdelivr.net/gh/crootjs/lib@0.0.44/min/element.js";
import { handleForm } from "https://cdn.jsdelivr.net/gh/crootjs/lib@0.0.44/min/form.js";
import { markdownToHTML } from "https://cdn.jsdelivr.net/gh/crootjs/lib@0.0.44/min/markdown.js";
import { readStream, streamText } from "https://cdn.jsdelivr.net/gh/crootjs/lib@0.0.44/min/stream.js";
import { ALAMAT_SIMULASI } from "./simulasi.js";

const PESAN = {
    abort: "Dihentikan.",
    timeout: "Server terlalu lama diam.",
    offline: "Tidak ada koneksi internet.",
    network: "Koneksi terputus.",
    stream: "Server menghentikan jawaban di tengah jalan."
};

let tanya = null;

handleForm("tanya", async ({ pertanyaan }) => {
    tanya?.abort();
    const controller = tanya = new AbortController();
    document.getElementById("berhenti").disabled = false;
    setInnerText("keadaan", "Menjawab…");
    const { status, error } = await streamText("jawaban", ALAMAT_SIMULASI, { pertanyaan }, {
        render: markdownToHTML,
        signal: controller.signal
    });
    if (tanya !== controller) return;   // sudah digantikan pertanyaan berikutnya
    document.getElementById("berhenti").disabled = true;
    setInnerText("keadaan", error ? PESAN[error] : status === 200 ? "Selesai." : `Server menjawab ${status}.`);
});

onClick("berhenti", () => tanya.abort());

const MAKSIMUM = 20;
const daftar = document.getElementById("suntingan");
let langsung = null;

onClick("mulai", async () => {
    langsung = new AbortController();
    daftar.replaceChildren();
    document.getElementById("mulai").disabled = true;
    document.getElementById("setop").disabled = false;
    setInnerText("status-langsung", "Menyambung…");
    const { status, error } = await readStream("https://stream.wikimedia.org/v2/stream/recentchange", null, ({ json }) => {
        // Aliran ini memuat semua proyek Wikimedia. namespace 0 = artikel; sisanya halaman pembicaraan, berkas, dan lainnya.
        if (json?.type !== "edit" || json.namespace !== 0 || !json.server_name.endsWith(".wikipedia.org") || daftar.children.length >= MAKSIMUM) return;
        const item = document.createElement("li");
        item.textContent = `${json.title} (${json.server_name})`;
        daftar.append(item);
        setInnerText("status-langsung", "Tersambung.");
        if (daftar.children.length === MAKSIMUM) langsung.abort();
    }, { signal: langsung.signal });
    document.getElementById("mulai").disabled = false;
    document.getElementById("setop").disabled = true;
    const jumlah = daftar.children.length;
    setInnerText("status-langsung", error === "abort" ? `Berhenti setelah ${jumlah} suntingan.` : error ? PESAN[error] : `Aliran ditutup server (status ${status}).`);
});

onClick("setop", () => langsung.abort());
