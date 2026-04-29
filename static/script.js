const {
  escapeHtml: sharedEscapeHtml,
  fetchProjects,
  fetchSkills,
  isSupabaseConfigured,
} = window.PortfolioSupabase || {};

function escapeHtml(value) {
  if (typeof sharedEscapeHtml === "function") {
    return sharedEscapeHtml(value);
  }

  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

const navLinks = Array.from(document.querySelectorAll(".sidebar__link[href^='#']"));
const sections = navLinks
  .map((link) => {
    const id = link.getAttribute("href")?.slice(1);
    return id ? document.getElementById(id) : null;
  })
  .filter(Boolean);

function updateActiveNav() {
  const scrollPos = window.scrollY;
  let currentSectionId = null;

  sections.forEach((section) => {
    const rect = section.getBoundingClientRect();
    const offsetTop = rect.top + window.scrollY;
    if (scrollPos >= offsetTop - 120) {
      currentSectionId = section.id;
    }
  });

  if (!currentSectionId) return;

  navLinks.forEach((link) => {
    const id = link.getAttribute("href")?.slice(1);
    link.classList.toggle("sidebar__link--active", id === currentSectionId);
  });
}

window.addEventListener("scroll", () => {
  window.requestAnimationFrame(updateActiveNav);
});

let skillsAnimated = false;

function applySkillBarWidths() {
  const skillBars = Array.from(document.querySelectorAll(".skill__bar-fill"));
  skillBars.forEach((bar) => {
    const percent = bar.getAttribute("data-percent");
    if (!percent) return;
    bar.style.width = `${percent}%`;
    bar.classList.add("skill__bar-fill--active");
  });
}

function animateSkills() {
  if (skillsAnimated) return;
  const skillsSection = document.getElementById("skills");
  if (!skillsSection) return;

  const rect = skillsSection.getBoundingClientRect();
  const triggerPoint = window.innerHeight * 0.8;

  if (rect.top < triggerPoint) {
    applySkillBarWidths();
    skillsAnimated = true;
    window.removeEventListener("scroll", animateSkills);
  }
}

window.addEventListener("scroll", animateSkills);
window.addEventListener("load", animateSkills);
window.addEventListener("pageshow", animateSkills);

const aiForm = document.getElementById("ai-form");
const outputEl = document.getElementById("ai-output-text");
const copyBtn = document.getElementById("copy-output");

function buildDescription({ title, tech, focus }) {
  const titlePart = title ? `${title} is a ` : "This concept is a ";
  const techPart = tech ? `${tech.trim()} concept ` : "";
  const focusPart = focus ? `focused on ${focus.trim()}. ` : "";
  const impactPart =
    "The visual direction should feel polished, brand-aware, and attention-grabbing, with strong hierarchy, balanced composition, and a modern finish that works well across digital promotions.";

  return `${titlePart}${techPart}designed to communicate the message in a bold and engaging way. ${focusPart}${impactPart}`;
}

if (aiForm && outputEl && copyBtn) {
  aiForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const formData = new FormData(aiForm);
    const title = String(formData.get("project-title") || "").trim();
    const tech = String(formData.get("project-tech") || "").trim();
    const focus = String(formData.get("project-focus") || "").trim();

    if (!title || !tech || !focus) {
      outputEl.textContent = "Please fill in all fields to generate a design idea.";
      copyBtn.disabled = true;
      return;
    }

    outputEl.textContent = "Exploring a strong creative direction for this design...";
    copyBtn.disabled = true;

    window.setTimeout(() => {
      outputEl.textContent = buildDescription({ title, tech, focus });
      copyBtn.disabled = false;
    }, 500);
  });

  copyBtn.addEventListener("click", async () => {
    const text = outputEl.textContent?.trim();
    if (!text) return;

    try {
      await navigator.clipboard.writeText(text);
      const original = copyBtn.innerHTML;
      copyBtn.innerHTML = '<i class="ti ti-check"></i><span>Copied</span>';
      window.setTimeout(() => {
        copyBtn.innerHTML = original;
      }, 1500);
    } catch {
      // Ignore clipboard errors quietly.
    }
  });
}

