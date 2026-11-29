/**
 * EventCal — Duty-Roster Calendar Extractor
 * Direction: printed, exact, quiet. A duty-roster sheet, not a dashboard.
 * Adheres strictly to the 6 system rules and copy guidelines.
 */

// Application State
const state = {
  currentImageBase64: null,
  currentMimeType: 'image/jpeg',
  currentImageSrc: 'samples/brandt-roster.svg',
  imageWidth: 900,
  imageHeight: 1200,
  events: [],
  targetName: '',
  openEntryId: null,
  onlyCheckFilter: false,
  postFilterQuery: '',
  postFilterType: 'all',
  multiEditOpen: false,
  multiEditHistory: [],
  hasServerKey: false,
  userTimezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
};

// Brandt Sample Dataset (Exact match to Image 0 & Image 1)
const BRANDT_SAMPLE_EVENTS = [
  {
    id: 'evt-1',
    title: 'Brandt · ND',
    location: 'Station 4B · Roster Oct 2026',
    description: 'Night duty shift (20:30–09:00). Handover with Station 4A at 20:30.',
    date: '2026-10-01',
    dateInput: '01/10/2026',
    formattedDate: 'Thu 1 Oct',
    startTime: '20:30',
    endTime: '09:00',
    formattedTime: '20:30–09:00',
    isAllDay: false,
    selected: true,
    accuracyFlag: 'HIGH',
    checkNote: '',
    flagText: ''
  },
  {
    id: 'evt-2',
    title: 'Brandt · SD01',
    location: 'Station 4B · Roster Oct 2026',
    description: 'Late shift SD01 (15:30–00:00). Ward cover and patient admission triage.',
    date: '2026-10-04',
    dateInput: '04/10/2026',
    formattedDate: 'Sun 4 Oct',
    startTime: '15:30',
    endTime: '00:00',
    formattedTime: '15:30–00:00',
    isAllDay: false,
    selected: true,
    accuracyFlag: 'HIGH',
    checkNote: '',
    flagText: ''
  },
  {
    id: 'evt-3',
    title: 'Brandt · Airbag',
    location: 'Station 4B · Roster Oct 2026',
    description: 'Airbag on-call reserve. Ready for emergency ward rotation.',
    date: '2026-10-09',
    dateInput: '09/10/2026',
    formattedDate: 'Fri 9 Oct',
    startTime: '',
    endTime: '',
    formattedTime: 'All day',
    isAllDay: true,
    selected: true,
    accuracyFlag: 'HIGH',
    checkNote: '',
    flagText: ''
  },
  {
    id: 'evt-4',
    title: 'Brandt · ND',
    location: 'Station 4B · Roster Oct 2026',
    description: 'Night duty shift (20:30–09:00). Emergency triage coverage.',
    date: '2026-10-13',
    dateInput: '13/10/2026',
    formattedDate: 'Tue 13 Oct',
    startTime: '20:30',
    endTime: '09:00',
    formattedTime: '20:30–09:00',
    isAllDay: false,
    selected: true,
    accuracyFlag: 'MEDIUM',
    checkNote: 'The date is smudged in the photo. Check it against the sheet.',
    flagText: 'Check date'
  },
  {
    id: 'evt-5',
    title: 'Brandt · SD02',
    location: 'Station 4B · Roster Oct 2026',
    description: 'Weekend late shift SD02 (15:30–01:00). ICU backup support.',
    date: '2026-10-17',
    dateInput: '17/10/2026',
    formattedDate: 'Sat 17 Oct',
    startTime: '15:30',
    endTime: '01:00',
    formattedTime: '15:30–01:00',
    isAllDay: false,
    selected: true,
    accuracyFlag: 'HIGH',
    checkNote: '',
    flagText: ''
  },
  {
    id: 'evt-6',
    title: 'Brandt · SD01',
    location: 'Station 4B · Roster Oct 2026',
    description: 'Late shift SD01 (15:30–00:00). Ward cover and admissions.',
    date: '2026-10-19',
    dateInput: '19/10/2026',
    formattedDate: 'Mon 19 Oct',
    startTime: '15:30',
    endTime: '00:00',
    formattedTime: '15:30–00:00',
    isAllDay: false,
    selected: true,
    accuracyFlag: 'HIGH',
    checkNote: '',
    flagText: ''
  },
  {
    id: 'evt-7',
    title: 'Brandt · ND',
    location: 'Station 4B · Roster Oct 2026',
    description: 'Night duty shift (20:30–09:00). Overnight monitoring.',
    date: '2026-10-22',
    dateInput: '22/10/2026',
    formattedDate: 'Thu 22 Oct',
    startTime: '20:30',
    endTime: '09:00',
    formattedTime: '20:30–09:00',
    isAllDay: false,
    selected: true,
    accuracyFlag: 'HIGH',
    checkNote: '',
    flagText: ''
  },
  {
    id: 'evt-8',
    title: 'Brandt · Airbag',
    location: 'Station 4B · Roster Oct 2026',
    description: 'Airbag on-call duty. Standby availability on call.',
    date: '2026-10-30',
    dateInput: '30/10/2026',
    formattedDate: 'Fri 30 Oct',
    startTime: '',
    endTime: '',
    formattedTime: 'All day',
    isAllDay: true,
    selected: true,
    accuracyFlag: 'MEDIUM',
    checkNote: 'The handwriting is indistinct. Check it against the sheet.',
    flagText: 'Check handwriting'
  }
];

// DOM Elements
const dom = {
  // App views
  emptyState: document.getElementById('emptyState'),
  loadingState: document.getElementById('loadingState'),
  errorState: document.getElementById('errorState'),
  errorTitle: document.getElementById('errorTitle'),
  errorDesc: document.getElementById('errorDesc'),
  btnErrorAction: document.getElementById('btnErrorAction'),
  btnDismissError: document.getElementById('btnDismissError'),
  photoTooSmallState: document.getElementById('photoTooSmallState'),
  workspaceSplit: document.getElementById('workspaceSplit'),

  // Header actions
  btnSettings: document.getElementById('btnSettings'),
  btnStartOver: document.getElementById('btnStartOver'),

  // Inputs
  fileInput: document.getElementById('fileInput'),
  cameraInput: document.getElementById('cameraInput'),
  cameraInputRetake: document.getElementById('cameraInputRetake'),
  sampleLinks: document.querySelectorAll('.sample-link'),

  // Photo column
  previewImg: document.getElementById('previewImg'),
  photoThumbImg: document.getElementById('photoThumbImg'),
  photoMetaTitle: document.getElementById('photoMetaTitle'),
  btnOpenPhotoModal: document.getElementById('btnOpenPhotoModal'),
  filterInput: document.getElementById('filterInput'),
  btnReadAgain: document.getElementById('btnReadAgain'),

  // Review column
  entriesHeading: document.getElementById('entriesHeading'),
  entriesCheckSub: document.getElementById('entriesCheckSub'),
  checkSelectAll: document.getElementById('checkSelectAll'),
  selectAllLabelText: document.getElementById('selectAllLabelText'),
  checkOnlyNeedLook: document.getElementById('checkOnlyNeedLook'),
  btnUndoMultiEditQuick: document.getElementById('btnUndoMultiEditQuick'),
  btnToggleMultiEdit: document.getElementById('btnToggleMultiEdit'),
  postFilterInput: document.getElementById('postFilterInput'),
  postFilterType: document.getElementById('postFilterType'),
  postFilterStatus: document.getElementById('postFilterStatus'),
  postFilterSummary: document.getElementById('postFilterSummary'),
  btnSelectOnlyMatches: document.getElementById('btnSelectOnlyMatches'),
  btnClearPostFilter: document.getElementById('btnClearPostFilter'),
  entryList: document.getElementById('entryList'),

  // Multi-edit panel
  multiEditPanel: document.getElementById('multiEditPanel'),
  multiEditHeading: document.getElementById('multiEditHeading'),
  multiEditSelectedCount: document.getElementById('multiEditSelectedCount'),
  btnUndoMultiEdit: document.getElementById('btnUndoMultiEdit'),
  btnCloseMultiEdit: document.getElementById('btnCloseMultiEdit'),
  batchPrefixInput: document.getElementById('batchPrefixInput'),
  btnApplyPrefix: document.getElementById('btnApplyPrefix'),
  batchSuffixInput: document.getElementById('batchSuffixInput'),
  btnApplySuffix: document.getElementById('btnApplySuffix'),
  batchFindInput: document.getElementById('batchFindInput'),
  batchReplaceInput: document.getElementById('batchReplaceInput'),
  btnApplyReplace: document.getElementById('btnApplyReplace'),
  btnBatchAllDay: document.getElementById('btnBatchAllDay'),
  btnBatchTimed: document.getElementById('btnBatchTimed'),
  batchLocationInput: document.getElementById('batchLocationInput'),
  btnApplyLocation: document.getElementById('btnApplyLocation'),
  btnClearLocation: document.getElementById('btnClearLocation'),
  batchDescriptionInput: document.getElementById('batchDescriptionInput'),
  btnAppendDescription: document.getElementById('btnAppendDescription'),
  btnApplyDescription: document.getElementById('btnApplyDescription'),
  btnClearDescription: document.getElementById('btnClearDescription'),
  btnShiftMinus1: document.getElementById('btnShiftMinus1'),
  btnShiftPlus1: document.getElementById('btnShiftPlus1'),
  btnShiftPlus7: document.getElementById('btnShiftPlus7'),

  // Export bar
  selectionCountText: document.getElementById('selectionCountText'),
  btnAddToGoogleCalendar: document.getElementById('btnAddToGoogleCalendar'),
  btnDownloadIcs: document.getElementById('btnDownloadIcs'),

  // Floating layers
  toast: document.getElementById('toast'),
  settingsModal: document.getElementById('settingsModal'),
  geminiApiKeyInput: document.getElementById('geminiApiKeyInput'),
  btnCancelSettings: document.getElementById('btnCancelSettings'),
  btnSaveSettings: document.getElementById('btnSaveSettings'),
  photoModal: document.getElementById('photoModal'),
  photoModalImg: document.getElementById('photoModalImg'),
  btnClosePhotoModal: document.getElementById('btnClosePhotoModal')
};

