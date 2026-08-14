// Application State & Storage
let state = {
  allJobs: [],
  filteredJobs: [],
  bookmarkedJobs: [],
  currentTab: 'browse', // 'browse' | 'bookmarks'
  activeCategory: 'All',
  quickFilter: 'all', // 'all' | 'today' | 'salary' | 'india' | 'tech' | 'design'
  viewMode: 'grid', // 'grid' | 'list'
  searchQuery: '',
  locationQuery: '',
  selectedSources: ['Himalayas', 'Remotive', 'We Work Remotely', 'RemoteOK'],
  salaryOnly: false,
  indiaOnly: false,
  sortBy: 'newest',
  currentPage: 1,
  jobsPerPage: 12
};

// DOM Elements Selection
const jobsContainer = document.getElementById('jobs-container');
const resultsCount = document.getElementById('results-count');
const searchInput = document.getElementById('search-input');
const searchClear = document.getElementById('search-clear');
const locationInput = document.getElementById('location-input');
const salaryToggle = document.getElementById('salary-toggle');
const indiaToggle = document.getElementById('india-toggle');
const sortSelect = document.getElementById('sort-select');
const categoryFiltersContainer = document.getElementById('category-filters-container');
const quickFiltersContainer = document.getElementById('quick-filters-container');
const resetFiltersBtn = document.getElementById('reset-filters');
const paginationContainer = document.getElementById('pagination-container');

// View Mode Buttons
const viewGridBtn = document.getElementById('view-grid-btn');
const viewListBtn = document.getElementById('view-list-btn');

// Header Navigation
const navBrowse = document.getElementById('nav-browse');
const navBookmarks = document.getElementById('nav-bookmarks');
const bookmarkBadge = document.getElementById('bookmark-badge');

// Stats Elements
const statTotalJobs = document.getElementById('stat-total-jobs');
const statTotalCompanies = document.getElementById('stat-total-companies');
const statSalaryTransparency = document.getElementById('stat-salary-transparency');
const lastUpdatedTime = document.getElementById('last-updated');

// Modal Dialog Elements
const jobModal = document.getElementById('jobModal');
const modalCloseBtn = document.getElementById('modal-close-btn');
const modalLogo = document.getElementById('modal-logo');
const modalTitle = document.getElementById('modal-title');
const modalCompany = document.getElementById('modal-company');
const modalSourceBadge = document.getElementById('modal-source-badge');
const modalLocation = document.getElementById('modal-location');
const modalSalary = document.getElementById('modal-salary');
const modalDate = document.getElementById('modal-date');
const modalTags = document.getElementById('modal-tags-container');
const modalBody = document.getElementById('modal-body-content');
const modalBookmarkBtn = document.getElementById('modal-bookmark');
const modalBookmarkText = document.getElementById('modal-bookmark-text');
const modalBookmarkIcon = document.getElementById('modal-bookmark-icon');
const modalShareBtn = document.getElementById('modal-share');
const modalApplyBtn = document.getElementById('modal-apply');
const toastNotification = document.getElementById('toast');

// Source Checkboxes
const srcHimalayas = document.getElementById('src-himalayas');
const srcRemotive = document.getElementById('src-remotive');
const srcWwr = document.getElementById('src-wwr');
const srcRemoteok = document.getElementById('src-remoteok');

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
  loadSavedSettings();
  setupEventListeners();
  setupKeyboardShortcuts();
  fetchJobs();
});

// Load Bookmarks & View Mode from Local Storage
function loadSavedSettings() {
  const savedBookmarks = localStorage.getItem('jobsphere_bookmarks');
  if (savedBookmarks) {
    try { state.bookmarkedJobs = JSON.parse(savedBookmarks); } catch (e) {}
  }
  updateBookmarkBadge();

  const savedView = localStorage.getItem('jobsphere_view_mode');
  if (savedView === 'list' || savedView === 'grid') {
    state.viewMode = savedView;
  }
  updateViewModeUI();
}

