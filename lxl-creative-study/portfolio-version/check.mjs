import { readFileSync } from "fs";
const base = "D:/7/lxl-creative-study/portfolio-version/";
const dataSrc = readFileSync(base + "js/data.js", "utf8");
const fakeWindow = { HARTLINE_DATA: null };
new Function("window", dataSrc)(fakeWindow);
const D = fakeWindow.HARTLINE_DATA;
console.log("projects", D.PROJECTS.length, "services", D.SERVICES.length, "studios", D.STUDIOS_PROJECTS.length);
for (const f of D.FILTERS) {
  const n = D.PROJECTS.filter(p => f === "All" || p.services.includes(f)).length;
  console.log("filter", f, "->", n);
}
try { new Function(readFileSync(base + "js/app.js", "utf8")); console.log("app.js parses OK"); }
catch (e) { console.log("app.js PARSE ERROR:", e.message); }
const slugs = new Set(D.PROJECTS.map(p => p.slug));
console.log("unique project slugs:", slugs.size === D.PROJECTS.length);
console.log("all services have fields:", D.SERVICES.every(s => s.slug && s.name && s.blurb && s.desc));