function renderSkillItem(item) {
  return `
    <div class="skill">
      <div class="skill__label">
        <span>${escapeHtml(item.name)}</span>
        <span class="skill__value">${item.percent}%</span>
      </div>
      <div class="skill__bar">
        <div class="skill__bar-fill" data-percent="${item.percent}"></div>
      </div>
    </div>
  `;
}

async function loadSkillsFromSupabase() {
  const skillsHost = document.getElementById("skills-list");
  const technologiesHost = document.getElementById("technologies-list");
  if (!skillsHost || !technologiesHost || !isSupabaseConfigured) {
    return;
  }

  try {
    const skills = await fetchSkills();
    if (!skills.length) {
      if (skillsAnimated) {
        applySkillBarWidths();
      } else {
        animateSkills();
      }
      return;
    }

    const skillsBucket = skills.filter((item) => item.category === "skills");
    const technologiesBucket = skills.filter(
      (item) => item.category === "technologies"
    );

    if (skillsBucket.length) {
      skillsHost.innerHTML = `<h3>Skills</h3>${skillsBucket.map(renderSkillItem).join("")}`;
    }

    if (technologiesBucket.length) {
      technologiesHost.innerHTML = `<h3>Technologies</h3>${technologiesBucket
        .map(renderSkillItem)
        .join("")}`;
    }

    if (skillsAnimated) {
      applySkillBarWidths();
    } else {
      animateSkills();
    }
  } catch (error) {
    console.error("Failed to load remote skills:", error);
  }
}

const projectsGrid = document.getElementById("projects-grid");
const slider = document.getElementById("slider");
const sliderViewport = slider?.querySelector(".css-slider__viewport");
const sliderDotsHost = slider?.querySelector(".css-slider__dots");
const sliderCounter = slider?.querySelector(".css-slider__counter");
const sliderHint = slider?.querySelector(".css-slider__hint");
const sliderProgressBar = slider?.querySelector(".css-slider__progress-bar");
const sliderPanel = slider?.querySelector(".css-slider__panel");
const sliderBackdrop = slider?.querySelector(".css-slider__backdrop");
const sliderClose = slider?.querySelector(".css-slider__close");
const sliderPrev = slider?.querySelector(".css-prev");
const sliderNext = slider?.querySelector(".css-next");
const sliderViewImageBtn = document.getElementById("slider-view-image");

let activeProjectGallery = "social";
let activeProjectIndex = 0;
let sliderAutoplayId = null;
let sliderTouchStartX = 0;
let sliderTouchDeltaX = 0;
const sliderAutoplayDelay = 4200;
let sliderReturnHash = "#projects";
let sliderReturnScrollY = 0;

function openSliderForProject(projectId, options = {}) {
  if (!slider || !projectId) return;

  const nextIndex = Number.isFinite(options.startIndex) ? options.startIndex : 0;
  activeProjectGallery = String(projectId);
  activeProjectIndex = nextIndex;
  updateSliderMeta();

  sliderReturnHash = options.returnHash || sliderReturnHash || "#projects";
  sliderReturnScrollY =
    typeof options.returnScrollY === "number" ? options.returnScrollY : window.scrollY;

  if (window.location.hash !== "#slider") {
    window.location.hash = "slider";
  } else {
    syncSliderState();
    startSliderAutoplay();
  }
}

function getAllSliderSlides() {
  return Array.from(sliderViewport?.querySelectorAll(".css-slide") || []);
}

function getActiveProjectSlides() {
  return getAllSliderSlides().filter(
    (slide) => slide.getAttribute("data-project") === activeProjectGallery
  );
}

function renderSliderDots(count) {
  if (!sliderDotsHost) return;

  sliderDotsHost.innerHTML = Array.from({ length: count }, (_, index) => {
    const slideNumber = index + 1;
    return `
      <button
        type="button"
        class="dot${index === activeProjectIndex ? " dot--active" : ""}"
        data-slide-index="${index}"
        aria-label="Go to slide ${slideNumber}"
      ></button>
    `;
  }).join("");
}

