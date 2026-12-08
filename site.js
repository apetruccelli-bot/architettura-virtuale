const motionPreference = matchMedia("(prefers-reduced-motion: reduce)");
const discountPopup = document.querySelector(".discount-popup");
const descriptionPopup = document.querySelector(".description-popup");
const descriptionTemplate = document.querySelector("#timeline-descriptions");
const descriptions = new Map(
  [...descriptionTemplate.content.children].map((entry) => [entry.dataset.description, entry])
);
const descriptionImage = descriptionPopup.querySelector(".description-image img");
const descriptionTitle = descriptionPopup.querySelector("#description-title");
const descriptionText = descriptionPopup.querySelector(".description-text");
const descriptionYear = descriptionPopup.querySelector(".description-year");
const descriptionCartStatus = descriptionPopup.querySelector(".description-cart-status");
const descriptionAdd = descriptionPopup.querySelector(".description-add");
const cart = new Map();
const viewCart = document.querySelector(".view-cart");
const cartPopup = document.querySelector(".cart-popup");
const cartItems = cartPopup.querySelector(".cart-items");
const cartEmpty = cartPopup.querySelector(".cart-empty");
let activeDescription;
let descriptionTimeline;

viewCart.addEventListener("click", () => {
  const rows = [...cart].map(([item, quantity]) => {
    const entry = descriptions.get(item);
    const cardImage = document.querySelector(`.timeline [data-description="${item}"] img`);
    const row = document.createElement("li");
    const details = document.createElement("div");
    const title = document.createElement("strong");
    const year = document.createElement("span");
    const count = document.createElement("span");
    row.className = "cart-entry";
    title.textContent = entry.dataset.title;
    year.textContent = entry.dataset.year;
    count.textContent = `× ${quantity}`;
    details.append(title, year);
    row.append(cardImage.cloneNode(), details, count);
    return row;
  });
  cartItems.replaceChildren(...rows);
  cartEmpty.hidden = rows.length > 0;
  cartPopup.showModal();
});

cartPopup.querySelector(".panel-close").addEventListener("click", () => cartPopup.close());

descriptionPopup.querySelector(".description-close").addEventListener("click", () => descriptionPopup.close());
descriptionAdd.addEventListener("click", () => {
  const quantity = (cart.get(activeDescription) ?? 0) + 1;
  cart.set(activeDescription, quantity);
  descriptionCartStatus.textContent = `Added to cart · ${quantity}`;
});

function openDescription(event) {
  const card = event.target.closest("[data-description]");
  const entry = descriptions.get(card?.dataset.description);
  if (!entry || descriptionPopup.open) return;

  activeDescription = card.dataset.description;
  descriptionTimeline = event.currentTarget;
  const image = card.querySelector("img");
  descriptionImage.src = image.src;
  descriptionImage.classList.toggle("monochrome", image.classList.contains("monochrome"));
  descriptionTitle.textContent = entry.dataset.title;
  descriptionYear.textContent = entry.dataset.year;
  descriptionText.replaceChildren(...entry.cloneNode(true).children);
  descriptionAdd.setAttribute("aria-label", `Add ${entry.dataset.title} to cart`);
  const quantity = cart.get(activeDescription);
  descriptionCartStatus.textContent = quantity ? `Added to cart · ${quantity}` : "";
  descriptionPopup.showModal();
  descriptionText.scrollTop = 0;
}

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

const timelineLoops = new Map();
let timelineFrame = 0;
let lastTimelineTime = 0;

function canPlayTimelines() {
  return !motionPreference.matches &&
    [...timelineLoops.values()].some((loop) => loop.visible);
}

function playTimelineFrame(time) {
  timelineFrame = 0;
  if (!canPlayTimelines()) return;

  const elapsedSeconds = Math.min(50, Math.max(0, time - lastTimelineTime)) / 1000;
  lastTimelineTime = time;

  for (const [timeline, loop] of timelineLoops) {
    if (!loop.visible || loop.width <= timeline.clientWidth ||
        (descriptionPopup.open && timeline === descriptionTimeline)) continue;

    // Keep each row's fractional pixels so it can move at its own rate.
    const distance = elapsedSeconds * loop.speed + loop.remainder;
    const pixels = Math.floor(distance);
    loop.remainder = distance - pixels;
    if (pixels > 0) {
      timeline.scrollLeft = (timeline.scrollLeft + pixels) % loop.width;
    }
  }

  timelineFrame = requestAnimationFrame(playTimelineFrame);
}

