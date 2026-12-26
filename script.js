const designs = [
  { image: "1.png", title: "Craftiq — Portfolio Cover" },
  { image: "2.png", title: "Creative Profile" },
  { image: "3.png", title: "About & Approach" },
  { image: "4.png", title: "Designs for My Portfolio" },
  { image: "5.png", title: "More Like These" },
  { image: "6.png", title: "Skills & Identity" },
  { image: "7.png", title: "Let’s Get to Work" },
];

const showcaseView = document.querySelector("#showcase-view");
const galleryView = document.querySelector("#gallery-view");
const viewer = document.querySelector("#fullscreen-viewer");
const galleryGrid = document.querySelector("#gallery-grid");
const artworkButton = document.querySelector("#artwork-button");
const mainArtwork = document.querySelector("#main-artwork");
const headerCounter = document.querySelector("#header-counter");
const menuToggle = document.querySelector(".menu-toggle");
const menuPanel = document.querySelector("#menu-panel");
const viewerImage = document.querySelector("#viewer-image");
const viewerStage = document.querySelector("#viewer-stage");
const viewerTitle = document.querySelector("#viewer-title");
const viewerCounter = document.querySelector("#viewer-counter");
const zoomIndicator = document.querySelector("#zoom-indicator");

let currentView = "design";
let currentIndex = 0;
let zoom = 1;
let panX = 0;
let panY = 0;
let pinchDistance = 0;
let pinchZoom = 1;
let dragStart = null;
let artworkSwipeStart = null;
let ignoreArtworkClick = false;
const activePointers = new Map();

designs.forEach((design, index) => {
  const card = document.createElement("button");
  card.className = "gallery-card";
  card.type = "button";
  card.dataset.design = String(index);
  card.setAttribute("aria-label", `Show ${design.title}`);

  const image = document.createElement("img");
  image.src = design.image;
  image.alt = design.title;
  image.loading = "lazy";

  const caption = document.createElement("span");
  const title = document.createElement("span");
  title.textContent = design.title;
  const number = document.createElement("span");
  number.textContent = String(index + 1).padStart(2, "0");
  caption.append(title, number);
  card.append(image, caption);
  galleryGrid.append(card);
});

function readRoute() {
  const match = /^(design|view)\/(\d+)$/.exec(window.location.hash.slice(1));
  if (match) {
    const index = Number(match[2]);
    if (index < designs.length) {
      return { view: match[1] === "view" ? "viewer" : "design", index };
    }
  }

  if (window.location.hash === "#gallery") {
    return { view: "gallery", index: currentIndex };
  }
  return { view: "design", index: 0 };
}

function navigate(route, replace = false) {
  const hash = `#${route}`;
  if (window.location.hash === hash) {
    renderRoute();
    return;
  }

  if (replace) {
    window.history.replaceState(null, "", hash);
  } else {
    window.history.pushState(null, "", hash);
  }
  renderRoute();
}

function closeMenu() {
  menuPanel.hidden = true;
  menuToggle.setAttribute("aria-expanded", "false");
  menuToggle.setAttribute("aria-label", "Open menu");
}

function updateImage(image, design) {
  if (image.dataset.source !== design.image) {
    image.src = design.image;
    image.dataset.source = design.image;
  }
  image.alt = design.title;
}

function renderRoute() {
  const route = readRoute();
  const wasViewer = currentView === "viewer";
  currentView = route.view;
  currentIndex = route.index;

  showcaseView.hidden = currentView !== "design";
  galleryView.hidden = currentView !== "gallery";
  viewer.hidden = currentView !== "viewer";
  viewer.setAttribute("aria-hidden", String(currentView !== "viewer"));
  document.body.classList.toggle("viewer-open", currentView === "viewer");
  document.querySelector("#site-header").setAttribute("aria-hidden", String(currentView === "viewer"));
  document.querySelector("#app").setAttribute("aria-hidden", String(currentView === "viewer"));
  closeMenu();

  const design = designs[currentIndex];
  updateImage(mainArtwork, design);
  headerCounter.textContent = `${String(currentIndex + 1).padStart(2, "0")} / ${String(designs.length).padStart(2, "0")}`;
  document.title = `${design.title} — Craftiq`;

  if (currentView === "viewer") {
    updateImage(viewerImage, design);
    viewerTitle.textContent = design.title;
    viewerCounter.textContent = `${String(currentIndex + 1).padStart(2, "0")} / ${String(designs.length).padStart(2, "0")}`;
    resetZoom();
    if (!wasViewer) {
      window.setTimeout(() => {
        if (currentView === "viewer") {
          document.querySelector(".viewer-close").focus({ preventScroll: true });
        }
      }, 0);
    }
  } else if (wasViewer && currentView === "design") {
    window.setTimeout(() => artworkButton.focus({ preventScroll: true }), 0);
  }
}

