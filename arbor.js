/* =====================================================================
   arbor.js, the words a teacher pastes into Arbor when home learning goes
   out.

   One copy of the usual wording for the two pages that need it: the
   builder shows it in Lesson options for a teacher to change, and the
   console fills it in when the lesson is published. Two copies would drift,
   and a lesson saved with the builder's would then read differently from
   one that was never touched.

   [link] and [dates] stand for what only the console knows: the address
   for this lesson and the opening day and deadline for that class. A
   teacher who deletes either still gets it, at the end, because
   instructions without the link are no use to a student and a deadline
   left off is one nobody was told.

   A lesson only keeps its own wording when it differs from this, so a
   change to the usual words here reaches every lesson nobody edited.
   ===================================================================== */
(function(){
  "use strict";
  const LINK = "[link]", DATES = "[dates]";
  const DEFAULT = [
    "Your home learning is on the Computing Lesson Hub.",
    "",
    "1. Click this link:",
    LINK,
    "2. Sign in with your username and password if it asks you to.",
    "3. Your home learning will open.",
    "",
    DATES
  ].join("\n");
  /* Arbor's box takes far more, but this is instructions, not a worksheet. */
  const MAX = 2000;

  const tidy = (text) => String(text || "").replace(/\r\n?/g, "\n").trim();
  /* What a lesson should save: nothing when it is the usual wording, so
     it keeps following this file. */
  function toSave(text){
    const t = tidy(text).slice(0, MAX);
    return t && t !== DEFAULT ? t : "";
  }
  /* The finished text. dates is a list of lines, possibly empty. Where
     there are none, the placeholder's line goes and so does the blank line
     it leaves, so the text does not end on a gap. */
  function fill(text, link, dates){
    let t = tidy(text) || DEFAULT;
    if (t.indexOf(LINK) < 0) t += "\n\n" + LINK;
    if (t.indexOf(DATES) < 0 && dates.length) t += "\n\n" + DATES;
    t = t.split(LINK).join(link);
    t = dates.length ? t.split(DATES).join(dates.join("\n"))
                     : t.split("\n").filter(line => line.trim() !== DATES).join("\n");
    return t.replace(/\n{3,}/g, "\n\n").trim();
  }
  window.arborKit = { DEFAULT, LINK, DATES, MAX, toSave, fill };
})();
