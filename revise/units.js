/* The KS3 units with revision notes, read by the Revision tab (index.html)
   and by revise.html. Kept apart from notes.js so the home page can draw the
   cards without loading every note.

   year is the year group's name as the hub writes it, which is how a
   student's own year is matched (see revisionYear in index.html). A student
   sees their own year and the years before it, because a Year 9 exam
   covers Year 7 and 8 topics too. sections are ids in notes.js, in the
   order they are read. ko is the unit's knowledge organiser: the one page
   version of the same notes. */
(function(){
/* One drawing per kind of topic, for the top of its card. Drawn on the
   card's coloured band, so the colours are fixed rather than the theme's. */
const ART = {
  web: '<svg viewBox="0 0 160 100" aria-hidden="true"><rect x="18" y="14" width="124" height="74" rx="8" fill="#fff" opacity=".95"/><rect x="18" y="14" width="124" height="16" rx="8" fill="#1d3557"/><circle cx="30" cy="22" r="3" fill="#ff6b6b"/><circle cx="40" cy="22" r="3" fill="#ffd166"/><circle cx="50" cy="22" r="3" fill="#06d6a0"/><rect x="30" y="40" width="60" height="8" rx="3" fill="#7b2ff7"/><rect x="30" y="54" width="96" height="5" rx="2" fill="#adb5bd"/><rect x="30" y="64" width="80" height="5" rx="2" fill="#adb5bd"/><text x="104" y="50" font-family="Consolas,monospace" font-size="14" font-weight="700" fill="#e76f51">&lt;/&gt;</text></svg>',
  data: '<svg viewBox="0 0 160 100" aria-hidden="true"><rect x="20" y="14" width="78" height="72" rx="6" fill="#fff" opacity=".95"/><g stroke="#ced4da" stroke-width="1.5"><path d="M20 32h78M20 50h78M20 68h78M46 14v72M72 14v72"/></g><rect x="46" y="50" width="26" height="18" fill="none" stroke="#2a9d8f" stroke-width="3"/><rect x="108" y="56" width="12" height="30" rx="2" fill="#ffd166"/><rect x="124" y="40" width="12" height="46" rx="2" fill="#06d6a0"/><rect x="140" y="26" width="12" height="60" rx="2" fill="#fff"/></svg>',
  ai: '<svg viewBox="0 0 160 100" aria-hidden="true"><g stroke="#fff" stroke-width="3" opacity=".8"><path d="M58 30v-12M80 30v-12M102 30v-12M58 82v12M80 82v12M102 82v12M46 42h-12M46 60h-12M114 42h12M114 60h12"/></g><rect x="46" y="30" width="68" height="52" rx="10" fill="#fff"/><text x="80" y="65" text-anchor="middle" font-family="Century Gothic,sans-serif" font-size="22" font-weight="800" fill="#7b2ff7">AI</text></svg>',
  python: '<svg viewBox="0 0 160 100" aria-hidden="true"><rect x="16" y="14" width="128" height="74" rx="8" fill="#1d2433"/><rect x="28" y="28" width="22" height="6" rx="3" fill="#c792ea"/><rect x="54" y="28" width="50" height="6" rx="3" fill="#ffcb6b"/><rect x="40" y="42" width="34" height="6" rx="3" fill="#82aaff"/><rect x="78" y="42" width="40" height="6" rx="3" fill="#c3e88d"/><rect x="28" y="56" width="26" height="6" rx="3" fill="#c792ea"/><rect x="40" y="70" width="58" height="6" rx="3" fill="#82aaff"/><rect x="120" y="66" width="3" height="12" fill="#fff"/></svg>',
  graphics: '<svg viewBox="0 0 160 100" aria-hidden="true"><rect x="52" y="12" width="78" height="56" rx="6" fill="#ffd166" transform="rotate(-6 91 40)"/><rect x="40" y="24" width="78" height="56" rx="6" fill="#06d6a0" opacity=".95"/><rect x="28" y="36" width="78" height="56" rx="6" fill="#fff"/><circle cx="50" cy="56" r="7" fill="#ffd166"/><path d="M32 88l22-20 14 12 12-10 22 18z" fill="#7b2ff7"/></svg>',
  animation: '<svg viewBox="0 0 160 100" aria-hidden="true"><path d="M60 20l26-12 26 12-26 12z" fill="#fff"/><path d="M60 20v30l26 12V32z" fill="#ffd166"/><path d="M112 20v30L86 62V32z" fill="#f4a261"/><rect x="16" y="76" width="128" height="4" rx="2" fill="#fff" opacity=".7"/><path d="M34 78l6-6 6 6-6 6z" fill="#ffd166"/><path d="M114 78l6-6 6 6-6 6z" fill="#ffd166"/><circle cx="80" cy="78" r="5" fill="#fff"/></svg>'
};
const WEB = ["html-basics", "html-structure", "html-text", "html-images", "html-links", "html-lists", "html-styling"];
const DATA_Y7 = ["ss-basics", "ss-data", "ss-formulas", "ss-functions"];
const DATA_MORE = ["ss-basics", "ss-functions", "ss-if-count", "ss-and-or", "ss-vlookup", "ss-validation-charts"];
window.REVISE_ART = ART;
window.REVISE_UNITS = [
  { code: "7.4", year: "Year 7", title: "Web Design", art: "web", tint: "#3a86ff", ko: "revise/ko/7-4.pdf", sections: WEB },
  { code: "7.5", year: "Year 7", title: "Modelling Data", art: "data", tint: "#2a9d8f", ko: "revise/ko/7-5.pdf", sections: DATA_Y7 },
  { code: "7.6", year: "Year 7", title: "Artificial Intelligence", art: "ai", tint: "#7b2ff7", ko: "revise/ko/7-6.pdf",
    sections: ["ai-what", "ai-models", "ai-training", "ai-pros-cons", "ai-responsible"] },
  { code: "8.1", year: "Year 8", title: "Programming with Python", art: "python", tint: "#3776ab", ko: "revise/ko/8-1.pdf",
    sections: ["py-basics", "py-variables", "py-constructs", "py-selection", "py-comparing", "py-while", "py-errors"] },
  { code: "8.2", year: "Year 8", title: "Digital Graphics", art: "graphics", tint: "#e76f51", ko: "revise/ko/8-2.pdf",
    sections: ["ps-layers", "ps-images", "ps-selection", "ps-text", "ps-effects", "ps-keys"] },
  { code: "8.4", year: "Year 8", title: "Web Design", art: "web", tint: "#3a86ff", ko: "revise/ko/8-4.pdf", sections: WEB },
  { code: "8.5", year: "Year 8", title: "Modelling Data", art: "data", tint: "#2a9d8f", ko: "revise/ko/8-5.pdf", sections: DATA_MORE },
  { code: "9.1", year: "Year 9", title: "Programming with Python", art: "python", tint: "#3776ab", ko: "revise/ko/9-1.pdf",
    sections: ["py-basics", "py-variables", "py-constructs", "py-selection", "py-comparing", "py-while", "py-for", "py-functions", "py-errors"] },
  { code: "9.2", year: "Year 9", title: "Animation & Modelling", art: "animation", tint: "#f77f00", ko: "revise/ko/9-2.pdf",
    sections: ["bl-basics", "bl-polygons", "bl-animation", "bl-modelling", "bl-parenting", "bl-keys"] },
  { code: "9.4", year: "Year 9", title: "Web Design", art: "web", tint: "#3a86ff", ko: "revise/ko/9-4.pdf",
    sections: ["html-basics", "html-structure", "html-text", "html-images", "html-links", "html-multipage", "css-rules", "javascript"] },
  { code: "9.5", year: "Year 9", title: "Modelling Data", art: "data", tint: "#2a9d8f", ko: "revise/ko/9-5.pdf", sections: DATA_MORE }
];
})();