// Initialize App
function initApp() {
  bindEvents();
  syncStickyHeaderHeight();
  checkServerStatus();

  // Load saved API key from localStorage into settings input
  const savedKey = localStorage.getItem('eventcal_gemini_api_key');
  if (savedKey && dom.geminiApiKeyInput) {
    dom.geminiApiKeyInput.value = savedKey;
  }

  // Do not launch with a sample entry; start clean on empty state
  hideAllStates();
  dom.emptyState.style.display = 'grid';
}

// Keep CSS --head-height and --sticky-controls-height synced to actual rendered heights
function syncStickyHeaderHeight() {
  const headBand = document.querySelector('.page-head-band');
  const stickyHead = document.getElementById('entriesStickyHead');
  const update = () => {
    if (headBand) {
      const h = Math.floor(headBand.getBoundingClientRect().height);
      if (h > 0) {
        document.documentElement.style.setProperty('--head-height', `${h}px`);
      }
    }
    if (stickyHead) {
      const sh = Math.floor(stickyHead.getBoundingClientRect().height);
      if (sh > 0) {
        document.documentElement.style.setProperty('--sticky-controls-height', `${sh}px`);
      }
    }
  };
  update();
  window.addEventListener('resize', update);
  if (typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(update);
    if (headBand) ro.observe(headBand);
    if (stickyHead) ro.observe(stickyHead);
  }
}

// Check Server Status
async function checkServerStatus() {
  try {
    const res = await fetch('/api/status');
    if (res.ok) {
      const data = await res.json();
      state.hasServerKey = !!(data.hasServerKey || data.hasServerApiKey);
    }
  } catch (err) {
    console.warn('Server status check note:', err.message);
  }
}

// Bind UI Events
function bindEvents() {
  // File inputs
  if (dom.fileInput) dom.fileInput.addEventListener('change', handleFileSelected);
  if (dom.cameraInput) dom.cameraInput.addEventListener('change', handleFileSelected);
  if (dom.cameraInputRetake) dom.cameraInputRetake.addEventListener('change', handleFileSelected);

  // Sample links
  dom.sampleLinks.forEach(link => {
    link.addEventListener('click', () => {
      const sample = link.getAttribute('data-sample');
      loadSample(sample);
    });
  });

  // Top buttons
  if (dom.btnStartOver) dom.btnStartOver.addEventListener('click', handleStartOver);
  if (dom.btnSettings) dom.btnSettings.addEventListener('click', openSettingsModal);

  // Filter actions
  if (dom.btnReadAgain) dom.btnReadAgain.addEventListener('click', handleReadAgain);
  if (dom.checkOnlyNeedLook) dom.checkOnlyNeedLook.addEventListener('change', handleToggleCheckFilter);
  if (dom.checkSelectAll) dom.checkSelectAll.addEventListener('change', handleToggleSelectAll);
  if (dom.postFilterInput) {
    dom.postFilterInput.addEventListener('input', handlePostFilterInput);
    dom.postFilterInput.addEventListener('keydown', e => {
      if (e.key === 'Escape' && dom.postFilterInput.value) {
        dom.postFilterInput.value = '';
        state.postFilterQuery = '';
        renderEntries();
      }
    });
  }
  if (dom.postFilterType) dom.postFilterType.addEventListener('change', handlePostFilterTypeChange);
  if (dom.btnSelectOnlyMatches) dom.btnSelectOnlyMatches.addEventListener('click', handleSelectOnlyMatches);
  if (dom.btnClearPostFilter) dom.btnClearPostFilter.addEventListener('click', handleClearPostFilter);

  // Multi-edit actions
  if (dom.btnToggleMultiEdit) dom.btnToggleMultiEdit.addEventListener('click', toggleMultiEdit);
  if (dom.btnCloseMultiEdit) dom.btnCloseMultiEdit.addEventListener('click', toggleMultiEdit);
  if (dom.btnUndoMultiEdit) dom.btnUndoMultiEdit.addEventListener('click', undoMultiEdit);
  if (dom.btnUndoMultiEditQuick) dom.btnUndoMultiEditQuick.addEventListener('click', undoMultiEdit);
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'z') {
      const tag = (e.target && e.target.tagName) ? e.target.tagName.toUpperCase() : '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (e.target && e.target.isContentEditable)) {
        return;
      }
      if (state.multiEditHistory.length > 0 && dom.workspaceSplit && dom.workspaceSplit.style.display !== 'none') {
        e.preventDefault();
        undoMultiEdit();
      }
    }
  });
  if (dom.btnApplyPrefix) dom.btnApplyPrefix.addEventListener('click', applyBatchPrefix);
  if (dom.btnApplySuffix) dom.btnApplySuffix.addEventListener('click', applyBatchSuffix);
  if (dom.btnApplyReplace) dom.btnApplyReplace.addEventListener('click', applyBatchReplace);
  if (dom.btnBatchAllDay) dom.btnBatchAllDay.addEventListener('click', applyBatchAllDay);
  if (dom.btnBatchTimed) dom.btnBatchTimed.addEventListener('click', applyBatchTimed);
  if (dom.btnApplyLocation) dom.btnApplyLocation.addEventListener('click', applyBatchLocation);
  if (dom.btnClearLocation) dom.btnClearLocation.addEventListener('click', applyBatchClearLocation);
  if (dom.btnAppendDescription) dom.btnAppendDescription.addEventListener('click', applyBatchAppendDescription);
  if (dom.btnApplyDescription) dom.btnApplyDescription.addEventListener('click', applyBatchDescription);
  if (dom.btnClearDescription) dom.btnClearDescription.addEventListener('click', applyBatchClearDescription);
  if (dom.btnShiftMinus1) dom.btnShiftMinus1.addEventListener('click', () => applyBatchShiftDays(-1));
  if (dom.btnShiftPlus1) dom.btnShiftPlus1.addEventListener('click', () => applyBatchShiftDays(1));
  if (dom.btnShiftPlus7) dom.btnShiftPlus7.addEventListener('click', () => applyBatchShiftDays(7));

  // Error actions
  if (dom.btnErrorAction) dom.btnErrorAction.addEventListener('click', openSettingsModal);
  if (dom.btnDismissError) dom.btnDismissError.addEventListener('click', () => {
    hideAllStates();
    if (state.events.length > 0) {
      dom.workspaceSplit.style.display = 'grid';
    } else {
      dom.emptyState.style.display = 'grid';
    }
  });

  // Export buttons
  if (dom.btnDownloadIcs) dom.btnDownloadIcs.addEventListener('click', handleDownloadIcs);
  if (dom.btnAddToGoogleCalendar) dom.btnAddToGoogleCalendar.addEventListener('click', handleAddToGoogleCalendar);

  // Modal actions
  if (dom.btnCancelSettings) dom.btnCancelSettings.addEventListener('click', closeSettingsModal);
  if (dom.btnSaveSettings) dom.btnSaveSettings.addEventListener('click', saveSettingsModal);
  if (dom.btnOpenPhotoModal) dom.btnOpenPhotoModal.addEventListener('click', openPhotoModal);
  if (dom.btnClosePhotoModal) dom.btnClosePhotoModal.addEventListener('click', closePhotoModal);

  // Close modals on clicking backdrop
  [dom.settingsModal, dom.photoModal].forEach(modal => {
    if (!modal) return;
    modal.addEventListener('click', e => {
      if (e.target === modal) {
        modal.style.display = 'none';
      }
    });
  });
}