function startTimelinePlayback() {
  if (timelineFrame || !canPlayTimelines()) return;
  lastTimelineTime = performance.now();
  timelineFrame = requestAnimationFrame(playTimelineFrame);
}

const timelineVisibility = new IntersectionObserver((entries) => {
  for (const entry of entries) {
    timelineLoops.get(entry.target).visible = entry.intersectionRatio >= 0.2;
  }
  startTimelinePlayback();
}, { threshold: 0.2 });

const timelineSizes = new ResizeObserver(() => {
  for (const [timeline, loop] of timelineLoops) {
    const first = timeline.firstElementChild.getBoundingClientRect();
    loop.width = loop.firstCopy.getBoundingClientRect().left - first.left;
  }
});

for (const timeline of document.querySelectorAll(".timeline")) {
  const copies = [...timeline.children].map((card) => {
    const copy = card.cloneNode(true);
    copy.classList.add("timeline-copy");
    copy.setAttribute("aria-hidden", "true");
    const detailButton = copy.querySelector(".timeline-detail");
    if (detailButton) detailButton.replaceWith(...detailButton.childNodes);
    return copy;
  });
  timeline.append(...copies);
  timelineLoops.set(timeline, {
    firstCopy: copies[0],
    width: 0,
    visible: false,
    speed: Number(timeline.dataset.scrollSpeed) || 26,
    remainder: 0,
  });
  timeline.addEventListener("wheel", scrollTimeline, { passive: false });
  timeline.addEventListener("click", openDescription);
  timelineVisibility.observe(timeline);
  timelineSizes.observe(timeline);
  timelineSizes.observe(copies[0]);
}

motionPreference.addEventListener("change", startTimelinePlayback);

const discountPanels = discountPopup.querySelectorAll("[data-discount-panel]");
const discountDing = new Audio("immagini/ding.mp3");

function showDiscountStep(step) {
  if (step === "close") {
    discountPopup.close();
    return;
  }

  discountPopup.dataset.step = step;
  discountPopup.setAttribute("aria-labelledby", `discount-${step}-title`);
  discountPopup.setAttribute("aria-describedby", `discount-${step}-description`);
  for (const panel of discountPanels) panel.hidden = panel.dataset.discountPanel !== step;
  discountPopup.focus({ preventScroll: true });
}

for (const button of discountPopup.querySelectorAll("[data-discount-next]")) {
  button.addEventListener("click", () => showDiscountStep(button.dataset.discountNext));
}

discountPopup.addEventListener("cancel", (event) => {
  event.preventDefault();
  showDiscountStep(discountPopup.dataset.step === "offer" ? "confirm" : "close");
});

window.setTimeout(() => {
  discountPopup.showModal();
  discountDing.play().catch(() => {
    // Audio playback can be blocked by browser settings.
  });
}, 120_000);

if (document.documentElement.classList.contains("intro-enabled")) {
  const opening = document.querySelector(".opening");
  const empathyPopup = document.querySelector(".empathy-popup");
  const headline = opening.querySelector("h1");
  const headlineWords = headline.querySelectorAll(":scope > span");
  const wordmark = opening.querySelector(".wordmark");
  const wordmarkWords = wordmark.querySelectorAll("span");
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
    if (empathyPopup.open || discountPopup.open) return;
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
    wordmark.inert = viewCart.inert = progress < 0.88;

    if (progress === 1) {
      opening.classList.add("is-revealed");
      window.scrollTo({ top: Math.max(0, scrollPosition - distance), behavior: "instant" });
    }
  }

  function measureOpening() {
    if (previousProgress === 1) return;
    distance = Math.ceil(parseFloat(getComputedStyle(opening, "::after").height)) || 0;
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
    if (event.key !== "Tab" || previousProgress >= 0.88 || empathyPopup.open || discountPopup.open) return;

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
