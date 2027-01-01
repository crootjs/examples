// Pengganti server untuk contoh ini saja: fetch ke ALAMAT_SIMULASI dijawab dengan Server-Sent
// Events berformat Chat Completions, sepotong demi sepotong. Jangan disalin ke aplikasi Anda.
export const ALAMAT_SIMULASI = "https://api.example.com/tanya";

const JAWABAN = `Keduanya membaca **Server-Sent Events**, tetapi:

| | \`EventSource\` | \`stream.js\` |
|---|---|---|
| Metode | GET saja | GET atau POST |
| Header sendiri | tidak bisa | bisa |
| Menyambung ulang | otomatis | tidak |

Pakai \`EventSource\` untuk langganan sederhana, dan \`stream.js\` kalau perlu mengirim percakapan atau token login.`;

const fetchAsli = window.fetch;
window.fetch = (url, options = {}) => {
    if (url !== ALAMAT_SIMULASI) return fetchAsli(url, options);
    const encoder = new TextEncoder();
    const potongan = JAWABAN.match(/\s*\S+/g);
    const kejadian = isi => encoder.encode(`data: ${isi}\n\n`);
    const body = new ReadableStream({
        async pull(controller) {
            await new Promise(resolve => setTimeout(resolve, 60));
            if (options.signal?.aborted) return controller.error(options.signal.reason);
            if (potongan.length) return controller.enqueue(kejadian(JSON.stringify({ choices: [{ delta: { content: potongan.shift() } }] })));
            controller.enqueue(kejadian("[DONE]"));
            controller.close();
        }
    });
    return Promise.resolve(new Response(body, { headers: { "Content-Type": "text/event-stream" } }));
};