// Save Bookmarks to Local Storage
function saveBookmarks() {
  localStorage.setItem('jobsphere_bookmarks', JSON.stringify(state.bookmarkedJobs));
  updateBookmarkBadge();
}

// Save View Mode Preference
function saveViewMode() {
  localStorage.setItem('jobsphere_view_mode', state.viewMode);
}

// Update Header Bookmark Badge Count
function updateBookmarkBadge() {
  const count = state.bookmarkedJobs.length;
  if (count > 0) {
    bookmarkBadge.textContent = count;
    bookmarkBadge.classList.remove('hidden');
  } else {
    bookmarkBadge.classList.add('hidden');
  }
}

// Setup Event Listeners
function setupEventListeners() {
  // Navigation Tabs
  navBrowse.addEventListener('click', () => switchTab('browse'));
  navBookmarks.addEventListener('click', () => switchTab('bookmarks'));

  // View Mode Switchers
  if (viewGridBtn && viewListBtn) {
    viewGridBtn.addEventListener('click', () => setViewMode('grid'));
    viewListBtn.addEventListener('click', () => setViewMode('list'));
  }

  // Quick Filter Pills Bar
  if (quickFiltersContainer) {
    quickFiltersContainer.querySelectorAll('.quick-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        quickFiltersContainer.querySelectorAll('.quick-chip').forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
        state.quickFilter = chip.dataset.filter;
        state.currentPage = 1;
        applyFilters();
      });
    });
  }

  // Search input with debouncing
  let searchDebounceTimer;
  searchInput.addEventListener('input', (e) => {
    state.searchQuery = e.target.value.trim();
    if (state.searchQuery) {
      searchClear.classList.remove('hidden');
    } else {
      searchClear.classList.add('hidden');
    }
    
    clearTimeout(searchDebounceTimer);
    searchDebounceTimer = setTimeout(() => {
      state.currentPage = 1;
      applyFilters();
    }, 300);
  });

  searchClear.addEventListener('click', () => {
    searchInput.value = '';
    state.searchQuery = '';
    searchClear.classList.add('hidden');
    state.currentPage = 1;
    applyFilters();
  });

  // Location filter with debouncing
  let locDebounceTimer;
  locationInput.addEventListener('input', (e) => {
    state.locationQuery = e.target.value.trim();
    clearTimeout(locDebounceTimer);
    locDebounceTimer = setTimeout(() => {
      state.currentPage = 1;
      applyFilters();
    }, 250);
  });

  // Sources Checkboxes
  const handleSourceChange = () => {
    const sources = [];
    if (srcHimalayas.checked) sources.push('Himalayas');
    if (srcRemotive.checked) sources.push('Remotive');
    if (srcWwr.checked) sources.push('We Work Remotely');
    if (srcRemoteok.checked) sources.push('RemoteOK');
    state.selectedSources = sources;
    state.currentPage = 1;
    applyFilters();
  };

  srcHimalayas.addEventListener('change', handleSourceChange);
  srcRemotive.addEventListener('change', handleSourceChange);
  srcWwr.addEventListener('change', handleSourceChange);
  srcRemoteok.addEventListener('change', handleSourceChange);

  // Toggles
  salaryToggle.addEventListener('change', (e) => {
    state.salaryOnly = e.target.checked;
    state.currentPage = 1;
    applyFilters();
  });

  indiaToggle.addEventListener('change', (e) => {
    state.indiaOnly = e.target.checked;
    state.currentPage = 1;
    applyFilters();
  });

  // Sort Selector
  sortSelect.addEventListener('change', (e) => {
    state.sortBy = e.target.value;
    applyFilters();
  });

  // Reset Filters button
  if (resetFiltersBtn) {
    resetFiltersBtn.addEventListener('click', resetFilters);
  }

  // Modal Close Actions
  modalCloseBtn.addEventListener('click', closeJobModal);

  // Light dismiss fallback for modal background click
  jobModal.addEventListener('click', (event) => {
    if (event.target === jobModal) {
      closeJobModal();
    }
  });

  // Modal Actions
  modalShareBtn.addEventListener('click', shareJob);
  modalBookmarkBtn.addEventListener('click', toggleModalBookmark);
}

