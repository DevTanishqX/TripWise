// Reusable Loading, Error, Empty, and Toast UI Helpers
import { state } from '../state.js';
import { escapeHtml } from '../utils.js';

export function showToast(message, type = 'info', duration = 3200) {
  const container = document.getElementById('toastContainer');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transition = 'opacity 0.25s ease';
    setTimeout(() => toast.remove(), 260);
  }, duration);
}

export function renderLoadingState(container, message = 'Loading...', showSkeleton = false) {
  if (!container) return;
  if (showSkeleton) {
    container.innerHTML = `
      <div class="state-box" style="align-items:stretch;text-align:left;">
        <div class="skeleton" style="height:26px;width:45%;"></div>
        <div class="skeleton" style="height:16px;width:75%;margin-top:8px;"></div>
        <div class="skeleton" style="height:68px;width:100%;margin-top:12px;"></div>
      </div>
    `;
    return;
  }
  container.innerHTML = `
    <div class="state-box" role="status">
      <div class="spinner-sm" style="width:22px;height:22px;"></div>
      <p>${escapeHtml(message)}</p>
    </div>
  `;
}

export function renderEmptyState(container, title, description = '', actionHtml = '') {
  if (!container) return;
  container.innerHTML = `
    <div class="state-box">
      <h3>${escapeHtml(title)}</h3>
      ${description ? `<p>${escapeHtml(description)}</p>` : ''}
      ${actionHtml}
    </div>
  `;
}

export function renderErrorState(container, message, retryId = '') {
  if (!container) return;
  const retryBtn = retryId
    ? `<button type="button" class="btn btn-secondary btn-sm" data-retry="${escapeHtml(retryId)}">Retry</button>`
    : '';
  container.innerHTML = `
    <div class="state-box state-error" role="alert">
      <h3>Something went wrong</h3>
      <p>${escapeHtml(message)}</p>
      ${retryBtn}
    </div>
  `;
}

export function setGlobalLoading(isLoading) {
  const pill = document.getElementById('globalLoadingIndicator');
  if (!pill) return;
  pill.classList.toggle('hidden', !isLoading);
}

let returnFocus;

export function showModal(id, focusId) {
  returnFocus = document.activeElement;
  state.openModal = id;
  const modal = document.getElementById(id);
  modal.classList.remove('hidden');
  modal.querySelector('.modal-dialog').scrollTop = 0;
  document.getElementById(focusId).focus();
}

export function closeModal() {
  if (!state.openModal) return;
  document.getElementById(state.openModal).classList.add('hidden');
  state.openModal = null;
  returnFocus?.focus({ preventScroll: true });
}
