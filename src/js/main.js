import { initFilters, setOwnerFilter } from './components/filters.js';
import { openModal, closeModal, closeModalOutside, setCondition, initModalListeners } from './components/modal.js';

// Expose functions to window for inline HTML handlers
window.setOwnerFilter = setOwnerFilter;
window.openModal = openModal;
window.closeModal = closeModal;
window.closeModalOutside = closeModalOutside;
window.setCondition = setCondition;

document.addEventListener('DOMContentLoaded', () => {
    // Check if we are on the YGO page before initializing filters (or wrap safely inside the component)
    if (document.getElementById('stat-bar')) {
        initFilters();
    }
    initModalListeners();
});