function getStepRoute(index) {
  return currentView === "viewer" ? `view/${index}` : `design/${index}`;
}

function stepDesign(direction) {
  currentIndex = (currentIndex + direction + designs.length) % designs.length;
  navigate(getStepRoute(currentIndex), true);
}

function openPanel(name) {
  closeMenu();
  document.querySelector(`#${name}-dialog`).showModal();
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function updateZoom() {
  const maxX = Math.max(0, (viewerImage.clientWidth * zoom - viewerStage.clientWidth) / 2);
  const maxY = Math.max(0, (viewerImage.clientHeight * zoom - viewerStage.clientHeight) / 2);
  panX = clamp(panX, -maxX, maxX);
  panY = clamp(panY, -maxY, maxY);
  viewerImage.style.transform = `translate3d(${panX}px, ${panY}px, 0) scale(${zoom})`;
  viewerImage.classList.toggle("is-zoomed", zoom > 1);
  zoomIndicator.textContent = zoom === 1 ? "FIT" : `${Math.round(zoom * 100)}%`;
}

function setZoom(value) {
  zoom = clamp(value, 1, 6);
  if (zoom === 1) {
    panX = 0;
    panY = 0;
  }
  updateZoom();
}

function resetZoom() {
  zoom = 1;
  panX = 0;
  panY = 0;
  requestAnimationFrame(updateZoom);
}

menuToggle.addEventListener("click", () => {
  const open = menuToggle.getAttribute("aria-expanded") !== "true";
  menuPanel.hidden = !open;
  menuToggle.setAttribute("aria-expanded", String(open));
  menuToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
});

document.addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof Element)) return;

  const menuAction = target.closest("[data-menu-action]");
  if (menuAction) {
    const action = menuAction.dataset.menuAction;
    if (action === "gallery") {
      navigate("gallery");
    } else {
      stepDesign(action === "next" ? 1 : -1);
    }
    return;
  }

  const panelButton = target.closest("[data-panel]");
  if (panelButton) {
    openPanel(panelButton.dataset.panel);
    return;
  }

  const stepButton = target.closest("[data-step]");
  if (stepButton) {
    stepDesign(Number(stepButton.dataset.step));
    return;
  }

  const designCard = target.closest("[data-design]");
  if (designCard) {
    navigate(`design/${designCard.dataset.design}`);
    return;
  }

  if (target.closest("[data-route]")) {
    navigate(target.closest("[data-route]").dataset.route);
    return;
  }

  if (target.closest("[data-return-design]")) {
    navigate(`design/${currentIndex}`);
    return;
  }

  if (target.closest("[data-close-viewer]")) {
    navigate(`design/${currentIndex}`, true);
    return;
  }

  const zoomButton = target.closest("[data-zoom]");
  if (zoomButton) {
    const direction = zoomButton.dataset.zoom;
    setZoom(direction === "reset" ? 1 : zoom + Number(direction) * 0.5);
    return;
  }

  if (target.closest("[data-close-dialog]")) {
    target.closest("dialog").close();
    return;
  }

  if (target === document.querySelector("#about-dialog") || target === document.querySelector("#contact-dialog")) {
    target.close();
    return;
  }

  if (!target.closest("#menu-panel, .menu-toggle")) closeMenu();
});

artworkButton.addEventListener("click", () => {
  if (ignoreArtworkClick) {
    ignoreArtworkClick = false;
    return;
  }
  navigate(`view/${currentIndex}`);
});

