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
const descriptionRemove = descriptionPopup.querySelector(".description-remove");
const cart = new Map();
const viewCart = document.querySelector(".view-cart");
const viewCartCount = viewCart.querySelector(".view-cart-count");
const cartPopup = document.querySelector(".cart-popup");
const cartPanel = cartPopup.querySelector(".cart-panel");
const checkoutPanel = cartPopup.querySelector(".checkout-panel");
const checkoutConfetti = checkoutPanel.querySelector(".checkout-confetti");
const cartProceed = cartPopup.querySelector(".cart-proceed");
const cartItems = cartPopup.querySelector(".cart-items");
const cartEmpty = cartPopup.querySelector(".cart-empty");
const cartTotal = cartPopup.querySelector(".cart-total");
const cartClose = cartPanel.querySelector(".popup-close");
let activeDescription;
let descriptionTimeline;

function updateCartCount() {
  const count = [...cart.values()].reduce((total, quantity) => total + quantity, 0);
  const label = `${count} ${count === 1 ? "item" : "items"}`;
  viewCartCount.textContent = count;
  viewCartCount.hidden = count === 0;
  viewCart.setAttribute("aria-label", `View cart, ${label}`);
  cartTotal.textContent = label;
  cartEmpty.hidden = count > 0;
  cartProceed.disabled = count === 0;
}

function changeCartQuantity(item, change) {
  const quantity = Math.max(0, (cart.get(item) ?? 0) + change);
  if (quantity > 0) {
    cart.set(item, quantity);
  } else {
    cart.delete(item);
  }
  updateCartCount();
  return quantity;
}

viewCart.addEventListener("click", () => {
  const rows = [...cart].map(([item, quantity]) => {
    const entry = descriptions.get(item);
    const cardImage = document.querySelector(`.timeline [data-description="${item}"] img`);
    const row = document.createElement("li");
    const details = document.createElement("div");
    const title = document.createElement("strong");
    const year = document.createElement("span");
    const count = document.createElement("span");
    const controls = document.createElement("div");
    const remove = document.createElement("button");
    row.className = "cart-entry";
    controls.className = "cart-entry-controls";
    title.textContent = entry.dataset.title;
    year.textContent = entry.dataset.year;
    count.textContent = `× ${quantity}`;
    remove.type = "button";
    remove.className = "cart-remove";
    remove.textContent = "Remove one";
    remove.setAttribute("aria-label", `Remove one ${entry.dataset.title} from cart`);
    remove.addEventListener("click", () => {
      const remaining = changeCartQuantity(item, -1);
      if (remaining > 0) {
        count.textContent = `× ${remaining}`;
        return;
      }

      const nextFocus = row.nextElementSibling?.querySelector(".cart-remove") ??
        row.previousElementSibling?.querySelector(".cart-remove") ?? cartClose;
      row.remove();
      nextFocus.focus();
    });
    details.append(title, year);
    controls.append(count, remove);
    row.append(cardImage.cloneNode(), details, controls);
    return row;
  });
  cartItems.replaceChildren(...rows);
  cartPanel.hidden = false;
  checkoutPanel.hidden = true;
  cartPopup.removeAttribute("data-checkout");
  cartPopup.setAttribute("aria-labelledby", "cart-title");
  cartPopup.removeAttribute("aria-describedby");
  cartPopup.showModal();
});

cartProceed.addEventListener("click", () => {
  cartPanel.hidden = true;
  checkoutPanel.hidden = false;
  cartPopup.setAttribute("data-checkout", "");
  cartPopup.setAttribute("aria-labelledby", "checkout-title");
  cartPopup.setAttribute("aria-describedby", "checkout-description");
  cartPopup.scrollTop = 0;
  cartPopup.focus({ preventScroll: true });
  playCheckoutConfetti();
});

function playCheckoutConfetti() {
  if (motionPreference.matches) return;

  const colors = ["#75070f", "#a7111d", "#d72332", "#f34252"];
  const pieces = Array.from({ length: 72 }, (_, index) => {
    const piece = document.createElement("span");
    const direction = index < 36 ? 1 : -1;
    const size = 4 + Math.random() * 6;

    piece.style.left = direction === 1 ? "6vw" : "94vw";
    piece.style.top = `${68 + Math.random() * 14}vh`;
    piece.style.width = `${size}px`;
    piece.style.height = `${size * 1.45}px`;
    piece.style.backgroundColor = colors[index % colors.length];
    piece.style.animationDuration = `${1.5 + Math.random()}s`;
    piece.style.animationDelay = `${Math.random() * 0.18}s`;
    piece.style.setProperty("--drift", `${direction * (10 + Math.random() * 39)}vw`);
    piece.style.setProperty("--rise", `${-(27 + Math.random() * 56)}vh`);
    piece.style.setProperty("--spin", `${direction * (240 + Math.random() * 660)}deg`);
    piece.addEventListener("animationend", () => piece.remove(), { once: true });
    return piece;
  });
  checkoutConfetti.replaceChildren(...pieces);
}

cartPopup.addEventListener("close", () => {
  if (!cartPopup.open) checkoutConfetti.replaceChildren();
});

for (const button of cartPopup.querySelectorAll(".popup-close")) {
  button.addEventListener("click", () => cartPopup.close());
}

updateCartCount();

descriptionPopup.querySelector(".description-close").addEventListener("click", () => descriptionPopup.close());

function updateDescriptionCart(quantity, message = quantity > 0 ? `In cart · ${quantity}` : "") {
  descriptionRemove.hidden = quantity === 0;
  descriptionCartStatus.textContent = message;
}

descriptionAdd.addEventListener("click", () => {
  const quantity = changeCartQuantity(activeDescription, 1);
  updateDescriptionCart(quantity, `Added to cart · ${quantity}`);
});

descriptionRemove.addEventListener("click", () => {
  const quantity = changeCartQuantity(activeDescription, -1);
  updateDescriptionCart(quantity, quantity ? `In cart · ${quantity}` : "Removed from cart");
  if (quantity === 0) descriptionAdd.focus();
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
  descriptionRemove.setAttribute("aria-label", `Remove one ${entry.dataset.title} from cart`);
  updateDescriptionCart(cart.get(activeDescription) ?? 0);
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
