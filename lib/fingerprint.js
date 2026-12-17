// Builds a device fingerprint from hardware/browser traits. Nothing is stored in
// the browser: clearing storage or cookies gives the same value back.

function h53(str, seed) {
  let a = 0xdeadbeef ^ seed, b = 0x41c6ce57 ^ seed;
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(16).padStart(16, "0");
}

function canvasPrint() {
  try {
    const c = document.createElement("canvas");
    c.width = 240; c.height = 60;
    const x = c.getContext("2d");
    x.textBaseline = "top";
    x.font = "16px 'Arial'";
    x.fillStyle = "#f60"; x.fillRect(100, 1, 62, 20);
    x.fillStyle = "#069"; x.fillText("meme vote 🗳️ ✨ Ωπ", 2, 15);
    x.fillStyle = "rgba(102,204,0,0.7)"; x.fillText("meme vote 🗳️ ✨ Ωπ", 4, 17);
    return c.toDataURL();
  } catch { return "no-canvas"; }
}

function webglPrint() {
  try {
    const gl = document.createElement("canvas").getContext("webgl");
    if (!gl) return "no-webgl";
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    return [
      ext ? gl.getParameter(ext.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR),
      ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
      gl.getParameter(gl.MAX_TEXTURE_SIZE),
    ].join("|");
  } catch { return "no-webgl"; }
}

export function getFingerprint() {
  const n = navigator, s = screen;
  const parts = [
    n.userAgent.replace(/[\d._]+/g, ""),        // ignore version numbers so browser updates don't change it
    (n.languages || [n.language]).join(","),
    n.platform,
    n.hardwareConcurrency,
    n.deviceMemory,
    n.maxTouchPoints,
    [s.width, s.height].sort().join("x"),      // sorted: rotating the phone doesn't change it
    s.colorDepth,
    window.devicePixelRatio,
    Intl.DateTimeFormat().resolvedOptions().timeZone,
    webglPrint(),
    canvasPrint(),
  ].join("~");
  return [1, 2, 3, 4].map((seed) => h53(parts, seed)).join(""); // 64 hex chars
}