// Show Toast
let toastTimer = null;
function showToast(message, isError = false) {
  if (!dom.toast) return;
  clearTimeout(toastTimer);
  dom.toast.textContent = message;
  dom.toast.className = isError ? 'toast toast--error' : 'toast';
  dom.toast.style.display = 'block';

  toastTimer = setTimeout(() => {
    dom.toast.style.display = 'none';
  }, 3500);
}

// State Management: Hide all state boxes
function hideAllStates() {
  dom.emptyState.style.display = 'none';
  dom.loadingState.style.display = 'none';
  dom.errorState.style.display = 'none';
  dom.photoTooSmallState.style.display = 'none';
  dom.workspaceSplit.style.display = 'none';
}

// Start Over action
function handleStartOver() {
  state.events = [];
  state.targetName = '';
  state.openEntryId = null;
  state.currentImageBase64 = null;
  state.multiEditOpen = false;
  if (dom.multiEditPanel) dom.multiEditPanel.style.display = 'none';
  clearMultiEditHistory();
  if (dom.filterInput) {
    dom.filterInput.value = '';
    dom.filterInput.placeholder = 'e.g. Shift';
  }
  resetPostFilter();

  hideAllStates();
  dom.emptyState.style.display = 'grid';
  showToast('Reset sheet.');
}

// Settings Modal
function openSettingsModal() {
  dom.settingsModal.style.display = 'grid';
  if (dom.geminiApiKeyInput) dom.geminiApiKeyInput.focus();
}
function closeSettingsModal() {
  dom.settingsModal.style.display = 'none';
}
function saveSettingsModal() {
  const key = dom.geminiApiKeyInput ? dom.geminiApiKeyInput.value.trim() : '';
  if (key) {
    localStorage.setItem('eventcal_gemini_api_key', key);
    showToast('Saved key.');
  } else {
    localStorage.removeItem('eventcal_gemini_api_key');
    showToast('Cleared custom key. Using server key.');
  }
  closeSettingsModal();

  // If error was open due to missing key, retry
  if (dom.errorState.style.display !== 'none' && state.currentImageBase64) {
    extractFromImage();
  }
}

// Photo Modal
function openPhotoModal() {
  if (dom.photoModalImg) dom.photoModalImg.src = state.currentImageSrc;
  dom.photoModal.style.display = 'grid';
}
function closePhotoModal() {
  dom.photoModal.style.display = 'none';
}

// Handle File Selection
function handleFileSelected(e) {
  const file = e.target.files && e.target.files[0];
  if (!file) return;

  // Read the full image without carrying over any previous pre-load filter
  state.targetName = '';
  if (dom.filterInput) dom.filterInput.value = '';
  resetPostFilter();
  clearMultiEditHistory();

  const reader = new FileReader();
  reader.onload = function (event) {
    const dataUrl = event.target.result;
    state.currentImageSrc = dataUrl;
    state.currentMimeType = file.type || 'image/jpeg';
    state.currentImageBase64 = dataUrl.split(',')[1];

    // Measure dimensions
    const img = new Image();
    img.onload = function () {
      state.imageWidth = img.naturalWidth || 900;
      state.imageHeight = img.naturalHeight || 1200;
      updatePhotoPreviews();

      // Check if image is too small (e.g. < 200px)
      if (state.imageWidth < 200 || state.imageHeight < 200) {
        hideAllStates();
        dom.photoTooSmallState.style.display = 'grid';
        return;
      }

      extractFromImage();
    };
    img.src = dataUrl;
  };
  reader.readAsDataURL(file);
}

// Update photo element previews
function updatePhotoPreviews() {
  if (dom.previewImg) dom.previewImg.src = state.currentImageSrc;
  if (dom.photoThumbImg) dom.photoThumbImg.src = state.currentImageSrc;
  if (dom.photoModalImg) dom.photoModalImg.src = state.currentImageSrc;
  if (dom.photoMetaTitle) {
    dom.photoMetaTitle.textContent = `Photo · ${state.imageWidth}×${state.imageHeight}`;
  }
}

// Load pre-configured sample
function loadSample(sampleName) {
  resetPostFilter();
  clearMultiEditHistory();
  if (sampleName === 'brandt') {
    state.targetName = 'Brandt';
    state.currentImageSrc = 'samples/brandt-roster.svg';
    state.imageWidth = 540;
    state.imageHeight = 400;
    if (dom.filterInput) {
      dom.filterInput.value = '';
      dom.filterInput.placeholder = 'e.g. Shift';
    }

    // Deep clone sample events
    state.events = JSON.parse(JSON.stringify(BRANDT_SAMPLE_EVENTS));
    state.openEntryId = 'evt-4'; // Entry 4 (Tue 13 Oct) open as in Image 0

    updatePhotoPreviews();
    hideAllStates();
    dom.workspaceSplit.style.display = 'grid';
    renderEntries();
    return;
  }

  if (sampleName === 'tech-summit') {
    state.targetName = '';
    state.currentImageSrc = 'samples/sample-tech-summit.svg';
    state.imageWidth = 800;
    state.imageHeight = 1000;
    if (dom.filterInput) {
      dom.filterInput.value = '';
      dom.filterInput.placeholder = 'e.g. Keynote';
    }

    state.events = [
      {
        id: 'evt-ts-1',
        title: 'Keynote · Autonomous AI Systems Architecture',
        location: 'Metropolitan Innovation Campus, Auditorium 4',
        description: 'Opening keynote on autonomous AI systems architecture, safety boundaries, and agentic workflows.',
        date: '2026-10-24',
        dateInput: '24/10/2026',
        formattedDate: 'Sat 24 Oct',
        startTime: '18:15',
        endTime: '19:30',
        formattedTime: '18:15–19:30',
        isAllDay: false,
        selected: true,
        accuracyFlag: 'HIGH',
        checkNote: '',
        flagText: ''
      },
      {
        id: 'evt-ts-2',
        title: 'Panel · Future of Enterprise Cloud Agents',
        location: 'Metropolitan Innovation Campus, Auditorium 4',
        description: 'Executive industry panel discussing enterprise AI orchestration, model routing, and production latency.',
        date: '2026-10-24',
        dateInput: '24/10/2026',
        formattedDate: 'Sat 24 Oct',
        startTime: '19:30',
        endTime: '20:30',
        formattedTime: '19:30–20:30',
        isAllDay: false,
        selected: true,
        accuracyFlag: 'HIGH',
        checkNote: '',
        flagText: ''
      },
      {
        id: 'evt-ts-3',
        title: 'Networking Reception & Tech Showcase Drinks',
        location: 'Metropolitan Innovation Campus',
        description: 'Tech showcase, demo lounge, and community networking drinks.',
        date: '2026-10-24',
        dateInput: '24/10/2026',
        formattedDate: 'Sat 24 Oct',
        startTime: '20:30',
        endTime: '21:30',
        formattedTime: '20:30–21:30',
        isAllDay: false,
        selected: true,
        accuracyFlag: 'HIGH',
        checkNote: '',
        flagText: ''
      }
    ];
    state.openEntryId = null;

    updatePhotoPreviews();
    hideAllStates();
    dom.workspaceSplit.style.display = 'grid';
    renderEntries();
    return;
  }

  if (sampleName === 'concert') {
    state.targetName = '';
    state.currentImageSrc = 'samples/sample-concert-poster.svg';
    state.imageWidth = 800;
    state.imageHeight = 1000;
    if (dom.filterInput) {
      dom.filterInput.value = '';
      dom.filterInput.placeholder = 'e.g. Neon Horizon';
    }

    state.events = [
      {
        id: 'evt-c-1',
        title: 'Neon Horizon · European Retro Tour 2026',
        location: 'Astra Kulturhaus, Revaler Str. 99, 10245 Berlin',
        description: 'Neon Horizon European Retro Tour 2026 with special guest Starlight Echoes. Doors open at 19:30, show begins at 20:30. Ages 18+ only.',
        date: '2026-11-14',
        dateInput: '14/11/2026',
        formattedDate: 'Sat 14 Nov',
        startTime: '20:30',
        endTime: '23:30',
        formattedTime: '20:30–23:30',
        isAllDay: false,
        selected: true,
        accuracyFlag: 'HIGH',
        checkNote: 'Doors open at 19:30. Special Guest: Starlight Echoes. Ages 18+ only.',
        flagText: ''
      }
    ];
    state.openEntryId = null;

    updatePhotoPreviews();
    hideAllStates();
    dom.workspaceSplit.style.display = 'grid';
    renderEntries();
    return;
  }
}