function updateSliderMeta() {
  const projectSlides = getActiveProjectSlides();
  if (!projectSlides.length) {
    renderSliderDots(0);
    if (sliderPrev) {
      sliderPrev.style.display = "none";
    }
    if (sliderNext) {
      sliderNext.style.display = "none";
    }
    if (sliderCounter) {
      sliderCounter.textContent = "00 / 00";
    }
    return;
  }

  const safeIndex = Math.max(0, Math.min(activeProjectIndex, projectSlides.length - 1));
  const activeSlide = projectSlides[safeIndex];

  getAllSliderSlides().forEach((slide) => {
    const isInProject = slide.getAttribute("data-project") === activeProjectGallery;
    const isActive = isInProject && activeSlide === slide;
    slide.style.display = isInProject ? "" : "none";
    slide.classList.toggle("css-slide--active", isActive);
    slide.setAttribute("aria-hidden", String(!isActive));
  });

  activeProjectIndex = safeIndex;
  renderSliderDots(projectSlides.length);

  if (sliderPrev) {
    sliderPrev.style.display = projectSlides.length > 1 ? "grid" : "none";
  }

  if (sliderNext) {
    sliderNext.style.display = projectSlides.length > 1 ? "grid" : "none";
  }

  if (sliderCounter) {
    sliderCounter.textContent = `${String(safeIndex + 1).padStart(2, "0")} / ${String(
      projectSlides.length
    ).padStart(2, "0")}`;
  }

  if (sliderHint) {
    const projectTitle =
      activeSlide?.querySelector("h3")?.textContent?.trim() || "Project Showcase";
    sliderHint.textContent = `${projectTitle} gallery only. It will not switch to another section.`;
  }

  if (sliderViewImageBtn) {
    const activeImage = activeSlide?.querySelector("img");
    const imageSrc = activeImage?.getAttribute("src") || "";
    const imageAlt = activeImage?.getAttribute("alt") || "Expanded gallery image";

    sliderViewImageBtn.disabled = !imageSrc;
    sliderViewImageBtn.setAttribute("data-view-image", imageSrc);
    sliderViewImageBtn.setAttribute("data-view-alt", imageAlt);
  }
}

function setSliderSlide(index) {
  const projectSlides = getActiveProjectSlides();
  if (!projectSlides.length) return;
  activeProjectIndex = ((index % projectSlides.length) + projectSlides.length) % projectSlides.length;
  updateSliderMeta();
}

function nextSliderSlide() {
  setSliderSlide(activeProjectIndex + 1);
}

function resetSliderProgress() {
  if (!sliderProgressBar) return;
  sliderProgressBar.style.transition = "none";
  sliderProgressBar.style.width = "0%";

  window.requestAnimationFrame(() => {
    window.requestAnimationFrame(() => {
      sliderProgressBar.style.transition = `width ${sliderAutoplayDelay}ms linear`;
      sliderProgressBar.style.width = "100%";
    });
  });
}

function stopSliderAutoplay() {
  if (sliderAutoplayId) {
    window.clearInterval(sliderAutoplayId);
    sliderAutoplayId = null;
  }

  if (sliderProgressBar) {
    const computedWidth = window.getComputedStyle(sliderProgressBar).width;
    sliderProgressBar.style.transition = "none";
    sliderProgressBar.style.width = computedWidth;
  }
}

function startSliderAutoplay() {
  const projectSlides = getActiveProjectSlides();
  if (!slider || !slider.matches(":target") || sliderAutoplayId || projectSlides.length <= 1) {
    return;
  }

  resetSliderProgress();
  sliderAutoplayId = window.setInterval(() => {
    nextSliderSlide();
    resetSliderProgress();
  }, sliderAutoplayDelay);
}

function syncSliderState() {
  if (!slider) return;
  const isOpen = slider.matches(":target");
  slider.setAttribute("aria-hidden", String(!isOpen));
  updateSliderMeta();

  if (isOpen) {
    sliderPanel?.focus();
    startSliderAutoplay();
  } else {
    stopSliderAutoplay();
    if (sliderProgressBar) {
      sliderProgressBar.style.transition = "none";
      sliderProgressBar.style.width = "0%";
    }
  }
}

function closeSliderAndRestorePosition() {
  stopSliderAutoplay();

  const targetHash =
    sliderReturnHash && sliderReturnHash !== "#slider" ? sliderReturnHash : "#projects";

  window.location.hash = targetHash;

  window.setTimeout(() => {
    if (typeof sliderReturnScrollY === "number") {
      window.scrollTo({ top: sliderReturnScrollY, behavior: "auto" });
      return;
    }

    const section = document.querySelector(targetHash);
    if (section instanceof HTMLElement) {
      section.scrollIntoView({ block: "start" });
    }
  }, 0);
}

