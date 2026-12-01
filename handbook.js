/**
 * ============================================================
 *  TEAM OJAS RACING — HANDBOOK VIEWER CLIENT-SIDE LOGIC
 * ============================================================
 *  - Fetches tasks & rulebook URLs via OjasHandbookStore
 *  - Groups and filters by department
 *  - Interactive accordion expansion for unlocked tasks
 *  - Named reference links & attached engineering photos + lightbox
 * ============================================================
 */

(function () {
  'use strict';

  const Store = window.OjasHandbookStore;
  const DEPARTMENTS = Store ? Store.DEPARTMENTS : [
    'Vehicle Dynamics',
    'Powertrain',
    'Aerodynamics',
    'Structures',
    'Electrical',
    'Autonomous',
    'Extras'
  ];

  let currentDepartment = 'Vehicle Dynamics';
  let allTasks = [];
  let tasksByDept = {};

  function escapeHtml(str) {
    return Store ? Store.escapeHtml(str) : String(str || '');
  }

  function safeHttpUrl(url) {
    return Store ? Store.safeHttpUrl(url) : String(url || '');
  }

  // ── 1. Fetch Handbook Tasks via Shared Store ───────────────
  async function fetchHandbookTasks() {
    const tasksContainer = document.getElementById('handbook-tasks-container');
    if (tasksContainer) {
      renderSkeleton(tasksContainer);
    }

    try {
      const result = await Store.fetchTasks();
      processTasks(result.tasks || []);
    } catch (err) {
      console.error('[Handbook] Failed to load tasks:', err);
      processTasks([]);
    }
  }

  // ── 2. Group & Process Tasks ──────────────────────────────
  function processTasks(tasks) {
    allTasks = tasks || [];
    tasksByDept = {};

    DEPARTMENTS.forEach(dept => {
      tasksByDept[dept] = [];
    });

    allTasks.forEach(task => {
      const dept = Store ? Store.normalizeDepartment(task.department) : (task.department || 'Extras');
      if (!tasksByDept[dept]) {
        tasksByDept[dept] = [];
      }
      tasksByDept[dept].push({ ...task, department: dept });
    });

    Object.keys(tasksByDept).forEach(dept => {
      tasksByDept[dept].sort((a, b) => (a.task_number || 0) - (b.task_number || 0));
    });

    updateSidebarBadges();
    renderDepartmentTasks(currentDepartment);
  }

  // ── 3. Update Sidebar Task Counts ─────────────────────────
  function updateSidebarBadges() {
    DEPARTMENTS.forEach(dept => {
      const badge = document.querySelector(`.sidebar-count-badge[data-dept="${dept}"]`);
      if (badge) {
        const deptTasks = tasksByDept[dept] || [];
        const unlockedCount = deptTasks.filter(t => t.is_unlocked).length;
        badge.textContent = `${unlockedCount}/${deptTasks.length}`;
        badge.title = `${unlockedCount} of ${deptTasks.length} tasks unlocked`;
      }
    });
  }

  // ── 4. Render Tasks for Selected Department ───────────────
  function renderDepartmentTasks(department) {
    currentDepartment = department;

    const titleEl = document.getElementById('current-dept-title');
    const countEl = document.getElementById('current-dept-stats');
    if (titleEl) {
      titleEl.innerHTML = `<span class="gold-accent">${escapeHtml(department)}</span> MODULE`;
    }

    const tasks = tasksByDept[department] || [];
    const unlockedCount = tasks.filter(t => t.is_unlocked).length;

    if (countEl) {
      countEl.innerHTML = `<strong>${unlockedCount}</strong> of <strong>${tasks.length}</strong> Tasks Unlocked`;
    }

    document.querySelectorAll('.sidebar-btn[data-dept]').forEach(btn => {
      const isActive = btn.getAttribute('data-dept') === department;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
    });

    const container = document.getElementById('handbook-tasks-container');
    if (!container) return;

    if (tasks.length === 0) {
      container.innerHTML = `
        <div class="handbook-empty-state">
          <div class="empty-state-title">No Modules Published Yet</div>
          <p class="empty-state-desc">There are currently no tasks listed under the ${escapeHtml(department)} department. Check back soon.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = tasks.map(task => renderTaskAccordion(task)).join('');
    attachAccordionListeners(container);
  }

  // ── 5. HTML Template for Task Accordion ───────────────────
  function renderTaskAccordion(task) {
    const isUnlocked = Boolean(task.is_unlocked);
    const lockedClass = isUnlocked ? '' : 'is-locked';
    const taskNumFormatted = String(task.task_number || 1).padStart(2, '0');

    const statusBadge = isUnlocked
      ? `
        <span class="badge-status unlocked">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="20 6 9 17 4 12"></polyline>
          </svg>
          UNLOCKED
        </span>
      `
      : `
        <span class="badge-status locked" title="Module locked. Prerequisite tasks required.">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
            <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
          </svg>
          LOCKED
        </span>
      `;

    const linksHtml = renderLinksHtml(task.links);
    const photosHtml = renderPhotosHtml(task.photos);

    return `
      <article class="task-accordion-card ${lockedClass}" data-task-id="${escapeHtml(task.id || '')}" data-unlocked="${isUnlocked}">
        <header class="task-accordion-header" role="button" tabindex="${isUnlocked ? '0' : '-1'}" aria-expanded="false">
          <div class="task-header-left">
            <span class="task-num-badge">#${taskNumFormatted}</span>
            <h2 class="task-title" title="${escapeHtml(task.title || '')}">${escapeHtml(task.title || 'Untitled Task')}</h2>
          </div>
          <div class="task-header-right">
            ${statusBadge}
            <svg class="accordion-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="6 9 12 15 18 9"></polyline>
            </svg>
          </div>
        </header>

        <div class="task-accordion-body">
          <div class="task-content-inner">
            <div class="task-section-block">
              <div class="task-block-label">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                  <polyline points="14 2 14 8 20 8"></polyline>
                  <line x1="16" y1="13" x2="8" y2="13"></line>
                  <line x1="16" y1="17" x2="8" y2="17"></line>
                  <polyline points="10 9 9 9 8 9"></polyline>
                </svg>
                Study Questions & Technical Milestones
              </div>
              <div class="task-questions-box">${formatQuestions(task.questions)}</div>
            </div>

            ${photosHtml}

            <div class="task-section-block">
              <div class="task-block-label">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path>
                  <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path>
                </svg>
                Engineering References & Links
              </div>
              <div class="task-links-group">
                ${linksHtml}
              </div>
            </div>
          </div>
        </div>
      </article>
    `;
  }

  // ── 6. Accordion Interactivity & Photo Lightbox ────────────
  function attachAccordionListeners(container) {
    const cards = container.querySelectorAll('.task-accordion-card');

    cards.forEach(card => {
      const isUnlocked = card.getAttribute('data-unlocked') === 'true';
      const header = card.querySelector('.task-accordion-header');
      if (!isUnlocked) return;

      const toggleAccordion = () => {
        const isOpen = card.classList.contains('is-open');
        card.classList.toggle('is-open', !isOpen);
        if (header) {
          header.setAttribute('aria-expanded', !isOpen ? 'true' : 'false');
        }
      };

      if (header) {
        header.addEventListener('click', toggleAccordion);
        header.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            toggleAccordion();
          }
        });
      }
    });

    container.querySelectorAll('.task-photo-thumb-card').forEach(thumb => {
      thumb.addEventListener('click', () => {
        const url = thumb.getAttribute('data-photo-url');
        const title = thumb.getAttribute('data-photo-name') || 'Reference Diagram';
        if (url) openPhotoLightbox(url, title);
      });
    });
  }

  window.openPhotoLightbox = function (url, title) {
    const modal = document.getElementById('photo-lightbox-modal');
    const img = document.getElementById('lightbox-photo-img');
    const cap = document.getElementById('lightbox-photo-title');
    if (!modal || !img) return;
    img.src = url;
    if (cap) cap.textContent = title || 'Engineering Reference Photo';
    modal.style.display = 'flex';
  };

  window.closePhotoLightbox = function () {
    const modal = document.getElementById('photo-lightbox-modal');
    const img = document.getElementById('lightbox-photo-img');
    if (modal) modal.style.display = 'none';
    if (img) img.src = '';
  };

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') window.closePhotoLightbox();
  });

  // ── 7. Helpers: Format Questions, Links & Photos ──────────
  function formatQuestions(text) {
    if (!text) return '<span class="task-links-empty">No specific questions entered for this task.</span>';
    return escapeHtml(text);
  }

  function renderLinksHtml(rawLinks) {
    const links = Store ? Store.normalizeLinks(rawLinks) : [];
    if (!links || links.length === 0) {
      return '<span class="task-links-empty">No external reference links provided for this module.</span>';
    }

    return links.map(link => {
      const safeUrl = safeHttpUrl(link.url);
      const label = link.name || link.url;
      return `
        <a class="task-link-pill" href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener noreferrer" title="${escapeHtml(safeUrl)}">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
            <polyline points="15 3 21 3 21 9"></polyline>
            <line x1="10" y1="14" x2="21" y2="3"></line>
          </svg>
          <span>${escapeHtml(label)}</span>
        </a>
      `;
    }).join('');
  }

  function renderPhotosHtml(rawPhotos) {
    const photos = Store ? Store.normalizePhotos(rawPhotos) : [];
    if (!photos || photos.length === 0) return '';

    const cards = photos.map(photo => `
      <button type="button" class="task-photo-thumb-card" data-photo-url="${escapeHtml(photo.url)}" data-photo-name="${escapeHtml(photo.name)}" title="Click to enlarge ${escapeHtml(photo.name)}">
        <div class="task-photo-img-wrap">
          <img src="${escapeHtml(photo.url)}" alt="${escapeHtml(photo.name)}" loading="lazy" />
        </div>
        <div class="task-photo-caption">${escapeHtml(photo.name)}</div>
      </button>
    `).join('');

    return `
      <div class="task-section-block">
        <div class="task-block-label">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
            <circle cx="8.5" cy="8.5" r="1.5"></circle>
            <polyline points="21 15 16 10 5 21"></polyline>
          </svg>
          Attached Reference Photos &amp; Diagrams (${photos.length})
        </div>
        <div class="task-photos-grid">
          ${cards}
        </div>
      </div>
    `;
  }

  function renderSkeleton(container) {
    container.innerHTML = `
      <div class="tasks-accordion-list">
        <div class="handbook-skeleton"></div>
        <div class="handbook-skeleton" style="opacity: 0.7;"></div>
        <div class="handbook-skeleton" style="opacity: 0.4;"></div>
      </div>
    `;
  }

  // ── 8. Rulebook URLs Sync ─────────────────────────────────
  async function updateRulebookUI() {
    const cfg = Store ? await Store.fetchRulebookConfig() : null;
    if (!cfg) return;

    const btnWebFsg = document.getElementById('btn-web-fsg');
    if (btnWebFsg && cfg.fsg && cfg.fsg.webpageUrl) {
      btnWebFsg.href = safeHttpUrl(cfg.fsg.webpageUrl);
    }

    const btnWebFb = document.getElementById('btn-web-fb');
    if (btnWebFb && cfg.formulaBharat && cfg.formulaBharat.webpageUrl) {
      btnWebFb.href = safeHttpUrl(cfg.formulaBharat.webpageUrl);
    }
  }

  // ── 9. Sidebar Event Listeners ────────────────────────────
  function setupSidebarNavigation() {
    document.querySelectorAll('.sidebar-btn[data-dept]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const dept = btn.getAttribute('data-dept');
        if (dept && dept !== currentDepartment) {
          renderDepartmentTasks(dept);

          if (window.innerWidth <= 960) {
            const contentBanner = document.getElementById('handbook-content-anchor');
            if (contentBanner) {
              contentBanner.scrollIntoView({ behavior: 'smooth' });
            }
          }
        }
      });
    });

    const fsgNav = document.getElementById('sidebar-nav-fsg');
    if (fsgNav) {
      fsgNav.addEventListener('click', (e) => {
        e.preventDefault();
        const section = document.getElementById('fsg-rulebook-section');
        if (section) {
          section.scrollIntoView({ behavior: 'smooth', block: 'center' });
          section.style.transition = 'outline 0.3s ease';
          section.style.outline = '2px solid var(--color-gold-bright)';
          setTimeout(() => { section.style.outline = 'none'; }, 1500);
        }
      });
    }

    const fbNav = document.getElementById('sidebar-nav-fb');
    if (fbNav) {
      fbNav.addEventListener('click', (e) => {
        e.preventDefault();
        const section = document.getElementById('fb-rulebook-section');
        if (section) {
          section.scrollIntoView({ behavior: 'smooth', block: 'center' });
          section.style.transition = 'outline 0.3s ease';
          section.style.outline = '2px solid var(--color-gold-bright)';
          setTimeout(() => { section.style.outline = 'none'; }, 1500);
        }
      });
    }
  }

  // ── 10. DOM Ready Initialization ──────────────────────────
  document.addEventListener('DOMContentLoaded', () => {
    setupSidebarNavigation();
    updateRulebookUI();
    fetchHandbookTasks();
  });

})();