// "Read again" action — automatically reads all entries without dead-end blocking
function handleReadAgain() {
  const filterVal = dom.filterInput ? dom.filterInput.value.trim() : '';

  if (state.currentImageBase64) {
    state.targetName = filterVal;
    extractFromImage();
  } else {
    // If testing sample rosters, automatically read and display all entries
    state.targetName = filterVal;
    if (filterVal) {
      const lower = filterVal.toLowerCase();
      const matching = BRANDT_SAMPLE_EVENTS.filter(e =>
        e.title.toLowerCase().includes(lower) ||
        (e.location && e.location.toLowerCase().includes(lower)) ||
        (e.description && e.description.toLowerCase().includes(lower))
      );
      if (matching.length > 0) {
        state.events = JSON.parse(JSON.stringify(matching));
        showToast(`Filtered ${matching.length} entries for "${filterVal}".`);
      } else {
        state.events = JSON.parse(JSON.stringify(BRANDT_SAMPLE_EVENTS));
        showToast('Showing all entries from schedule.');
      }
    } else {
      state.events = JSON.parse(JSON.stringify(BRANDT_SAMPLE_EVENTS));
    }
    clearMultiEditHistory();
    renderEntries();
  }
}

// Extract event data from server
async function extractFromImage() {
  hideAllStates();
  dom.loadingState.style.display = 'grid';

  const userKey = localStorage.getItem('eventcal_gemini_api_key') || '';
  const filterVal = dom.filterInput ? dom.filterInput.value.trim() : '';
  state.targetName = filterVal;

  try {
    const res = await fetch('/api/extract-event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        imageBase64: state.currentImageBase64,
        mimeType: state.currentMimeType,
        preFilterPrompt: filterVal,
        apiKey: userKey,
        userTimezone: state.userTimezone
      })
    });

    const data = await res.json();

    if (!res.ok) {
      handleExtractionError(data.error || 'Extraction failed');
      return;
    }

    // Process extracted events
    let rawEvents = Array.isArray(data.events) ? data.events : (data.title ? [data] : []);

    // If 0 events matched the specific name filter, automatically extract and read all entries
    if (rawEvents.length === 0 && filterVal) {
      console.log('No specific match for filter. Automatically reading all entries...');
      const fallbackRes = await fetch('/api/extract-event', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: state.currentImageBase64,
          mimeType: state.currentMimeType,
          preFilterPrompt: '',
          apiKey: userKey,
          userTimezone: state.userTimezone
        })
      });
      if (fallbackRes.ok) {
        const fallbackData = await fallbackRes.json();
        rawEvents = Array.isArray(fallbackData.events) ? fallbackData.events : (fallbackData.title ? [fallbackData] : []);
        showToast('Showing all entries from schedule.');
      }
    }

    if (rawEvents.length === 0) {
      hideAllStates();
      dom.emptyState.style.display = 'grid';
      showToast('No entries found in photo.');
      return;
    }

    // Normalize events
    state.events = rawEvents.map((ev, idx) => {
      const parsed = normalizeEventData(ev, idx);
      return parsed;
    });

    resetPostFilter();
    clearMultiEditHistory();
    state.openEntryId = null;
    hideAllStates();
    dom.workspaceSplit.style.display = 'grid';
    renderEntries();

  } catch (err) {
    handleExtractionError(err.message);
  }
}

// Handle extraction errors with exact copy rules
function handleExtractionError(errorMsg) {
  hideAllStates();

  const isKeyError = /key|api_key|credential|unauthorized|401|403/i.test(errorMsg);
  const isImageSizeError = /resolution|size|small|blurry/i.test(errorMsg);

  if (isImageSizeError) {
    dom.photoTooSmallState.style.display = 'grid';
    return;
  }

  if (isKeyError) {
    if (dom.errorTitle) dom.errorTitle.textContent = "Couldn't read the photo";
    if (dom.errorDesc) dom.errorDesc.textContent = "The Gemini key is missing. Add it in Settings, then try again.";
    if (dom.btnErrorAction) {
      dom.btnErrorAction.textContent = "Open Settings";
      dom.btnErrorAction.onclick = openSettingsModal;
    }
  } else {
    if (dom.errorTitle) dom.errorTitle.textContent = "Couldn't read the photo";
    if (dom.errorDesc) dom.errorDesc.textContent = errorMsg || "Check the photo or try again.";
    if (dom.btnErrorAction) {
      dom.btnErrorAction.textContent = "Try again";
      dom.btnErrorAction.onclick = extractFromImage;
    }
  }

  dom.errorState.style.display = 'grid';
}

// Normalize Event Data
function normalizeEventData(raw, idx) {
  const id = `evt-${Date.now()}-${idx}`;
  const title = (raw.title || 'Duty shift').trim();
  const location = (raw.location || '').trim();
  const description = (raw.description || '').trim();

  let isoDate = raw.startDate || raw.date || '';
  if (/^\d{4}-\d{2}-\d{2}/.test(isoDate)) {
    isoDate = isoDate.slice(0, 10);
  } else {
    isoDate = new Date().toISOString().slice(0, 10);
  }

  const dateInput = formatDateToInput(isoDate);
  const formattedDate = formatDateToDisplay(isoDate);

  // Time identification rule:
  // When an entry of time cannot be clearly identified, first make it an all day event and let the user add time manually.
  // Add time only if it is clearly identifiable ("HH:MM", normalizing single-digit hours and "24:00" -> "00:00").
  const normalizeClock = (val) => {
    const t = (val || '').trim();
    if (/^24:00$/.test(t)) return '00:00';
    const m = t.match(/^(0?[0-9]|1[0-9]|2[0-3]):([0-5][0-9])$/);
    if (!m) return '';
    return `${String(parseInt(m[1], 10)).padStart(2, '0')}:${m[2]}`;
  };

  const normStart = normalizeClock(raw.startTime);
  const normEnd = normalizeClock(raw.endTime);

  // Check if time reasoning indicates smudge, uncertainty, or field confidence is not HIGH
  const timeNote = raw.checkNote || raw.accuracyReasoning || '';
  const isTimeUncertain = /time.*(smudge|unclear|uncertain|illegible)|smudged time/i.test(timeNote) ||
    (raw.fieldFlags && raw.fieldFlags.time && raw.fieldFlags.time.confidence !== 'HIGH');

  let isAllDay = !!raw.isAllDay;
  let startTime = '';
  let endTime = '';

  if (isAllDay || !normStart || isTimeUncertain) {
    isAllDay = true;
    startTime = '';
    endTime = '';
  } else {
    startTime = normStart;
    endTime = normEnd;
  }

  const formattedTime = isAllDay ? 'All day' : (startTime && endTime ? `${startTime}–${endTime}` : (startTime || 'All day'));

  const accuracyFlag = raw.accuracyFlag || (typeof raw.confidenceScore === 'number' && raw.confidenceScore < 0.75 ? 'MEDIUM' : 'HIGH');
  let checkNote = accuracyFlag === 'HIGH' ? '' : (raw.checkNote || raw.accuracyReasoning || '');
  let flagText = '';

  if (accuracyFlag === 'LOW' || accuracyFlag === 'MEDIUM') {
    if (/date/i.test(checkNote)) {
      flagText = 'Check date';
    } else if (/time|hour/i.test(checkNote)) {
      flagText = 'Check time';
    } else if (/handwriting|script|smudge|illegible/i.test(checkNote)) {
      flagText = 'Check handwriting';
    } else {
      flagText = 'Check entry';
    }
    if (!checkNote) {
      checkNote = 'Check this entry against the sheet.';
    }
  }

  return {
    id,
    title,
    location,
    description,
    date: isoDate,
    dateInput,
    formattedDate,
    startTime,
    endTime,
    formattedTime,
    isAllDay,
    selected: true,
    accuracyFlag,
    checkNote,
    flagText
  };
}

// Format ISO YYYY-MM-DD -> DD/MM/YYYY for input
function formatDateToInput(isoStr) {
  if (!isoStr || !/^\d{4}-\d{2}-\d{2}/.test(isoStr)) {
    const d = new Date();
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const yyyy = d.getFullYear();
    return `${dd}/${mm}/${yyyy}`;
  }
  const parts = isoStr.split('-');
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

// Format ISO YYYY-MM-DD -> "Thu 1 Oct"
function formatDateToDisplay(isoStr) {
  try {
    const parts = isoStr.split('-');
    const year = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10) - 1;
    const day = parseInt(parts[2], 10);
    const date = new Date(year, month, day);

    const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    const dow = weekdays[date.getDay()];
    const m = months[date.getMonth()];
    return `${dow} ${day} ${m}`;
  } catch {
    return isoStr;
  }
}

// Parse DD/MM/YYYY input back to ISO YYYY-MM-DD
function parseInputToIso(inputStr) {
  if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(inputStr)) {
    const parts = inputStr.split('/');
    const d = parts[0].padStart(2, '0');
    const m = parts[1].padStart(2, '0');
    const y = parts[2];
    return `${y}-${m}-${d}`;
  }
  return inputStr;
}

// Shift Date String by N days (YYYY-MM-DD)
function shiftDateString(dateStr, days) {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}/.test(dateStr)) return dateStr;
  try {
    const parts = dateStr.split('-');
    const d = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
    d.setDate(d.getDate() + days);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  } catch {
    return dateStr;
  }
}

// Post-Read Filtering Helpers (Client-side filtering after image extraction)
function eventNeedsCheck(ev) {
  return Boolean(ev.flagText || ev.checkNote || ev.accuracyFlag !== 'HIGH');
}

