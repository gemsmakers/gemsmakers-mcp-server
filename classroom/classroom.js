(() => {
  const root = document.getElementById("gc");
  const answers = root.querySelector(".answers");
  answers.hidden = false;
  for (const button of answers.children) {
    button.addEventListener("click", () => {
      for (const item of answers.children) item.setAttribute("aria-pressed", String(item === button));
      root.querySelector(".feedback").textContent = button.value === "crab"
        ? "Yes! Crab makes about 30 turns to Vela’s 11. That’s 2.7 times as fast."
        : "Count again. The closer the marks, the more turns in a second.";
    });
  }

  const subjects = [...root.querySelectorAll("select")];
  const lessons = [...root.querySelectorAll(".lessons details")];
  const filters = root.querySelector(".filters");
  filters.hidden = false;
  function filter(openFirst = true) {
    const selected = subjects.map(s => s.value).filter(Boolean);
    subjects.forEach((box, i) => {
      for (const option of box.options) {
        option.disabled = Boolean(option.value && option.value === subjects[1 - i].value);
      }
    });
    let count = 0;
    for (const lesson of lessons) {
      const topics = lesson.dataset.subjects.split(" ");
      lesson.hidden = !selected.every(item => topics.includes(item));
      if (!lesson.hidden) count++;
      if (openFirst) lesson.open = !lesson.hidden && count === 1;
    }
    root.querySelector(".count").textContent = count + (count === 1 ? " activity" : " activities");
  }
  function update() {
    if (lessons.some(item => "#" + item.id === location.hash)) {
      history.replaceState(null, "", location.pathname + location.search + "#activities");
    }
    filter();
  }
  for (const select of subjects) select.addEventListener("change", update);
  root.querySelector(".reset").addEventListener("click", () => {
    subjects.forEach(box => { box.value = ""; });
    update();
    subjects[0].focus();
  });

  function reveal() {
    const target = lessons.find(item => "#" + item.id === location.hash);
    if (!target) return;
    subjects.forEach(box => { box.value = ""; });
    filter(false);
    for (const lesson of lessons) lesson.open = lesson === target;
    target.querySelector("summary").focus({ preventScroll: true });
    target.scrollIntoView({ block: "start" });
  }
  root.querySelector(".start").addEventListener("click", () => {
    if (location.hash === "#music-space") reveal();
  });
  window.addEventListener("hashchange", reveal);

  for (const lesson of lessons) {
    const copy = lesson.querySelector(".copy");
    const note = lesson.querySelector(".copy-note");
    if (navigator.clipboard?.writeText) {
      copy.textContent = "Copy activity link";
      copy.addEventListener("click", async event => {
        event.preventDefault();
        try {
          await navigator.clipboard.writeText(copy.href);
          note.textContent = "Link copied";
        } catch {
          note.textContent = "Use the link in your address bar.";
          history.replaceState(null, "", "#" + lesson.id);
        }
      });
    }
    const print = lesson.querySelector(".print");
    print.hidden = false;
    print.addEventListener("click", () => {
      const previous = lessons.map(entry => entry.open);
      lessons.forEach(entry => { entry.open = entry === lesson; });
      window.addEventListener("afterprint", () => {
        lessons.forEach((entry, i) => { entry.open = previous[i]; });
      }, { once: true });
      window.print();
    });
  }
  filter(false);
  reveal();
})();
