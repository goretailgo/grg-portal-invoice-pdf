/** @odoo-module **/

const LIBS = {
    html2canvas: "https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js",
    jspdf: "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js",
};

const MARGIN_MM = 10;
const FONT_STACK = '"Helvetica Neue", Helvetica, Arial, sans-serif';

function loadScript(src) {
    return new Promise((resolve, reject) => {
        for (const s of document.scripts) {
            if (s.src === src) {
                return resolve();
            }
        }
        const el = document.createElement("script");
        el.src = src;
        el.async = true;
        el.onload = () => resolve();
        el.onerror = () => reject(new Error("Failed to load " + src));
        document.head.appendChild(el);
    });
}

function waitForImages(doc) {
    const imgs = Array.from(doc.images || []);
    return Promise.all(
        imgs.map((img) =>
            img.complete
                ? Promise.resolve()
                : new Promise((res) => {
                      img.onload = res;
                      img.onerror = res;
                  })
        )
    );
}

async function generatePdf(btn) {
    const iframe = document.getElementById("invoice_html");
    if (!iframe || !iframe.contentDocument || !iframe.contentDocument.body) {
        alert("Invoice preview is not loaded yet. Please wait a moment and try again.");
        return;
    }

    const doc = iframe.contentDocument;
    const target = doc.body;

    const original = btn.innerHTML;
    btn.setAttribute("aria-disabled", "true");
    btn.style.pointerEvents = "none";
    btn.innerHTML = '<i class="fa fa-circle-o-notch fa-spin"></i> Generating...';

    try {
        await loadScript(LIBS.html2canvas);
        await loadScript(LIBS.jspdf);
        await waitForImages(doc);

        try {
            if (doc.fonts && doc.fonts.ready) {
                await doc.fonts.ready;
            }
        } catch (e) {
            /* ignore */
        }

        const canvas = await window.html2canvas(target, {
            scale: 2,
            useCORS: true,
            allowTaint: false,
            imageTimeout: 15000,
            backgroundColor: "#ffffff",
            scrollX: 0,
            scrollY: 0,
            windowWidth: target.scrollWidth,
            windowHeight: target.scrollHeight,
            onclone: (clonedDoc) => {
                const head =
                    clonedDoc.head ||
                    clonedDoc.getElementsByTagName("head")[0] ||
                    clonedDoc.body;
                const s = clonedDoc.createElement("style");
                s.textContent =
                    "*, *::before, *::after { font-family: " +
                    FONT_STACK +
                    " !important; letter-spacing: normal !important; word-spacing: normal !important; }";
                head.appendChild(s);
            },
        });

        const { jsPDF } = window.jspdf;
        const pdf = new jsPDF("p", "mm", "a4");
        const pageW = pdf.internal.pageSize.getWidth();
        const pageH = pdf.internal.pageSize.getHeight();

        const contentW = pageW - MARGIN_MM * 2;
        const pxPerMm = canvas.width / contentW;
        const pageContentHpx = Math.floor((pageH - MARGIN_MM * 2) * pxPerMm);

        let renderedPx = 0;
        let firstPage = true;

        while (renderedPx < canvas.height) {
            const sliceHpx = Math.min(pageContentHpx, canvas.height - renderedPx);

            const slice = document.createElement("canvas");
            slice.width = canvas.width;
            slice.height = sliceHpx;
            const ctx = slice.getContext("2d");
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(0, 0, slice.width, slice.height);
            ctx.drawImage(canvas, 0, renderedPx, canvas.width, sliceHpx, 0, 0, canvas.width, sliceHpx);

            const sliceHmm = sliceHpx / pxPerMm;
            if (!firstPage) {
                pdf.addPage();
            }
            pdf.addImage(slice.toDataURL("image/png"), "PNG", MARGIN_MM, MARGIN_MM, contentW, sliceHmm);

            renderedPx += sliceHpx;
            firstPage = false;
        }

        const rawName = (doc.title || document.title || "invoice").trim();
        const fileName = rawName.replace(/[\\/:*?"<>|]+/g, "_") || "invoice";
        pdf.save(fileName + ".pdf");
    } catch (e) {
        console.error("GRG portal PDF error:", e);
        alert("Could not generate the PDF: " + (e && e.message ? e.message : e));
    } finally {
        btn.innerHTML = original;
        btn.removeAttribute("aria-disabled");
        btn.style.pointerEvents = "";
    }
}

document.addEventListener("click", (ev) => {
    const btn = ev.target.closest(".grg_download_html_pdf");
    if (!btn) {
        return;
    }
    ev.preventDefault();
    generatePdf(btn);
});