function hasActivePostFilter() {
  return Boolean(
    (state.postFilterQuery && state.postFilterQuery.trim()) ||
    (state.postFilterType && state.postFilterType !== 'all') ||
    state.onlyCheckFilter
  );
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function matchesTerm(haystack, term) {
  // For short terms (1-3 chars like "ND", "SD", "TD", "Oct", "Bra"), require a word-start boundary
  // so shift codes like "ND" don't falsely match inside words like "and", "Weekend", or "Standby".
  if (term.length <= 3) {
    const wordStartRe = new RegExp(`(?:^|[^\\p{L}\\p{N}])${escapeRegExp(term)}`, 'u');
    return wordStartRe.test(haystack);
  }
  return haystack.includes(term);
}

function matchesPostFilterQuery(ev, rawQuery) {
  const query = (rawQuery || '').trim().toLowerCase();
  if (!query) return true;

  const haystack = [
    ev.title,
    ev.location,
    ev.description,
    ev.formattedDate,
    ev.date,
    ev.dateInput,
    ev.formattedTime,
    ev.startTime,
    ev.endTime,
    ev.checkNote,
    ev.flagText
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  // Comma-separated clauses act as OR (e.g. "ND, SD01")
  // Whitespace-separated words within a clause act as AND (e.g. "Brandt ND")
  const orClauses = query.split(',').map(s => s.trim()).filter(Boolean);
  if (orClauses.length === 0) return true;

  return orClauses.some(clause => {
    const andTerms = clause.split(/\s+/).filter(Boolean);
    return andTerms.every(term => matchesTerm(haystack, term));
  });
}

function getFilteredEvents() {
  return state.events.filter(ev => {
    if (state.onlyCheckFilter && !eventNeedsCheck(ev)) {
      return false;
    }
    if (state.postFilterType === 'timed' && ev.isAllDay) {
      return false;
    }
    if (state.postFilterType === 'allday' && !ev.isAllDay) {
      return false;
    }
    if (!matchesPostFilterQuery(ev, state.postFilterQuery)) {
      return false;
    }
    return true;
  });
}

function resetPostFilter() {
  state.postFilterQuery = '';
  state.postFilterType = 'all';
  state.onlyCheckFilter = false;
  if (dom.postFilterInput) dom.postFilterInput.value = '';
  if (dom.postFilterType) dom.postFilterType.value = 'all';
  if (dom.checkOnlyNeedLook) dom.checkOnlyNeedLook.checked = false;
}

function handlePostFilterInput() {
  state.postFilterQuery = dom.postFilterInput ? dom.postFilterInput.value : '';
  renderEntries();
}

function handlePostFilterTypeChange() {
  state.postFilterType = dom.postFilterType ? dom.postFilterType.value : 'all';
  renderEntries();
}

function handleClearPostFilter() {
  resetPostFilter();
  renderEntries();
  if (dom.postFilterInput) dom.postFilterInput.focus();
}

function handleSelectOnlyMatches() {
  const visibleEvents = getFilteredEvents();
  const visibleIds = new Set(visibleEvents.map(ev => ev.id));

  state.events.forEach(ev => {
    ev.selected = visibleIds.has(ev.id);
  });

  renderEntries();
  const count = visibleEvents.length;
  showToast(`Selected only the ${count} matching ${count === 1 ? 'entry' : 'entries'}.`);
}

// Toggle "Show only entries to check"
function handleToggleCheckFilter() {
  state.onlyCheckFilter = dom.checkOnlyNeedLook ? dom.checkOnlyNeedLook.checked : false;
  renderEntries();
}

// Toggle Select All (applies to currently visible entries)
function handleToggleSelectAll() {
  const isChecked = dom.checkSelectAll ? dom.checkSelectAll.checked : false;
  const visibleEvents = getFilteredEvents();

  visibleEvents.forEach(ev => {
    ev.selected = isChecked;
  });
  renderEntries();
}

// Multi-Edit Undo History
const MAX_MULTI_EDIT_HISTORY = 25;

function cloneEventsSnapshot() {
  return JSON.parse(JSON.stringify(state.events));
}

function pushMultiEditHistory(label, beforeSnapshot) {
  state.multiEditHistory.push({ label, events: beforeSnapshot });
  if (state.multiEditHistory.length > MAX_MULTI_EDIT_HISTORY) {
    state.multiEditHistory.shift();
  }
  updateMultiEditUndoUi();
}

function clearMultiEditHistory() {
  state.multiEditHistory = [];
  updateMultiEditUndoUi();
}

function updateMultiEditUndoUi() {
  const count = state.multiEditHistory.length;
  const lastAction = count > 0 ? state.multiEditHistory[count - 1].label : '';
  const buttonLabel = count > 1 ? `Undo (${count})` : 'Undo';
  const titleText = count > 0 ? `Undo: ${lastAction}` : 'No multi-edit changes to undo';

  if (dom.btnUndoMultiEdit) {
    dom.btnUndoMultiEdit.disabled = count === 0;
    dom.btnUndoMultiEdit.textContent = buttonLabel;
    dom.btnUndoMultiEdit.title = titleText;
  }
  if (dom.btnUndoMultiEditQuick) {
    dom.btnUndoMultiEditQuick.style.display = (count > 0 && !state.multiEditOpen) ? 'inline-flex' : 'none';
    dom.btnUndoMultiEditQuick.textContent = count > 1 ? `Undo multi-edit (${count})` : 'Undo multi-edit';
    dom.btnUndoMultiEditQuick.title = titleText;
  }
}

function undoMultiEdit() {
  if (state.multiEditHistory.length === 0) {
    showToast('Nothing to undo.', true);
    return;
  }
  const last = state.multiEditHistory.pop();
  state.events = last.events;
  if (state.openEntryId && !state.events.some(e => e.id === state.openEntryId)) {
    state.openEntryId = null;
  }
  renderEntries();
  updateMultiEditUndoUi();
  showToast(`Undid: ${last.label}.`);
}

// Toggle Multi-Edit Panel
function toggleMultiEdit() {
  state.multiEditOpen = !state.multiEditOpen;
  if (dom.multiEditPanel) {
    dom.multiEditPanel.style.display = state.multiEditOpen ? 'grid' : 'none';
  }
  if (state.multiEditOpen) {
    if (window.scrollY > 0) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    if (dom.batchPrefixInput) {
      dom.batchPrefixInput.focus({ preventScroll: true });
    }
  }
  updateMultiEditUndoUi();
  updateSelectionBar();
}

// Multi-Edit targets ONLY the currently visible (filtered) entries that are selected
function getMultiEditTargetEvents() {
  return getFilteredEvents().filter(e => e.selected);
}

function getEmptyMultiEditMessage() {
  return hasActivePostFilter()
    ? 'No filtered selected entries to edit.'
    : 'Select at least one entry.';
}

// Multi-Edit: Add Prefix to Titles
function applyBatchPrefix() {
  const prefix = (dom.batchPrefixInput?.value || '').trim();
  if (!prefix) {
    showToast('Enter a prefix to add.', true);
    return;
  }
  const selectedEvents = getMultiEditTargetEvents();
  if (selectedEvents.length === 0) {
    showToast(getEmptyMultiEditMessage(), true);
    return;
  }
  const before = cloneEventsSnapshot();
  let count = 0;
  selectedEvents.forEach(ev => {
    if (!ev.title.startsWith(prefix)) {
      ev.title = `${prefix} ${ev.title}`.trim();
      count++;
    }
  });
  if (count > 0) {
    pushMultiEditHistory(`Add prefix "${prefix}"`, before);
  }
  renderEntries();
  showToast(`Added prefix "${prefix}" to ${count} ${count === 1 ? 'entry' : 'entries'}.`);
}

// Multi-Edit: Add Suffix to Titles
function applyBatchSuffix() {
  const suffix = (dom.batchSuffixInput?.value || '').trim();
  if (!suffix) {
    showToast('Enter a suffix to add.', true);
    return;
  }
  const selectedEvents = getMultiEditTargetEvents();
  if (selectedEvents.length === 0) {
    showToast(getEmptyMultiEditMessage(), true);
    return;
  }
  const before = cloneEventsSnapshot();
  let count = 0;
  selectedEvents.forEach(ev => {
    if (!ev.title.endsWith(suffix)) {
      ev.title = `${ev.title} ${suffix}`.trim();
      count++;
    }
  });
  if (count > 0) {
    pushMultiEditHistory(`Add suffix "${suffix}"`, before);
  }
  renderEntries();
  showToast(`Added suffix "${suffix}" to ${count} ${count === 1 ? 'entry' : 'entries'}.`);
}

// Multi-Edit: Find and Replace in Titles
function applyBatchReplace() {
  const findText = dom.batchFindInput?.value || '';
  const replaceText = dom.batchReplaceInput?.value || '';
  if (!findText) {
    showToast('Enter text to find.', true);
    return;
  }
  const selectedEvents = getMultiEditTargetEvents();
  if (selectedEvents.length === 0) {
    showToast(getEmptyMultiEditMessage(), true);
    return;
  }
  const before = cloneEventsSnapshot();
  let count = 0;
  selectedEvents.forEach(ev => {
    if (ev.title.includes(findText)) {
      const nextTitle = ev.title.split(findText).join(replaceText);
      if (nextTitle !== ev.title) {
        ev.title = nextTitle;
        count++;
      }
    }
  });
  if (count > 0) {
    pushMultiEditHistory(`Replace "${findText}"`, before);
  }
  renderEntries();
  showToast(`Updated ${count} ${count === 1 ? 'entry' : 'entries'}.`);
}

// Multi-Edit: Set All Day on Selected
function applyBatchAllDay() {
  const selectedEvents = getMultiEditTargetEvents();
  if (selectedEvents.length === 0) {
    showToast(getEmptyMultiEditMessage(), true);
    return;
  }
  const before = cloneEventsSnapshot();
  let changed = 0;
  selectedEvents.forEach(ev => {
    if (!ev.isAllDay || ev.startTime || ev.endTime || ev.formattedTime !== 'All day') {
      ev.isAllDay = true;
      ev.startTime = '';
      ev.endTime = '';
      ev.formattedTime = 'All day';
      changed++;
    }
  });
  if (changed > 0) {
    pushMultiEditHistory('Set all day', before);
  }
  renderEntries();
  showToast(`Set ${selectedEvents.length} ${selectedEvents.length === 1 ? 'entry' : 'entries'} to All day.`);
}

// Multi-Edit: Set Timed (09:00–17:00) on Selected
function applyBatchTimed() {
  const selectedEvents = getMultiEditTargetEvents();
  if (selectedEvents.length === 0) {
    showToast(getEmptyMultiEditMessage(), true);
    return;
  }
  const before = cloneEventsSnapshot();
  let changed = 0;
  selectedEvents.forEach(ev => {
    if (ev.isAllDay || ev.startTime !== '09:00' || ev.endTime !== '17:00' || ev.formattedTime !== '09:00–17:00') {
      ev.isAllDay = false;
      ev.startTime = '09:00';
      ev.endTime = '17:00';
      ev.formattedTime = '09:00–17:00';
      changed++;
    }
  });
  if (changed > 0) {
    pushMultiEditHistory('Set 09:00–17:00', before);
  }
  renderEntries();
  showToast(`Set 09:00–17:00 on ${selectedEvents.length} ${selectedEvents.length === 1 ? 'entry' : 'entries'}.`);
}

// Multi-Edit: Set Location
function applyBatchLocation() {
  const loc = (dom.batchLocationInput?.value || '').trim();
  const selectedEvents = getMultiEditTargetEvents();
  if (selectedEvents.length === 0) {
    showToast(getEmptyMultiEditMessage(), true);
    return;
  }
  const before = cloneEventsSnapshot();
  let changed = 0;
  selectedEvents.forEach(ev => {
    if ((ev.location || '') !== loc) {
      ev.location = loc;
      changed++;
    }
  });
  if (changed > 0) {
    pushMultiEditHistory('Set location', before);
  }
  renderEntries();
  showToast(`Set location for ${selectedEvents.length} ${selectedEvents.length === 1 ? 'entry' : 'entries'}.`);
}

// Multi-Edit: Clear Location
function applyBatchClearLocation() {
  const selectedEvents = getMultiEditTargetEvents();
  if (selectedEvents.length === 0) {
    showToast(getEmptyMultiEditMessage(), true);
    return;
  }
  const before = cloneEventsSnapshot();
  let changed = 0;
  selectedEvents.forEach(ev => {
    if (ev.location) {
      ev.location = '';
      changed++;
    }
  });
  if (changed > 0) {
    pushMultiEditHistory('Clear location', before);
  }
  if (dom.batchLocationInput) dom.batchLocationInput.value = '';
  renderEntries();
  showToast(`Cleared location for ${selectedEvents.length} ${selectedEvents.length === 1 ? 'entry' : 'entries'}.`);
}

// Multi-Edit: Append to Existing Description
function applyBatchAppendDescription() {
  const addition = (dom.batchDescriptionInput?.value || '').trim();
  if (!addition) {
    showToast('Enter text to add to the description.', true);
    return;
  }
  const selectedEvents = getMultiEditTargetEvents();
  if (selectedEvents.length === 0) {
    showToast(getEmptyMultiEditMessage(), true);
    return;
  }
  const before = cloneEventsSnapshot();
  let count = 0;
  selectedEvents.forEach(ev => {
    const existing = (ev.description || '').trim();
    if (!existing) {
      ev.description = addition;
      count++;
    } else if (!existing.endsWith(addition)) {
      ev.description = `${existing}\n${addition}`;
      count++;
    }
  });
  if (count > 0) {
    pushMultiEditHistory('Add to description', before);
  }
  renderEntries();
  showToast(`Added to description for ${count} ${count === 1 ? 'entry' : 'entries'}.`);
}

// Multi-Edit: Set (Replace) Description
function applyBatchDescription() {
  const desc = (dom.batchDescriptionInput?.value || '').trim();
  const selectedEvents = getMultiEditTargetEvents();
  if (selectedEvents.length === 0) {
    showToast(getEmptyMultiEditMessage(), true);
    return;
  }
  const before = cloneEventsSnapshot();
  let changed = 0;
  selectedEvents.forEach(ev => {
    if ((ev.description || '') !== desc) {
      ev.description = desc;
      changed++;
    }
  });
  if (changed > 0) {
    pushMultiEditHistory('Replace description', before);
  }
  renderEntries();
  showToast(`Replaced description for ${selectedEvents.length} ${selectedEvents.length === 1 ? 'entry' : 'entries'}.`);
}

// Multi-Edit: Clear Description
function applyBatchClearDescription() {
  const selectedEvents = getMultiEditTargetEvents();
  if (selectedEvents.length === 0) {
    showToast(getEmptyMultiEditMessage(), true);
    return;
  }
  const before = cloneEventsSnapshot();
  let changed = 0;
  selectedEvents.forEach(ev => {
    if (ev.description) {
      ev.description = '';
      changed++;
    }
  });
  if (changed > 0) {
    pushMultiEditHistory('Clear description', before);
  }
  if (dom.batchDescriptionInput) dom.batchDescriptionInput.value = '';
  renderEntries();
  showToast(`Cleared description for ${selectedEvents.length} ${selectedEvents.length === 1 ? 'entry' : 'entries'}.`);
}

// Multi-Edit: Shift Dates (+1, -1, +7)
function applyBatchShiftDays(days) {
  const selectedEvents = getMultiEditTargetEvents();
  if (selectedEvents.length === 0) {
    showToast(getEmptyMultiEditMessage(), true);
    return;
  }
  const before = cloneEventsSnapshot();
  let changed = 0;
  selectedEvents.forEach(ev => {
    const nextDate = shiftDateString(ev.date, days);
    if (nextDate !== ev.date) {
      ev.date = nextDate;
      ev.dateInput = formatDateToInput(ev.date);
      ev.formattedDate = formatDateToDisplay(ev.date);
      changed++;
    }
  });
  const sign = days > 0 ? '+' : '';
  if (changed > 0) {
    pushMultiEditHistory(`Shift dates ${sign}${days} day${Math.abs(days) === 1 ? '' : 's'}`, before);
  }
  renderEntries();
  showToast(`Shifted dates by ${sign}${days} day(s) for ${selectedEvents.length} ${selectedEvents.length === 1 ? 'entry' : 'entries'}.`);
}

// Render Entries List
function renderEntries() {
  if (!dom.entryList) return;

  // Filter list on the client side using active post-read filters
  const visibleEvents = getFilteredEvents();

  // Update Section Header Headline
  const totalCount = state.events.length;
  const needLookCount = state.events.filter(eventNeedsCheck).length;
  const entryWord = totalCount === 1 ? 'entry' : 'entries';

  if (dom.entriesHeading) {
    if (state.targetName) {
      dom.entriesHeading.textContent = `${totalCount} ${entryWord} for ${state.targetName}`;
    } else {
      dom.entriesHeading.textContent = `${totalCount} ${entryWord}`;
    }
  }

  if (dom.entriesCheckSub) {
    if (needLookCount > 0) {
      dom.entriesCheckSub.textContent = `${needLookCount} need a look`;
      dom.entriesCheckSub.style.display = 'block';
    } else {
      dom.entriesCheckSub.style.display = 'none';
    }
  }

  // Clear list
  dom.entryList.innerHTML = '';

  if (visibleEvents.length === 0) {
    const emptyRow = document.createElement('div');
    emptyRow.className = 'entry-empty-row';

    const msg = document.createElement('span');
    msg.className = 'note';
    const hasSearchOrType = Boolean((state.postFilterQuery && state.postFilterQuery.trim()) || state.postFilterType !== 'all');
    if (hasSearchOrType) {
      const trimmed = (state.postFilterQuery || '').trim();
      msg.textContent = trimmed
        ? `No entries match "${trimmed}".`
        : 'No entries match the current filter.';
    } else if (state.onlyCheckFilter) {
      msg.textContent = 'No entries to check. All entries look verified.';
    } else {
      msg.textContent = 'No entries found.';
    }
    emptyRow.appendChild(msg);

    if (hasActivePostFilter()) {
      const clearBtn = document.createElement('button');
      clearBtn.type = 'button';
      clearBtn.className = 'btn--text';
      clearBtn.textContent = hasSearchOrType ? 'Clear filter' : 'Show all entries';
      clearBtn.addEventListener('click', handleClearPostFilter);
      emptyRow.appendChild(clearBtn);
    }

    dom.entryList.appendChild(emptyRow);
    updateSelectionBar();
    return;
  }

  visibleEvents.forEach(event => {
    const isOpen = state.openEntryId === event.id;

    const wrap = document.createElement('div');
    wrap.className = isOpen ? 'entry-wrap entry-wrap--open' : 'entry-wrap';
    wrap.setAttribute('data-id', event.id);

    // Row bar
    const row = document.createElement('div');
    row.className = 'entry';
    row.setAttribute('role', 'button');
    row.setAttribute('tabindex', '0');
    row.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    row.setAttribute('aria-label', `${event.title}, ${event.formattedDate}, ${event.formattedTime}`);

    // Checkbox
    const cbLabel = document.createElement('label');
    cbLabel.className = 'cb';
    cbLabel.setAttribute('title', 'Select entry');
    const cbInput = document.createElement('input');
    cbInput.type = 'checkbox';
    cbInput.checked = !!event.selected;
    cbInput.setAttribute('aria-label', `Select ${event.formattedDate} ${event.title}`);
    cbInput.addEventListener('click', e => e.stopPropagation());
    cbInput.addEventListener('change', () => {
      event.selected = cbInput.checked;
      updateSelectionBar();
    });
    cbLabel.appendChild(cbInput);
    row.appendChild(cbLabel);

    // Desktop columns
    const desktopCols = document.createElement('div');
    desktopCols.className = 'entry__desktop-cols';

    const dateSpan = document.createElement('span');
    dateSpan.className = 'entry__date';
    dateSpan.textContent = event.formattedDate;

    const timeSpan = document.createElement('span');
    timeSpan.className = 'entry__time';
    timeSpan.textContent = event.formattedTime;

    const titleSpan = document.createElement('span');
    titleSpan.className = 'entry__title';
    titleSpan.textContent = event.title;

    desktopCols.appendChild(dateSpan);
    desktopCols.appendChild(timeSpan);
    desktopCols.appendChild(titleSpan);
    row.appendChild(desktopCols);

    // Mobile body (shown on phone < 600px)
    const mobileBody = document.createElement('div');
    mobileBody.className = 'entry__mobile-body';

    const mobileTitle = document.createElement('span');
    mobileTitle.className = 'entry__mobile-title';
    mobileTitle.textContent = event.title;

    const mobileMeta = document.createElement('span');
    mobileMeta.className = 'entry__mobile-meta';
    mobileMeta.textContent = `${event.formattedDate} · ${event.formattedTime}`;

    mobileBody.appendChild(mobileTitle);
    mobileBody.appendChild(mobileMeta);
    row.appendChild(mobileBody);

    // Check marker if flagged
    if (event.flagText) {
      const flagSpan = document.createElement('span');
      flagSpan.className = 'entry__flag check';
      flagSpan.textContent = event.flagText;
      row.appendChild(flagSpan);
    }

    // Small down arrow showing the user can click to open and edit
    const arrowSpan = document.createElement('span');
    arrowSpan.className = 'entry__arrow';
    arrowSpan.setAttribute('aria-hidden', 'true');
    arrowSpan.setAttribute('title', isOpen ? 'Collapse entry' : 'Open and edit entry');
    arrowSpan.innerHTML = '<svg width="10" height="7" viewBox="0 0 10 7" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="1.5 2 5 5.5 8.5 2"></polyline></svg>';
    row.appendChild(arrowSpan);

    // Toggle open on row click
    row.addEventListener('click', () => {
      state.openEntryId = (state.openEntryId === event.id) ? null : event.id;
      renderEntries();
    });

    // Keyboard navigation
    row.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        state.openEntryId = (state.openEntryId === event.id) ? null : event.id;
        renderEntries();
      }
    });

    wrap.appendChild(row);

    // Render open form if active
    if (isOpen) {
      const openContent = document.createElement('div');
      openContent.className = 'entry-open-content';

      // Warning note if present
      if (event.checkNote) {
        const warning = document.createElement('div');
        warning.className = 'entry-warning-note check';
        warning.textContent = event.checkNote;
        openContent.appendChild(warning);
      }

      // Row 1: TITLE & LOCATION
      const row1 = document.createElement('div');
      row1.className = 'entry-form-row-1';

      const fieldTitle = createField('TITLE', event.title, val => {
        event.title = val;
        titleSpan.textContent = val;
        mobileTitle.textContent = val;
      }, 'e.g. Duty or Shift');

      const fieldLoc = createField('LOCATION', event.location || '', val => {
        event.location = val;
      }, 'e.g. Hospital or Ward');

      row1.appendChild(fieldTitle);
      row1.appendChild(fieldLoc);
      openContent.appendChild(row1);

      // Row 2: DATE, START, END
      const row2 = document.createElement('div');
      row2.className = 'entry-form-row-2';

      const fieldDate = createField('DATE', event.dateInput, val => {
        event.dateInput = val;
        event.date = parseInputToIso(val);
        event.formattedDate = formatDateToDisplay(event.date);
        dateSpan.textContent = event.formattedDate;
        mobileMeta.textContent = `${event.formattedDate} · ${event.formattedTime}`;
      }, 'DD/MM/YYYY');

      const startInputVal = event.isAllDay ? '' : (event.startTime || '');
      const endInputVal = event.isAllDay ? '' : (event.endTime || '');

      const fieldStart = createField('START', startInputVal, val => {
        event.startTime = val;
        updateTimeText();
      }, event.isAllDay ? 'All day' : 'HH:MM');

      const fieldEnd = createField('END', endInputVal, val => {
        event.endTime = val;
        updateTimeText();
      }, event.isAllDay ? 'All day' : 'HH:MM');

      const startInputElem = fieldStart.querySelector('input');
      const endInputElem = fieldEnd.querySelector('input');

      if (event.isAllDay) {
        startInputElem.disabled = true;
        startInputElem.placeholder = 'All day';
        endInputElem.disabled = true;
        endInputElem.placeholder = 'All day';
      }

      function updateTimeText() {
        if (event.isAllDay || (!event.startTime && !event.endTime)) {
          event.formattedTime = 'All day';
          event.isAllDay = true;
        } else {
          event.formattedTime = `${event.startTime}–${event.endTime}`;
          event.isAllDay = false;
        }
        timeSpan.textContent = event.formattedTime;
        mobileMeta.textContent = `${event.formattedDate} · ${event.formattedTime}`;
      }

      row2.appendChild(fieldDate);
      row2.appendChild(fieldStart);
      row2.appendChild(fieldEnd);
      openContent.appendChild(row2);

      // Row 3: DESCRIPTION
      const fieldDesc = createField('DESCRIPTION', event.description || '', val => {
        event.description = val;
      }, 'e.g. Shift notes, agenda highlights, or details', true);
      openContent.appendChild(fieldDesc);

      // Row 4: All Day Event Toggle
      const rowToggle = document.createElement('div');
      rowToggle.className = 'entry-form-row-toggle';

      const allDayLabel = document.createElement('label');
      allDayLabel.className = 'cb-label';
      allDayLabel.style.minHeight = 'auto';

      const allDayCb = document.createElement('input');
      allDayCb.type = 'checkbox';
      allDayCb.checked = !!event.isAllDay;
      allDayCb.setAttribute('aria-label', `All day event toggle for ${event.title}`);

      allDayCb.addEventListener('click', e => e.stopPropagation());
      allDayCb.addEventListener('change', () => {
        event.isAllDay = allDayCb.checked;
        if (event.isAllDay) {
          event.startTime = '';
          event.endTime = '';
          event.formattedTime = 'All day';
          startInputElem.disabled = true;
          startInputElem.value = '';
          startInputElem.placeholder = 'All day';
          endInputElem.disabled = true;
          endInputElem.value = '';
          endInputElem.placeholder = 'All day';
        } else {
          event.startTime = '09:00';
          event.endTime = '17:00';
          event.formattedTime = '09:00–17:00';
          startInputElem.disabled = false;
          startInputElem.value = event.startTime;
          startInputElem.placeholder = 'HH:MM';
          endInputElem.disabled = false;
          endInputElem.value = event.endTime;
          endInputElem.placeholder = 'HH:MM';
        }
        timeSpan.textContent = event.formattedTime;
        mobileMeta.textContent = `${event.formattedDate} · ${event.formattedTime}`;
      });

      const allDayText = document.createElement('span');
      allDayText.textContent = 'All day event';

      allDayLabel.appendChild(allDayCb);
      allDayLabel.appendChild(allDayText);
      rowToggle.appendChild(allDayLabel);
      openContent.appendChild(rowToggle);

      wrap.appendChild(openContent);
    }

    dom.entryList.appendChild(wrap);
  });

  updateSelectionBar();
}