function buildProjectCard(project) {
  const tagsHtml = project.tags.map((tag) => `<span>${escapeHtml(tag)}</span>`).join("");
  const projectKey = escapeHtml(project.slug || project.id);
  const coverStyle = project.coverImageUrl
    ? ` style="--project-cover-image: url('${escapeHtml(project.coverImageUrl)}')"`
    : "";

  return `
    <article class="project-card">
      <div class="project-card__thumb project-card__thumb--custom"${coverStyle}>
        <a
          href="#slider"
          class="project-card__link"
          aria-label="Open ${escapeHtml(project.title)} slider"
          data-project-gallery="${projectKey}"
        >
          <div class="project-card__overlay">
            <span class="project-card__cta">View Project</span>
          </div>
        </a>
      </div>
      <div class="project-card__body">
        <h3 class="project-card__title">${escapeHtml(project.title)}</h3>
        <p class="project-card__description">${escapeHtml(project.description)}</p>
        <div class="project-card__tags">${tagsHtml}</div>
      </div>
    </article>
  `;
}

function buildProjectSlide(project, image, index) {
  const projectKey = escapeHtml(project.slug || project.id);
  const eyebrow = `Visual ${String(index + 1).padStart(2, "0")}`;
  const caption = image.caption || project.description || `${project.title} gallery image ${index + 1}`;

  return `
    <div class="css-slide" data-project="${projectKey}" aria-hidden="true">
      <img src="${escapeHtml(image.imageUrl)}" alt="${escapeHtml(image.altText)}">
      <div class="css-slide__content">
        <span class="css-slide__eyebrow">${escapeHtml(eyebrow)}</span>
        <h3>${escapeHtml(project.title)}</h3>
        <p>${escapeHtml(caption)}</p>
      </div>
    </div>
  `;
}

function renderRemoteProjects(projects) {
  if (!projectsGrid || !sliderViewport || !projects.length) return;

  projectsGrid.innerHTML = projects.map(buildProjectCard).join("");

  sliderViewport.innerHTML = projects
    .flatMap((project) => {
      const images = project.images.length
        ? project.images
        : [
            {
              imageUrl: project.coverImageUrl,
              altText: `${project.title} cover image`,
              caption: project.description,
            },
          ];

      return images
        .filter((item) => item.imageUrl)
        .map((image, index) => buildProjectSlide(project, image, index));
    })
    .join("");

  activeProjectGallery = projects[0].slug || projects[0].id;
  activeProjectIndex = 0;
  updateSliderMeta();
}

async function loadProjectsFromSupabase() {
  if (!isSupabaseConfigured) {
    updateSliderMeta();
    return;
  }

  try {
    const projects = await fetchProjects({ publishedOnly: true });
    if (!projects.length) {
      updateSliderMeta();
      return;
    }

    renderRemoteProjects(projects);
  } catch (error) {
    console.error("Failed to load remote projects:", error);
    updateSliderMeta();
  }
}

function openProjectById(projectId) {
  if (!projectId) return;

  const matchingSlide = getAllSliderSlides().find(
    (slide) => slide.getAttribute("data-project") === String(projectId)
  );

  if (!matchingSlide) return;

  openSliderForProject(String(projectId), {
    startIndex: 0,
    returnHash: "#projects",
    returnScrollY: window.scrollY,
  });
}

