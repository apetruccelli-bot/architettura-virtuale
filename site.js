const search = document.querySelector(".search");
const searchInput = search.elements.query;
const searchStatus = document.querySelector(".search-status");
const evolution = document.querySelector("#evolution");
const fashionTimeline = evolution.querySelector(".timeline");
const timelineEntries = [...fashionTimeline.children];

function filterTimeline() {
  const normalize = (text) => text.toLowerCase().replaceAll("’", "'");
  const query = normalize(searchInput.value.trim());
  let visibleEntries = 0;

  for (const entry of timelineEntries) {
    entry.hidden = !normalize(entry.textContent).includes(query);
    visibleEntries += Number(!entry.hidden);
  }

  fashionTimeline.scrollLeft = 0;
  searchStatus.hidden = query === "";
  searchStatus.textContent = visibleEntries === 0
    ? "No timeline entries match your search."
    : `${visibleEntries} ${visibleEntries === 1 ? "match" : "matches"} in the timeline.`;
}

search.addEventListener("submit", (event) => {
  event.preventDefault();
  filterTimeline();
  evolution.scrollIntoView();
});

searchInput.addEventListener("input", filterTimeline);

function scrollTimeline(event) {
  if (!event.cancelable || event.ctrlKey || event.shiftKey) return;

  const { deltaMode, deltaX, deltaY } = event;
  if (Math.abs(deltaX) >= Math.abs(deltaY)) return;

  const timeline = event.currentTarget;
  const unit = deltaMode === WheelEvent.DOM_DELTA_LINE ? 16
    : deltaMode === WheelEvent.DOM_DELTA_PAGE ? timeline.clientWidth
    : 1;
  const before = timeline.scrollLeft;
  timeline.scrollLeft += deltaY * unit;
  if (timeline.scrollLeft !== before) event.preventDefault();
}

for (const timeline of document.querySelectorAll(".timeline")) {
  timeline.addEventListener("wheel", scrollTimeline, { passive: false });
}

const cart = document.querySelector(".cart");
const cartButton = document.querySelector(".cart-button");
cartButton.addEventListener("click", () => cart.showModal());

if (document.documentElement.classList.contains("intro-enabled")) {
  const opening = document.querySelector(".opening");
  const empathyPopup = document.querySelector(".empathy-popup");
  const stage = opening.querySelector(".opening-stage");
  const headline = opening.querySelector("h1");
  const headlineWords = headline.querySelectorAll(":scope > span");
  const wordmark = opening.querySelector(".wordmark");
  const wordmarkWords = wordmark.querySelectorAll("span");
  const controls = [wordmark, search, cartButton, opening.querySelector(".topics")];
  const motionPreference = matchMedia("(prefers-reduced-motion: reduce)");
  let distance = 0;
  let previousProgress = -1;
  let scrollFrame = 0;

  function showEmpathyPopup() {
    opening.classList.add("is-scrolling");
    empathyPopup.showModal();
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function dismissEmpathyPopup() {
    opening.classList.add("empathy-dismissed");
    empathyPopup.close();
  }

  empathyPopup.querySelector(".empathy-close").addEventListener("click", dismissEmpathyPopup);
  empathyPopup.addEventListener("cancel", (event) => {
    event.preventDefault();
    dismissEmpathyPopup();
  });

  function renderOpening(force = false) {
    if (empathyPopup.open) return;
    const scrollPosition = window.scrollY;
    if (scrollPosition > 0 && distance > 0 && !motionPreference.matches &&
        !opening.classList.contains("empathy-dismissed")) {
      showEmpathyPopup();
      return;
    }

    const progress = distance > 0 && !motionPreference.matches
      ? Math.min(1, Math.max(0, previousProgress, scrollPosition / distance))
      : 1;

    if (!force && progress === previousProgress) return;
    previousProgress = progress;

    if (progress > 0) opening.classList.add("is-scrolling");
    const travel = Math.min(1, progress / 0.94);
    opening.style.setProperty("--intro-progress", progress);
    opening.style.setProperty("--headline-progress", travel * travel * (3 - 2 * travel));
    for (const control of controls) control.inert = progress < 0.88;

    if (progress === 1) {
      opening.classList.add("is-revealed");
      window.scrollTo({ top: Math.max(0, scrollPosition - distance), behavior: "instant" });
    }
  }

  function measureOpening() {
    if (previousProgress === 1) return;
    distance = opening.offsetHeight - stage.offsetHeight;
    opening.style.setProperty("--headline-progress", 0);
    const arrivalOffset = Number.parseFloat(getComputedStyle(headline).translate.split(" ")[1]) || 0;

    wordmarkWords.forEach((word, index) => {
      const source = headlineWords[index];
      const from = source.getBoundingClientRect();
      const to = word.getBoundingClientRect();
      source.style.setProperty("--word-x", `${to.left - from.left}px`);
      source.style.setProperty("--word-y", `${to.top + (to.height - from.height) / 2 - from.top + arrivalOffset}px`);
      source.style.setProperty("--word-scale-x", from.width ? to.width / from.width - 1 : 0);
      source.style.setProperty("--word-scale-y", from.height ? to.height / from.height - 1 : 0);
    });

    renderOpening(true);
  }

  window.addEventListener("scroll", () => {
    if (scrollFrame) return;
    scrollFrame = requestAnimationFrame(() => {
      scrollFrame = 0;
      renderOpening();
    });
  }, { passive: true });

  window.addEventListener("resize", measureOpening);
  window.addEventListener("pageshow", measureOpening);
  motionPreference.addEventListener("change", measureOpening);
  document.fonts.ready.then(measureOpening);

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Tab" || previousProgress >= 0.88 || empathyPopup.open) return;

    if (!opening.classList.contains("empathy-dismissed")) {
      event.preventDefault();
      showEmpathyPopup();
      return;
    }

    window.scrollTo(0, distance);
    renderOpening();
  });

  measureOpening();
}
