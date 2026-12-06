// The lo-fi home: the same content as the room, as a plain page.
import { SITE, ABOUT, WORK, PROJECTS, SKILLS, ONLINE, STATS, SERVICES } from "./content.js";

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const ext = (u) => (/^https?:|\.pdf$/.test(u) ? ' target="_blank" rel="noopener"' : "");
const item = (t, y, body = "", href) =>
  `<div class="pb-item"><div class="pb-hd">${href ? `<a class="t" href="${href}"${ext(href)}>${esc(t)}</a>` : `<span class="t">${esc(t)}</span>`}<span class="y">${esc(y)}</span></div>${body}</div>`;

document.getElementById("lofi-main").innerHTML = `
  <div id="top"></div>
  <div class="pb-intro"><div><h1 class="pb-h1">Hi, I'm ${esc(SITE.first)}.</h1>
  <p class="pb-dek">${esc(SITE.dek)}</p></div><img class="pb-me" src="${SITE.photo}" alt="Abin Abraham"></div>
  <p class="pb-more"><a href="${SITE.resume}" target="_blank" rel="noopener">Download my CV</a> · <a href="mailto:${SITE.email}">${esc(SITE.email)}</a></p>
  <a class="ph-hero" href="./?room=1" title="Open the 3D room">
    <span class="tv"><span class="scr"><span class="l">▶ PLAY</span><span class="r">CH 01</span><b>ABIN<br>ABRAHAM</b><span class="s">SENIOR SOFTWARE ENGINEER</span></span></span>
    <span class="cap">▶ Open the hi-fi version: a desk by a rainy window, in 3D</span>
  </a>
  <section id="about"><h2>About</h2>
    <div class="pb-stats">${STATS.map(([n, sf, l]) => `<div><b>${n}${sf}</b><span>${esc(l)}</span></div>`).join("")}</div>
    ${ABOUT.map((p) => `<p>${esc(p)}</p>`).join("")}
    <p class="pb-lbl pb-grp">What I do</p>
    ${SERVICES.map(([t, d]) => item(t, "", `<p>${esc(d)}</p>`)).join("")}
  </section>
  <section id="work"><h2>Work</h2>
    ${WORK.map((j) => item(j.co, j.years, `<p><em>${esc(j.role)}, ${esc(j.where)}.</em></p><ul class="pb-bul">${j.bullets.map((b) => `<li>${esc(b)}</li>`).join("")}</ul>`)).join("")}
  </section>
  <section id="projects"><h2>Projects</h2>
    ${PROJECTS.map((p) => item(p.t, p.tag, `<p>${esc(p.text)} <span class="stk">${esc(p.stack)}</span></p>`)).join("")}
    <p class="pb-lbl pb-grp">Skills</p>
    ${SKILLS.map((c) => item(c.cat, c.items.length + " skills", `<p>${c.items.map(esc).join(" · ")}</p>`)).join("")}
  </section>
  <section id="online"><h2>Online</h2>
    ${ONLINE.map(([n, u, h]) => item(n, h, "", u)).join("")}
  </section>`;
document.getElementById("yr").textContent = new Date().getFullYear();

// light / dark / follow the system
const T = [["auto", "AUTO"], ["light", "LIGHT"], ["dark", "DARK"]];
const b = document.getElementById("theme"), root = document.documentElement;
let i = 0;
try { i = Math.max(0, T.findIndex((t) => t[0] === localStorage.getItem("aa.theme"))); } catch (e) {}
const apply = () => {
  const k = T[i][0];
  k === "auto" ? root.removeAttribute("data-theme") : root.setAttribute("data-theme", k);
  b.textContent = T[i][1];
  b.setAttribute("aria-label", `Colour theme: ${k === "auto" ? "follow the system" : k}. Change`);
};
apply();
b.onclick = () => { i = (i + 1) % T.length; try { localStorage.setItem("aa.theme", T[i][0]); } catch (e) {} apply(); };
if (location.hash) document.querySelector(location.hash)?.scrollIntoView();
