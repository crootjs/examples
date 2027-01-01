import { getJSON } from "https://cdn.jsdelivr.net/gh/crootjs/lib@0.0.44/min/api.js";
import { initCombobox } from "https://cdn.jsdelivr.net/gh/crootjs/lib@0.0.44/min/combobox.js";
import { setInnerText } from "https://cdn.jsdelivr.net/gh/crootjs/lib@0.0.44/min/element.js";
import { handleForm } from "https://cdn.jsdelivr.net/gh/crootjs/lib@0.0.44/min/form.js";

initCombobox("kota");
initCombobox("minat");
initCombobox("artikel", {
    minLength: 2,
    source: async (query, { signal }) => {
        // origin=* meminta Wikipedia mengizinkan akses lintas domain tanpa login.
        const url = "https://id.wikipedia.org/w/api.php?action=opensearch&format=json&origin=*&limit=20&search=" + encodeURIComponent(query);
        const { status, data } = await getJSON(url, null, { signal });
        return status === 200 ? data[1].map(judul => ({ value: judul, label: judul })) : null;
    }
});

handleForm("biodata", data => setInnerText("hasil", JSON.stringify(data, null, 2)));