// Field creation helper
function createField(labelText, value, onInputCallback, placeholder = '', isTextarea = false) {
  const field = document.createElement('div');
  field.className = 'field';

  const label = document.createElement('label');
  label.className = 'label';
  label.textContent = labelText;

  const input = isTextarea ? document.createElement('textarea') : document.createElement('input');
  if (!isTextarea) {
    input.type = 'text';
  } else {
    input.rows = 2;
  }
  input.className = 'input';
  input.value = (value !== undefined && value !== null) ? value : '';
  if (placeholder) {
    input.placeholder = placeholder;
  }
  input.addEventListener('click', e => e.stopPropagation());
  input.addEventListener('input', e => {
    onInputCallback(e.target.value);
  });

  field.appendChild(label);
  field.appendChild(input);
  return field;
}

// Update export bar counts, multi-edit count, post-filter summary, and button enabled states
function updateSelectionBar() {
  const visibleEvents = getFilteredEvents();
  const filtered = hasActivePostFilter();

  const selectedCount = state.events.filter(e => e.selected).length;
  const visibleSelectedCount = visibleEvents.filter(e => e.selected).length;
  const hiddenSelectedCount = selectedCount - visibleSelectedCount;

  if (dom.selectionCountText) {
    if (filtered && hiddenSelectedCount > 0) {
      dom.selectionCountText.textContent = `${visibleSelectedCount} shown selected · ${selectedCount} selected total`;
    } else {
      dom.selectionCountText.textContent = `${selectedCount} selected`;
    }
  }
  if (dom.multiEditHeading) {
    dom.multiEditHeading.textContent = filtered
      ? `MULTI-EDIT (${visibleSelectedCount} FILTERED SELECTED)`
      : `MULTI-EDIT (${visibleSelectedCount} SELECTED)`;
  } else if (dom.multiEditSelectedCount) {
    dom.multiEditSelectedCount.textContent = visibleSelectedCount;
  }

  // Checkbox select all sync
  if (dom.selectAllLabelText) {
    dom.selectAllLabelText.textContent = filtered ? 'Select all shown' : 'Select all';
  }
  if (dom.checkSelectAll) {
    dom.checkSelectAll.disabled = visibleEvents.length === 0;
    dom.checkSelectAll.checked = visibleEvents.length > 0 && visibleSelectedCount === visibleEvents.length;
    dom.checkSelectAll.indeterminate = visibleSelectedCount > 0 && visibleSelectedCount < visibleEvents.length;
  }

  // Post-read filter status bar sync
  if (dom.postFilterStatus) {
    if (filtered) {
      dom.postFilterStatus.style.display = 'flex';
      if (dom.postFilterSummary) {
        const hiddenNote = hiddenSelectedCount > 0 ? ` · ${hiddenSelectedCount} hidden still selected` : '';
        dom.postFilterSummary.textContent = `Showing ${visibleEvents.length} of ${state.events.length} entries${hiddenNote}`;
      }
      if (dom.btnSelectOnlyMatches) {
        dom.btnSelectOnlyMatches.disabled = visibleEvents.length === 0;
      }
    } else {
      dom.postFilterStatus.style.display = 'none';
    }
  }

  const hasSelection = selectedCount > 0;
  if (dom.btnDownloadIcs) dom.btnDownloadIcs.disabled = !hasSelection;
  if (dom.btnAddToGoogleCalendar) dom.btnAddToGoogleCalendar.disabled = !hasSelection;
}