function handleDeepLink() {
  try {
    const params = new URLSearchParams(window.location.search);
    let projectParam = params.get("project");
    if (!projectParam && window.location.hash && window.location.hash !== "#slider") {
      projectParam = window.location.hash.replace(/^#/, "");
    }

    if (projectParam) {
      openProjectById(projectParam);
    }
  } catch (error) {
    console.error("Deep link parsing failed:", error);
  }
}

sliderPanel?.addEventListener(
  "touchstart",
  (event) => {
    sliderTouchStartX = event.touches[0]?.clientX || 0;
    sliderTouchDeltaX = 0;
    stopSliderAutoplay();
  },
  { passive: true }
);

sliderPanel?.addEventListener(
  "touchmove",
  (event) => {
    const currentX = event.touches[0]?.clientX || 0;
    sliderTouchDeltaX = currentX - sliderTouchStartX;
  },
  { passive: true }
);

sliderPanel?.addEventListener("touchend", () => {
  if (Math.abs(sliderTouchDeltaX) > 50) {
    if (sliderTouchDeltaX < 0) {
      nextSliderSlide();
    } else {
      setSliderSlide(activeProjectIndex - 1);
    }
  }

  sliderTouchStartX = 0;
  sliderTouchDeltaX = 0;
  startSliderAutoplay();
});

sliderPanel?.addEventListener("mouseenter", stopSliderAutoplay);
sliderPanel?.addEventListener("mouseleave", startSliderAutoplay);
sliderBackdrop?.addEventListener("click", (event) => {
  event.preventDefault();
  closeSliderAndRestorePosition();
});
sliderClose?.addEventListener("click", (event) => {
  event.preventDefault();
  closeSliderAndRestorePosition();
});

window.addEventListener("hashchange", syncSliderState);
window.addEventListener("load", syncSliderState);
window.addEventListener("keydown", (event) => {
  if (!slider || !slider.matches(":target")) return;

  if (event.key === "ArrowRight") {
    event.preventDefault();
    nextSliderSlide();
  } else if (event.key === "ArrowLeft") {
    event.preventDefault();
    setSliderSlide(activeProjectIndex - 1);
  } else if (event.key === "Escape") {
    event.preventDefault();
    closeSliderAndRestorePosition();
  }
});

document.addEventListener("click", (event) => {
  const trigger =
    event.target instanceof Element
      ? event.target.closest(".project-card__link[data-project-gallery]")
      : null;

  if (trigger) {
    event.preventDefault();
    const parentSection = trigger.closest(".section");
    stopSliderAutoplay();
    openSliderForProject(
      trigger.getAttribute("data-project-gallery") || activeProjectGallery,
      {
        startIndex: 0,
        returnHash: parentSection?.id ? `#${parentSection.id}` : "#projects",
        returnScrollY: window.scrollY,
      }
    );
    return;
  }

  const control =
    event.target instanceof Element
      ? event.target.closest(".css-prev, .css-next, .dot")
      : null;

  if (!control) return;

  event.preventDefault();

  if (control.classList.contains("css-prev")) {
    setSliderSlide(activeProjectIndex - 1);
    stopSliderAutoplay();
    startSliderAutoplay();
    return;
  }

  if (control.classList.contains("css-next")) {
    nextSliderSlide();
    stopSliderAutoplay();
    startSliderAutoplay();
    return;
  }

  const targetIndex = Number(control.getAttribute("data-slide-index")) || 0;
  setSliderSlide(targetIndex);
  stopSliderAutoplay();
  startSliderAutoplay();
});

const imageViewer = document.getElementById("image-viewer");
const imageViewerPanel = imageViewer?.querySelector(".image-viewer__panel");
const imageViewerBackdrop = imageViewer?.querySelector(".image-viewer__backdrop");
const imageViewerClose = document.getElementById("image-viewer-close");
const imageViewerThumbs = document.getElementById("image-viewer-thumbs");
const imageViewerCount = document.getElementById("image-viewer-count");
const imageViewerTitle = document.getElementById("image-viewer-title");
const imageViewerCaption = document.getElementById("image-viewer-caption");

let imageViewerItems = [];
let imageViewerIndex = 0;

function layoutImageViewerMasonry() {
  if (!imageViewerThumbs) return;

  const styles = window.getComputedStyle(imageViewerThumbs);
  const rowHeight = Number.parseFloat(styles.getPropertyValue("grid-auto-rows"));
  const rowGap = Number.parseFloat(styles.getPropertyValue("gap"));
  if (!rowHeight) return;

  const cards = Array.from(imageViewerThumbs.querySelectorAll(".image-viewer__thumb"));
  cards.forEach((card) => {
    if (!(card instanceof HTMLElement)) return;

    const applySpan = () => {
      card.style.gridRowEnd = "auto";
      const contentHeight = card.getBoundingClientRect().height;
      const rowSpan = Math.max(1, Math.ceil((contentHeight + rowGap) / (rowHeight + rowGap)));
      card.style.gridRowEnd = `span ${rowSpan}`;
    };

    const image = card.querySelector("img");
    if (image instanceof HTMLImageElement && !image.complete) {
      image.addEventListener("load", applySpan, { once: true });
    }

    window.requestAnimationFrame(applySpan);
  });
}

function getActiveProjectImages() {
  return getActiveProjectSlides()
    .map((slide, index) => {
      const image = slide.querySelector("img");
      const title = slide.querySelector("h3")?.textContent?.trim() || `Image ${index + 1}`;
      const caption = slide.querySelector("p")?.textContent?.trim() || "Gallery image";

      return {
        src: image?.getAttribute("src") || "",
        alt: image?.getAttribute("alt") || title,
        title,
        caption,
      };
    })
    .filter((item) => item.src);
}

function renderImageViewerThumbs() {
  if (!imageViewerThumbs) return;

  imageViewerThumbs.innerHTML = imageViewerItems
    .map(
      (item, index) => `
        <button
          type="button"
          class="image-viewer__thumb ${index === imageViewerIndex ? "image-viewer__thumb--active" : ""}"
          data-image-viewer-index="${index}"
          aria-label="Open image ${index + 1}"
        >
          <img src="${escapeHtml(item.src)}" alt="${escapeHtml(item.alt)}">
        </button>
      `
    )
    .join("");

  layoutImageViewerMasonry();
}

function updateImageViewer() {
  const activeItem = imageViewerItems[imageViewerIndex];
  if (!activeItem) return;

  if (imageViewerCount) {
    imageViewerCount.textContent = `${String(imageViewerIndex + 1).padStart(2, "0")} / ${String(
      imageViewerItems.length
    ).padStart(2, "0")}`;
  }

  if (imageViewerTitle) {
    imageViewerTitle.textContent = activeItem.title;
  }

  if (imageViewerCaption) {
    imageViewerCaption.textContent = activeItem.caption;
  }

  renderImageViewerThumbs();
}

function setImageViewerIndex(index) {
  if (!imageViewerItems.length) return;
  imageViewerIndex = ((index % imageViewerItems.length) + imageViewerItems.length) % imageViewerItems.length;
  updateImageViewer();
}

function openImageViewer(startIndex = 0) {
  if (!imageViewer) return;

  imageViewerItems = getActiveProjectImages();
  if (!imageViewerItems.length) return;

  imageViewerIndex = Math.max(0, Math.min(startIndex, imageViewerItems.length - 1));
  updateImageViewer();
  imageViewer.classList.add("image-viewer--open");
  imageViewer.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
  imageViewerPanel?.focus();
}

function closeImageViewer() {
  if (!imageViewer) return;
  imageViewer.classList.remove("image-viewer--open");
  imageViewer.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
}

imageViewerBackdrop?.addEventListener("click", closeImageViewer);
imageViewerClose?.addEventListener("click", closeImageViewer);
sliderViewImageBtn?.addEventListener("click", () => {
  openImageViewer(activeProjectIndex);
});

imageViewerThumbs?.addEventListener("click", (event) => {
  const thumb =
    event.target instanceof Element
      ? event.target.closest("[data-image-viewer-index]")
      : null;

  if (!thumb) return;

  const nextIndex = Number(thumb.getAttribute("data-image-viewer-index"));
  if (Number.isNaN(nextIndex)) return;

  closeImageViewer();
  setSliderSlide(nextIndex);
  sliderPanel?.focus();
  stopSliderAutoplay();
  startSliderAutoplay();
});

window.addEventListener("keydown", (event) => {
  if (!imageViewer || imageViewer.getAttribute("aria-hidden") === "true") return;

  if (event.key === "Escape") {
    event.preventDefault();
    closeImageViewer();
  } else if (event.key === "ArrowRight") {
    event.preventDefault();
    setImageViewerIndex(imageViewerIndex + 1);
  } else if (event.key === "ArrowLeft") {
    event.preventDefault();
    setImageViewerIndex(imageViewerIndex - 1);
  }
});

window.addEventListener("resize", () => {
  if (!imageViewer || imageViewer.getAttribute("aria-hidden") === "true") return;
  layoutImageViewerMasonry();
});

async function initPage() {
  updateActiveNav();
  animateSkills();
  updateSliderMeta();
  syncSliderState();
  await Promise.all([loadSkillsFromSupabase(), loadProjectsFromSupabase()]);
  animateSkills();
  handleDeepLink();
  syncSliderState();
}

initPage();