// Global Keyboard Shortcuts (Cmd+K focus search, Esc close modal)
function setupKeyboardShortcuts() {
  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
      e.preventDefault();
      searchInput.focus();
      searchInput.select();
    } else if (e.key === '/' && document.activeElement !== searchInput && document.activeElement !== locationInput) {
      e.preventDefault();
      searchInput.focus();
    } else if (e.key === 'Escape' && jobModal.hasAttribute('open')) {
      closeJobModal();
    }
  });
}

// Toggle View Mode (Grid vs Compact List)
function setViewMode(mode) {
  state.viewMode = mode;
  saveViewMode();
  updateViewModeUI();
  renderJobsList();
}

function updateViewModeUI() {
  if (state.viewMode === 'list') {
    jobsContainer.className = 'jobs-list view-list';
    if (viewListBtn) viewListBtn.classList.add('active');
    if (viewGridBtn) viewGridBtn.classList.remove('active');
  } else {
    jobsContainer.className = 'jobs-list view-grid';
    if (viewGridBtn) viewGridBtn.classList.add('active');
    if (viewListBtn) viewListBtn.classList.remove('active');
  }
}

// Fetch Job Postings from Backend API
async function fetchJobs() {
  showSkeletons();
  try {
    const res = await fetch('/api/jobs');
    if (!res.ok) throw new Error(`HTTP Error ${res.status}`);
    const data = await res.json();
    
    state.allJobs = data.jobs || [];
    
    // Set last updated time string
    if (data.lastUpdated) {
      const updatedDate = new Date(data.lastUpdated);
      lastUpdatedTime.textContent = `Synced ${updatedDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    } else {
      lastUpdatedTime.textContent = 'Synced just now';
    }

    renderStats();
    renderCategoryFilters();
    applyFilters();
  } catch (error) {
    console.error('Error fetching job postings:', error);
    jobsContainer.innerHTML = `
      <div class="empty-state glass">
        <svg class="empty-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>
        <h4 class="empty-title">Failed to Sync Postings</h4>
        <p class="empty-text">We couldn't connect to the JobSphere data service. Please ensure the backend server is running and try again.</p>
        <button onclick="fetchJobs()" class="btn btn-primary">Retry Sync</button>
      </div>
    `;
  }
}

// Render Dashboard Statistics
function renderStats() {
  statTotalJobs.textContent = state.allJobs.length.toLocaleString();
  
  const companies = new Set(state.allJobs.map(job => job.company.toLowerCase().trim()));
  statTotalCompanies.textContent = companies.size.toLocaleString();
  
  const jobsWithSalary = state.allJobs.filter(job => job.salary && job.salary.trim() !== '');
  const percentage = state.allJobs.length > 0 
    ? Math.round((jobsWithSalary.length / state.allJobs.length) * 100) 
    : 0;
  statSalaryTransparency.textContent = `${percentage}%`;
}

// Render Sidebar Category Filters
function renderCategoryFilters() {
  const counts = { All: state.allJobs.length };
  state.allJobs.forEach(job => {
    const cat = job.category || 'Other';
    counts[cat] = (counts[cat] || 0) + 1;
  });

  const categories = ['All', 'Engineering', 'Design', 'Product'];
  
  categoryFiltersContainer.innerHTML = categories.map(cat => {
    const count = counts[cat] || 0;
    const isActive = state.activeCategory === cat;
    
    return `
      <button class="cat-btn ${isActive ? 'active' : ''}" data-category="${cat}">
        <span>${cat}</span>
        <span class="cat-count">${count}</span>
      </button>
    `;
  }).join('');

  categoryFiltersContainer.querySelectorAll('.cat-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      categoryFiltersContainer.querySelectorAll('.cat-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.activeCategory = btn.dataset.category;
      state.currentPage = 1;
      applyFilters();
    });
  });
}

// Apply Filters to State
function applyFilters() {
  let filtered = [...state.allJobs];

  // 1. Tab filtering (Saved jobs vs All)
  if (state.currentTab === 'bookmarks') {
    filtered = filtered.filter(job => state.bookmarkedJobs.includes(job.id));
  }

  // 2. Quick Filter Chips
  if (state.quickFilter === 'today') {
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    filtered = filtered.filter(job => new Date(job.published_at) >= oneDayAgo);
  } else if (state.quickFilter === 'salary') {
    filtered = filtered.filter(job => job.salary && job.salary.trim() !== '');
  } else if (state.quickFilter === 'india') {
    filtered = filtered.filter(job => {
      const loc = job.location.toLowerCase();
      return loc.includes('india') || loc.includes('worldwide') || loc.includes('global') || loc.includes('anywhere') || loc === 'remote';
    });
  } else if (state.quickFilter === 'tech') {
    filtered = filtered.filter(job => job.category === 'Engineering');
  } else if (state.quickFilter === 'design') {
    filtered = filtered.filter(job => job.category === 'Design' || job.category === 'Product');
  }

  // 3. Category filter
  if (state.activeCategory !== 'All') {
    filtered = filtered.filter(job => job.category === state.activeCategory);
  }

  // 4. Search query
  if (state.searchQuery) {
    const q = state.searchQuery.toLowerCase();
    filtered = filtered.filter(job => {
      return (
        job.title.toLowerCase().includes(q) ||
        job.company.toLowerCase().includes(q) ||
        job.description.toLowerCase().includes(q) ||
        (Array.isArray(job.tags) && job.tags.some(t => t.toLowerCase().includes(q)))
      );
    });
  }

  // 5. Source platforms
  filtered = filtered.filter(job => state.selectedSources.includes(job.source));

  // 6. Location filter
  if (state.locationQuery) {
    const loc = state.locationQuery.toLowerCase();
    filtered = filtered.filter(job => job.location.toLowerCase().includes(loc));
  }

  // 7. Salary toggle
  if (state.salaryOnly) {
    filtered = filtered.filter(job => job.salary && job.salary.trim() !== '');
  }

  // 8. India toggle
  if (state.indiaOnly) {
    filtered = filtered.filter(job => {
      const loc = job.location.toLowerCase();
      return loc.includes('india') || loc.includes('worldwide') || loc.includes('global') || loc.includes('anywhere') || loc === 'remote';
    });
  }

  // 9. Sorting
  if (state.sortBy === 'newest') {
    filtered.sort((a, b) => new Date(b.published_at) - new Date(a.published_at));
  } else if (state.sortBy === 'oldest') {
    filtered.sort((a, b) => new Date(a.published_at) - new Date(b.published_at));
  } else if (state.sortBy === 'company-az') {
    filtered.sort((a, b) => a.company.localeCompare(b.company));
  } else if (state.sortBy === 'title-az') {
    filtered.sort((a, b) => a.title.localeCompare(b.title));
  }

  state.filteredJobs = filtered;
  resultsCount.textContent = `Found ${filtered.length} matching position${filtered.length === 1 ? '' : 's'}`;
  
  renderJobsList();
  renderPagination();
}

// Render Job Card List
function renderJobsList() {
  if (state.filteredJobs.length === 0) {
    jobsContainer.innerHTML = `
      <div class="empty-state glass">
        <svg class="empty-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
        <h4 class="empty-title">No Matching Openings</h4>
        <p class="empty-text">No positions match your current search terms or filter constraints. Try expanding your search query or reset your filters.</p>
        <button onclick="resetFilters()" class="btn btn-primary">Reset All Filters</button>
      </div>
    `;
    paginationContainer.classList.add('hidden');
    return;
  }

  const startIndex = (state.currentPage - 1) * state.jobsPerPage;
  const endIndex = startIndex + state.jobsPerPage;
  const paginatedJobs = state.filteredJobs.slice(startIndex, endIndex);

  jobsContainer.innerHTML = paginatedJobs.map(job => {
    const isSaved = state.bookmarkedJobs.includes(job.id);
    const sourceClass = `source-${job.source.toLowerCase().replace(/\s+/g, '-')}`;
    
    // Logo HTML
    let logoHtml = `<div class="company-logo-fallback">${job.company.charAt(0).toUpperCase()}</div>`;
    if (job.company_logo) {
      logoHtml = `<img src="${job.company_logo}" alt="${job.company} Logo" class="company-logo-img" onerror="this.outerHTML='<div class=\\'company-logo-fallback\\'>${job.company.charAt(0).toUpperCase()}</div>'">`;
    }

    // Salary Badge
    let salaryBadge = '';
    if (job.salary && job.salary.trim() !== '') {
      salaryBadge = `<span class="badge badge-salary">${job.salary}</span>`;
    }

    // Relative Time calculation & Freshness Badge
    const timeInfo = calculateFreshness(job.published_at);
    let freshnessBadge = `<span class="badge ${timeInfo.badgeClass}">${timeInfo.text}</span>`;

    // Tags list (limit 3)
    const tagsHtml = (job.tags || [])
      .slice(0, 2)
      .map(tag => `<span class="badge badge-tag">${tag}</span>`)
      .join('');

    return `
      <div class="job-card glass" onclick="handleCardClick(event, '${job.id}')">
        <div class="job-card-header">
          <div class="company-logo-container">
            ${logoHtml}
          </div>
          <div class="job-card-title-group">
            <h4 class="job-title-text">${job.title}</h4>
            <span class="company-name-text">${job.company}</span>
          </div>
          <button class="bookmark-btn ${isSaved ? 'saved' : ''}" data-job-id="${job.id}" onclick="handleBookmarkClick(event)" aria-label="Bookmark job">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path></svg>
          </button>
        </div>

        <div class="job-card-meta">
          <div class="meta-item">
            <svg class="meta-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
            <span>${job.location}</span>
          </div>
          <span class="dot-separator"></span>
          <span class="badge source-badge ${sourceClass}">${job.source}</span>
        </div>

        <div class="job-card-tags">
          ${freshnessBadge}
          ${salaryBadge}
          ${tagsHtml}
        </div>

        <div class="card-footer-actions">
          <span class="quick-view-text">
            View Details
            <svg width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg>
          </span>
        </div>
      </div>
    `;
  }).join('');
}

// Calculate Freshness Badge
function calculateFreshness(dateString) {
  const date = new Date(dateString);
  const now = new Date();
  const diffHours = Math.floor((now - date) / (1000 * 60 * 60));

  if (diffHours < 24) {
    return { text: diffHours <= 1 ? '🔥 Just posted' : `🔥 ${diffHours}h ago`, badgeClass: 'badge-fresh-today' };
  } else if (diffHours < 72) {
    const days = Math.floor(diffHours / 24);
    return { text: `🟢 ${days}d ago`, badgeClass: 'badge-fresh-recent' };
  } else {
    const days = Math.floor(diffHours / 24);
    return { text: `${days}d ago`, badgeClass: 'badge-tag' };
  }
}

// Pagination Controls
function renderPagination() {
  const totalPages = Math.ceil(state.filteredJobs.length / state.jobsPerPage);
  
  if (totalPages <= 1) {
    paginationContainer.classList.add('hidden');
    return;
  }
  
  paginationContainer.classList.remove('hidden');
  let html = '';
  
  html += `
    <button class="page-btn" ${state.currentPage === 1 ? 'disabled' : ''} onclick="changePage(${state.currentPage - 1})" aria-label="Previous page">
      <svg width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><polyline points="15 18 9 12 15 6"></polyline></svg>
    </button>
  `;
  
  const startPage = Math.max(1, state.currentPage - 2);
  const endPage = Math.min(totalPages, state.currentPage + 2);
  
  if (startPage > 1) {
    html += `<button class="page-btn" onclick="changePage(1)">1</button>`;
    if (startPage > 2) html += `<span style="color: var(--text-muted); font-size: 0.8rem; padding: 0 0.2rem">...</span>`;
  }
  
  for (let i = startPage; i <= endPage; i++) {
    html += `
      <button class="page-btn ${state.currentPage === i ? 'active' : ''}" onclick="changePage(${i})">
        ${i}
      </button>
    `;
  }
  
  if (endPage < totalPages) {
    if (endPage < totalPages - 1) html += `<span style="color: var(--text-muted); font-size: 0.8rem; padding: 0 0.2rem">...</span>`;
    html += `<button class="page-btn" onclick="changePage(${totalPages})">${totalPages}</button>`;
  }
  
  html += `
    <button class="page-btn" ${state.currentPage === totalPages ? 'disabled' : ''} onclick="changePage(${state.currentPage + 1})" aria-label="Next page">
      <svg width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><polyline points="9 18 15 12 9 6"></polyline></svg>
    </button>
  `;
  
  paginationContainer.innerHTML = html;
}

window.changePage = function(pageNum) {
  state.currentPage = pageNum;
  applyFilters();
  window.scrollTo({ top: 0, behavior: 'smooth' });
};

// Reset Filters
function resetFilters() {
  state.searchQuery = '';
  state.locationQuery = '';
  state.activeCategory = 'All';
  state.quickFilter = 'all';
  state.selectedSources = ['Himalayas', 'Remotive', 'We Work Remotely', 'RemoteOK'];
  state.salaryOnly = false;
  state.indiaOnly = false;
  state.sortBy = 'newest';
  state.currentPage = 1;

  searchInput.value = '';
  searchClear.classList.add('hidden');
  locationInput.value = '';
  salaryToggle.checked = false;
  indiaToggle.checked = false;
  sortSelect.value = 'newest';
  
  srcHimalayas.checked = true;
  srcRemotive.checked = true;
  srcWwr.checked = true;
  srcRemoteok.checked = true;

  if (quickFiltersContainer) {
    quickFiltersContainer.querySelectorAll('.quick-chip').forEach(c => {
      if (c.dataset.filter === 'all') c.classList.add('active');
      else c.classList.remove('active');
    });
  }

  categoryFiltersContainer.querySelectorAll('.cat-btn').forEach(btn => {
    if (btn.dataset.category === 'All') btn.classList.add('active');
    else btn.classList.remove('active');
  });

  applyFilters();
}

// Switch tabs between Browse and Bookmarked list
function switchTab(tabName) {
  state.currentTab = tabName;
  state.currentPage = 1;
  
  if (tabName === 'browse') {
    navBrowse.classList.add('active');
    navBookmarks.classList.remove('active');
  } else {
    navBrowse.classList.remove('active');
    navBookmarks.classList.add('active');
  }
  
  applyFilters();
}

// Card clicks handler
window.handleCardClick = function(event, jobId) {
  if (event.target.closest('.bookmark-btn')) return;
  openJobModal(jobId);
};

// Card inline bookmark handler
window.handleBookmarkClick = function(event) {
  event.stopPropagation();
  const btn = event.currentTarget;
  const id = btn.dataset.jobId;
  const index = state.bookmarkedJobs.indexOf(id);
  
  if (index > -1) {
    state.bookmarkedJobs.splice(index, 1);
    btn.classList.remove('saved');
    showToast('Removed from saved positions');
  } else {
    state.bookmarkedJobs.push(id);
    btn.classList.add('saved');
    showToast('Position saved!');
  }
  
  saveBookmarks();
  
  if (state.currentTab === 'bookmarks') {
    applyFilters();
  }
};

// Open Job Details Modal
function openJobModal(jobId) {
  const job = state.allJobs.find(j => j.id === jobId);
  if (!job) return;

  modalTitle.textContent = job.title;
  modalCompany.textContent = job.company;
  
  if (job.company_logo) {
    modalLogo.innerHTML = `<img src="${job.company_logo}" alt="${job.company} Logo" class="company-logo-img" style="width: 48px; height: 48px;" onerror="this.outerHTML='<div class=\\'company-logo-fallback\\' style=\\'font-size: 1.5rem\\'>${job.company.charAt(0).toUpperCase()}</div>'">`;
  } else {
    modalLogo.innerHTML = `<div class="company-logo-fallback" style="width: 48px; height: 48px; font-size: 1.5rem">${job.company.charAt(0).toUpperCase()}</div>`;
  }

  modalSourceBadge.textContent = job.source;
  modalSourceBadge.className = `badge source-badge source-${job.source.toLowerCase().replace(/\s+/g, '-')}`;

  modalLocation.textContent = job.location;
  modalSalary.textContent = (job.salary && job.salary.trim() !== '') ? job.salary : 'Not Disclosed';
  modalDate.textContent = formatFullDate(job.published_at);

  const allTags = [job.category, ...(job.tags || [])].filter(Boolean);
  modalTags.innerHTML = allTags.map(tag => `<span class="badge badge-tag">${tag}</span>`).join('');

  modalBody.innerHTML = job.description;
  modalApplyBtn.href = job.url;
  
  const isSaved = state.bookmarkedJobs.includes(job.id);
  modalBookmarkBtn.dataset.jobId = job.id;
  updateModalBookmarkUI(isSaved);

  document.body.style.overflow = 'hidden';
  jobModal.showModal();
}

// Close Modal
function closeJobModal() {
  document.body.style.overflow = '';
  jobModal.close();
}

// Save toggle inside modal
function toggleModalBookmark() {
  const id = modalBookmarkBtn.dataset.jobId;
  const index = state.bookmarkedJobs.indexOf(id);
  let isSaved = false;

  if (index > -1) {
    state.bookmarkedJobs.splice(index, 1);
    showToast('Removed from saved positions');
  } else {
    state.bookmarkedJobs.push(id);
    showToast('Position saved!');
    isSaved = true;
  }

  saveBookmarks();
  updateModalBookmarkUI(isSaved);
  applyFilters();
}

function updateModalBookmarkUI(isSaved) {
  if (isSaved) {
    modalBookmarkBtn.classList.add('btn-primary');
    modalBookmarkBtn.classList.remove('btn-secondary');
    modalBookmarkText.textContent = 'Saved';
  } else {
    modalBookmarkBtn.classList.add('btn-secondary');
    modalBookmarkBtn.classList.remove('btn-primary');
    modalBookmarkText.textContent = 'Save Position';
  }
}

// Copy Share Link
function shareJob() {
  const applyUrl = modalApplyBtn.href;
  navigator.clipboard.writeText(applyUrl)
    .then(() => showToast('Application link copied to clipboard!'))
    .catch(() => showToast('Failed to copy link.'));
}

// Toast Messages
let toastTimer;
function showToast(message) {
  toastNotification.textContent = message;
  toastNotification.classList.remove('hidden');
  toastNotification.classList.add('show');

  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastNotification.classList.remove('show');
    setTimeout(() => {
      toastNotification.classList.add('hidden');
    }, 300);
  }, 2200);
}

// Loading Skeletons
function showSkeletons() {
  let skeletonsHtml = '';
  for (let i = 0; i < 6; i++) {
    skeletonsHtml += `
      <div class="job-card glass" style="opacity: 0.6;">
        <div class="job-card-header">
          <div class="company-logo-fallback" style="background: rgba(255,255,255,0.05)">...</div>
          <div class="job-card-title-group">
            <div style="height: 16px; width: 60%; background: rgba(255,255,255,0.08); border-radius: 4px;"></div>
            <div style="height: 12px; width: 35%; background: rgba(255,255,255,0.05); border-radius: 4px; margin-top: 6px;"></div>
          </div>
        </div>
      </div>
    `;
  }
  jobsContainer.innerHTML = skeletonsHtml;
  paginationContainer.classList.add('hidden');
}

// Date Formatters
function formatFullDate(dateString) {
  const date = new Date(dateString);
  return date.toLocaleDateString([], { year: 'numeric', month: 'short', day: 'numeric' });
}