// Download .ics calendar file
function handleDownloadIcs() {
  const selectedEvents = state.events.filter(e => e.selected);
  if (selectedEvents.length === 0) {
    showToast('Select at least one entry.', true);
    return;
  }

  const icsContent = generateIcsString(selectedEvents);
  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  const a = document.createElement('a');
  a.href = url;
  const activeLabel = state.targetName || (state.postFilterQuery || '').trim();
  const safeSlug = activeLabel.replace(/[^a-zA-Z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
  const filename = safeSlug ? `EventCal-${safeSlug}.ics` : 'EventCal-Schedule.ics';
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  showToast(`Downloaded ${selectedEvents.length} entries.`);
}

// RFC 5545 iCalendar generator
function generateIcsString(events) {
  const now = new Date();
  const dtstamp = formatIcsDate(now);

  let ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//EventCal//Duty Roster Schedule//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH'
  ];

  events.forEach(ev => {
    ics.push('BEGIN:VEVENT');
    ics.push(`UID:${ev.id}-${Date.now()}@eventcal.local`);
    ics.push(`DTSTAMP:${dtstamp}`);

    const isoDate = ev.date || '2026-10-01';
    const dateClean = isoDate.replace(/-/g, '');

    if (ev.isAllDay || (!ev.startTime && !ev.endTime)) {
      ics.push(`DTSTART;VALUE=DATE:${dateClean}`);
      const nextDay = getNextDayIso(isoDate).replace(/-/g, '');
      ics.push(`DTEND;VALUE=DATE:${nextDay}`);
    } else {
      const startClean = (ev.startTime || '09:00').replace(':', '') + '00';
      ics.push(`DTSTART:${dateClean}T${startClean}`);

      const endClean = (ev.endTime || '17:00').replace(':', '') + '00';
      let endDateClean = dateClean;
      if (parseInt(endClean, 10) < parseInt(startClean, 10)) {
        endDateClean = getNextDayIso(isoDate).replace(/-/g, '');
      }
      ics.push(`DTEND:${endDateClean}T${endClean}`);
    }

    ics.push(`SUMMARY:${escapeIcs(ev.title)}`);
    if (ev.location) ics.push(`LOCATION:${escapeIcs(ev.location)}`);
    const descParts = [];
    if (ev.description) descParts.push(ev.description);
    if (ev.checkNote) descParts.push(`[Note: ${ev.checkNote}]`);
    if (descParts.length > 0) {
      ics.push(`DESCRIPTION:${escapeIcs(descParts.join('\n\n'))}`);
    }
    ics.push('STATUS:CONFIRMED');
    ics.push('END:VEVENT');
  });

  ics.push('END:VCALENDAR');
  return ics.join('\r\n');
}

function escapeIcs(str) {
  if (!str) return '';
  return str.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
}

function formatIcsDate(d) {
  return d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
}

function getNextDayIso(isoStr) {
  try {
    const parts = isoStr.split('-');
    const d = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
    d.setDate(d.getDate() + 1);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  } catch {
    return isoStr;
  }
}

// Add first entry to Google Calendar web interface
function handleAddToGoogleCalendar() {
  const selectedEvents = state.events.filter(e => e.selected);
  if (selectedEvents.length === 0) {
    showToast('Select at least one entry.', true);
    return;
  }

  const ev = selectedEvents[0];
  const isoDate = ev.date || '2026-10-01';
  const dateClean = isoDate.replace(/-/g, '');

  let datesParam = '';
  if (ev.isAllDay || (!ev.startTime && !ev.endTime)) {
    const nextDay = getNextDayIso(isoDate).replace(/-/g, '');
    datesParam = `${dateClean}/${nextDay}`;
  } else {
    const startClean = (ev.startTime || '09:00').replace(':', '') + '00';
    const endClean = (ev.endTime || '17:00').replace(':', '') + '00';
    let endDateClean = dateClean;
    if (parseInt(endClean, 10) < parseInt(startClean, 10)) {
      endDateClean = getNextDayIso(isoDate).replace(/-/g, '');
    }
    datesParam = `${dateClean}T${startClean}/${endDateClean}T${endClean}`;
  }

  const url = new URL('https://calendar.google.com/calendar/render');
  url.searchParams.set('action', 'TEMPLATE');
  url.searchParams.set('text', ev.title);
  url.searchParams.set('dates', datesParam);
  if (ev.location) url.searchParams.set('location', ev.location);
  const descParts = [];
  if (ev.description) descParts.push(ev.description);
  if (ev.checkNote) descParts.push(`[Note: ${ev.checkNote}]`);
  if (descParts.length > 0) {
    url.searchParams.set('details', descParts.join('\n\n'));
  }

  window.open(url.toString(), '_blank', 'noopener,noreferrer');
  showToast('Opened in Google Calendar.');
}

// Start on DOM ready
document.addEventListener('DOMContentLoaded', initApp);