document.querySelector("#about-dialog").addEventListener("close", () => menuToggle.focus({ preventScroll: true }));
document.querySelector("#contact-dialog").addEventListener("close", () => menuToggle.focus({ preventScroll: true }));

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !menuPanel.hidden) {
    closeMenu();
    menuToggle.focus({ preventScroll: true });
    return;
  }

  if (currentView === "viewer") {
    if (event.key === "Escape") {
      event.preventDefault();
      navigate(`design/${currentIndex}`, true);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      stepDesign(-1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      stepDesign(1);
    } else if (event.key === "+" || event.key === "=") {
      setZoom(zoom + 0.5);
    } else if (event.key === "-") {
      setZoom(zoom - 0.5);
    } else if (event.key === "0") {
      setZoom(1);
    }
  } else if (currentView === "design") {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      stepDesign(-1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      stepDesign(1);
    }
  }
});

window.addEventListener("hashchange", renderRoute);
window.addEventListener("resize", () => {
  if (currentView === "viewer") updateZoom();
});
viewerImage.addEventListener("load", updateZoom);

document.querySelector("#artwork-area").addEventListener("pointerdown", (event) => {
  if (event.pointerType === "touch" && event.target.closest("#artwork-button")) {
    artworkSwipeStart = { x: event.clientX, y: event.clientY };
  }
});

document.querySelector("#artwork-area").addEventListener("pointerup", (event) => {
  if (!artworkSwipeStart || event.pointerType !== "touch") return;
  const deltaX = event.clientX - artworkSwipeStart.x;
  const deltaY = event.clientY - artworkSwipeStart.y;
  artworkSwipeStart = null;
  if (Math.abs(deltaX) > 48 && Math.abs(deltaY) < 80) {
    event.preventDefault();
    ignoreArtworkClick = true;
    stepDesign(deltaX < 0 ? 1 : -1);
    window.setTimeout(() => { ignoreArtworkClick = false; }, 350);
  }
});

document.querySelector("#artwork-area").addEventListener("pointercancel", () => {
  artworkSwipeStart = null;
});

viewerStage.addEventListener("wheel", (event) => {
  event.preventDefault();
  setZoom(zoom + (event.deltaY < 0 ? 0.25 : -0.25));
}, { passive: false });

viewerStage.addEventListener("pointerdown", (event) => {
  activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  viewerStage.setPointerCapture(event.pointerId);
  viewerImage.classList.toggle("is-dragging", zoom > 1 && activePointers.size === 1);

  if (activePointers.size === 1) {
    dragStart = { x: event.clientX, y: event.clientY, panX, panY };
  } else if (activePointers.size === 2) {
    const [first, second] = [...activePointers.values()];
    pinchDistance = Math.hypot(first.x - second.x, first.y - second.y);
    pinchZoom = zoom;
    dragStart = null;
  }
});

viewerStage.addEventListener("pointermove", (event) => {
  if (!activePointers.has(event.pointerId)) return;
  activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

  if (activePointers.size === 2 && pinchDistance > 0) {
    const [first, second] = [...activePointers.values()];
    const distance = Math.hypot(first.x - second.x, first.y - second.y);
    setZoom(pinchZoom * (distance / pinchDistance));
  } else if (activePointers.size === 1 && dragStart && zoom > 1) {
    panX = dragStart.panX + event.clientX - dragStart.x;
    panY = dragStart.panY + event.clientY - dragStart.y;
    updateZoom();
  }
});

function finishViewerPointer(event) {
  const wasPinching = activePointers.size === 2;
  const start = dragStart;
  activePointers.delete(event.pointerId);
  pinchDistance = 0;
  viewerImage.classList.remove("is-dragging");

  if (activePointers.size === 1) {
    const [remaining] = activePointers.values();
    dragStart = { x: remaining.x, y: remaining.y, panX, panY };
  } else {
    dragStart = null;
  }

  if (!wasPinching && activePointers.size === 0 && zoom === 1 && start) {
    const deltaX = event.clientX - start.x;
    const deltaY = event.clientY - start.y;
    if (Math.abs(deltaX) > 55 && Math.abs(deltaY) < 80) {
      stepDesign(deltaX < 0 ? 1 : -1);
    }
  }
}

viewerStage.addEventListener("pointerup", finishViewerPointer);
viewerStage.addEventListener("pointercancel", (event) => {
  activePointers.delete(event.pointerId);
  dragStart = null;
  pinchDistance = 0;
  viewerImage.classList.remove("is-dragging");
});

if (!window.location.hash) {
  window.history.replaceState(null, "", "#design/0");
} else if (!/^(#gallery|#(?:design|view)\/[0-6])$/.test(window.location.hash)) {
  window.history.replaceState(null, "", "#design/0");
}
renderRoute();
