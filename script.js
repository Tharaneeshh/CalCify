/**
 * Calcify — CF-01 Desk Calculator
 * Pure Vanilla JavaScript — zero dependencies.
 */

(() => {
  'use strict';

  /* ------------------------------------------------------------------------
   * Constants & Configuration
   * ------------------------------------------------------------------------ */

  const STORAGE_KEY = 'calcify.history.v1';
  const LEGACY_STORAGE_KEY = 'modern-simple-calculator.history.v1';
  const MAX_HISTORY_ITEMS = 50;
  const MAX_INPUT_DIGITS = 15;
  const MOBILE_BREAKPOINT = 820;

  const OPERATOR_SYMBOLS = {
    '+': '+',
    '-': '−',
    '*': '×',
    '/': '÷',
  };

  /* ------------------------------------------------------------------------
   * DOM References
   * ------------------------------------------------------------------------ */

  const workspace = document.getElementById('workspace');
  const displayEl = document.getElementById('display');
  const expressionEl = document.getElementById('expression');
  const operatorPillEl = document.getElementById('operatorPill');
  const resultEl = document.getElementById('result');
  const keypadEl = document.getElementById('keypad');

  const historyPanel = document.getElementById('historyPanel');
  const historyToggleBtn = document.getElementById('historyToggleBtn');
  const historyCloseBtn = document.getElementById('historyCloseBtn');
  const historyListEl = document.getElementById('historyList');
  const historyEmptyEl = document.getElementById('historyEmpty');
  const historyCountEl = document.getElementById('historyCount');
  const historyBadgeEl = document.getElementById('historyBadge');
  const clearHistoryBtn = document.getElementById('clearHistoryBtn');
  const drawerBackdrop = document.getElementById('drawerBackdrop');
  const toastEl = document.getElementById('toast');

  const operatorButtons = Array.from(keypadEl.querySelectorAll('.key-op'));

  /* ------------------------------------------------------------------------
   * Application State
   * ------------------------------------------------------------------------ */

  const state = {
    currentInput: '0',
    previousValue: null,
    operator: null,
    expression: '',
    shouldResetInput: false,
    justEvaluated: false,
    hasError: false,
    errorMessage: '',
    lastOperator: null,
    lastOperand: null,
    history: loadHistory(),
    isDesktopHistoryOpen: false,
    isMobileDrawerOpen: false,
  };

  let toastTimer = null;

  /* ------------------------------------------------------------------------
   * Number Formatting & Math Utilities
   * ------------------------------------------------------------------------ */

  /**
   * Normalizes floating-point noise (e.g., 0.1 + 0.2 -> 0.3) and avoids -0.
   */
  function normalizeNumber(value) {
    if (!Number.isFinite(value)) return value;
    if (value === 0) return 0;

    const rounded = Number.parseFloat(value.toPrecision(12));
    return Object.is(rounded, -0) ? 0 : rounded;
  }

  /**
   * Converts a numeric value into a clean raw string suitable for state.
   */
  function numberToRawString(value) {
    const clean = normalizeNumber(value);
    if (!Number.isFinite(clean)) return 'Error';
    if (clean === 0) return '0';

    const abs = Math.abs(clean);
    if (abs >= 1e15 || (abs > 0 && abs < 1e-7)) {
      return clean
        .toExponential(8)
        .replace(/\.?0+e/, 'e')
        .replace('e+', 'e');
    }

    return String(clean);
  }

  /**
   * Formats a raw numeric string for display with thousands separators and
   * typographic minus sign while preserving trailing decimal points during input.
   */
  function formatDisplayNumber(raw) {
    if (!raw || raw === 'Error') return raw || '0';

    const isNegative = raw.startsWith('-');
    const unsigned = isNegative ? raw.slice(1) : raw;

    if (unsigned.includes('e') || unsigned.includes('E')) {
      return (isNegative ? '−' : '') + unsigned.replace('e+', 'e');
    }

    const parts = unsigned.split('.');
    const intPart = parts[0] || '0';
    const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    const prefix = isNegative ? '−' : '';

    if (parts.length > 1) {
      return `${prefix}${formattedInt}.${parts[1]}`;
    }

    return `${prefix}${formattedInt}`;
  }

  /**
   * Counts only digits (ignoring sign and decimal point).
   */
  function countDigits(raw) {
    return raw.replace(/[^0-9]/g, '').length;
  }

  /**
   * Executes a binary arithmetic operation with division-by-zero protection.
   */
  function compute(left, operator, right) {
    switch (operator) {
      case '+':
        return { ok: true, value: normalizeNumber(left + right) };
      case '-':
        return { ok: true, value: normalizeNumber(left - right) };
      case '*':
        return { ok: true, value: normalizeNumber(left * right) };
      case '/':
        if (right === 0) {
          return { ok: false, message: 'Cannot divide by 0' };
        }
        return { ok: true, value: normalizeNumber(left / right) };
      default:
        return { ok: true, value: right };
    }
  }

  /* ------------------------------------------------------------------------
   * Core Calculator Actions
   * ------------------------------------------------------------------------ */

  function clearAll() {
    state.currentInput = '0';
    state.previousValue = null;
    state.operator = null;
    state.expression = '';
    state.shouldResetInput = false;
    state.justEvaluated = false;
    state.hasError = false;
    state.errorMessage = '';
    state.lastOperator = null;
    state.lastOperand = null;
    render();
  }

  function setError(message) {
    state.hasError = true;
    state.errorMessage = message;
    state.previousValue = null;
    state.operator = null;
    state.shouldResetInput = true;
    state.justEvaluated = false;
    state.lastOperator = null;
    state.lastOperand = null;
    render();
  }

  function inputNumber(digit) {
    if (state.hasError) {
      clearAll();
    }

    if (state.shouldResetInput || state.justEvaluated) {
      state.currentInput = digit;
      state.shouldResetInput = false;
      if (state.justEvaluated) {
        state.expression = '';
        state.justEvaluated = false;
        state.lastOperator = null;
        state.lastOperand = null;
      }
      render();
      return;
    }

    if (countDigits(state.currentInput) >= MAX_INPUT_DIGITS) {
      showToast(`Maximum ${MAX_INPUT_DIGITS} digits`);
      return;
    }

    if (state.currentInput === '0') {
      state.currentInput = digit;
    } else if (state.currentInput === '-0') {
      state.currentInput = `-${digit}`;
    } else {
      state.currentInput += digit;
    }

    render();
  }

  function inputDecimal() {
    if (state.hasError) {
      clearAll();
    }

    if (state.shouldResetInput || state.justEvaluated) {
      state.currentInput = '0.';
      state.shouldResetInput = false;
      if (state.justEvaluated) {
        state.expression = '';
        state.justEvaluated = false;
        state.lastOperator = null;
        state.lastOperand = null;
      }
      render();
      return;
    }

    if (!state.currentInput.includes('.')) {
      state.currentInput += '.';
      render();
    }
  }

  function deleteLast() {
    if (state.hasError) {
      clearAll();
      return;
    }

    if (state.shouldResetInput && !state.justEvaluated) {
      return;
    }

    if (state.currentInput.includes('e')) {
      state.currentInput = '0';
      state.justEvaluated = false;
      render();
      return;
    }

    if (state.justEvaluated) {
      state.expression = '';
      state.justEvaluated = false;
    }

    if (
      state.currentInput.length <= 1 ||
      (state.currentInput.length === 2 && state.currentInput.startsWith('-'))
    ) {
      state.currentInput = '0';
    } else {
      state.currentInput = state.currentInput.slice(0, -1);
      if (state.currentInput === '-' || state.currentInput === '-0') {
        state.currentInput = '0';
      }
    }

    render();
  }

  function toggleSign() {
    if (state.hasError) return;

    const numeric = Number.parseFloat(state.currentInput);
    if (!Number.isFinite(numeric) || numeric === 0) {
      return;
    }

    if (state.currentInput.startsWith('-')) {
      state.currentInput = state.currentInput.slice(1);
    } else {
      state.currentInput = `-${state.currentInput}`;
    }

    if (state.justEvaluated) {
      state.expression = '';
      state.justEvaluated = false;
      state.lastOperator = null;
      state.lastOperand = null;
    }
    state.shouldResetInput = false;

    render();
  }

  function applyPercent() {
    if (state.hasError) return;

    const current = Number.parseFloat(state.currentInput);
    if (!Number.isFinite(current)) return;

    let result;
    if (
      state.previousValue !== null &&
      (state.operator === '+' || state.operator === '-')
    ) {
      // Intuitive percentage: e.g. 200 + 10% => 200 + 20
      result = normalizeNumber((state.previousValue * current) / 100);
    } else {
      result = normalizeNumber(current / 100);
    }

    state.currentInput = numberToRawString(result);
    state.shouldResetInput = false;
    if (state.justEvaluated) {
      state.expression = `${formatDisplayNumber(String(current))}% =`;
      state.lastOperator = null;
      state.lastOperand = null;
    }
    render(true);
  }

  function chooseOperator(nextOperator) {
    if (state.hasError) return;

    const currentValue = Number.parseFloat(state.currentInput);
    if (!Number.isFinite(currentValue)) return;

    // Allow changing operator smoothly before entering next operand
    if (state.operator !== null && state.shouldResetInput) {
      state.operator = nextOperator;
      state.expression = `${formatDisplayNumber(numberToRawString(state.previousValue))} ${OPERATOR_SYMBOLS[nextOperator]}`;
      render();
      return;
    }

    if (state.previousValue !== null && state.operator !== null) {
      const outcome = compute(state.previousValue, state.operator, currentValue);
      if (!outcome.ok) {
        setError(outcome.message);
        return;
      }
      if (!Number.isFinite(outcome.value)) {
        setError('Result overflow');
        return;
      }

      const fullExpression = `${formatDisplayNumber(numberToRawString(state.previousValue))} ${OPERATOR_SYMBOLS[state.operator]} ${formatDisplayNumber(numberToRawString(currentValue))}`;
      const rawResult = numberToRawString(outcome.value);
      addHistoryEntry(fullExpression, rawResult);

      state.previousValue = outcome.value;
      state.currentInput = rawResult;
    } else {
      state.previousValue = currentValue;
    }

    state.operator = nextOperator;
    state.shouldResetInput = true;
    state.justEvaluated = false;
    state.lastOperator = null;
    state.lastOperand = null;
    state.expression = `${formatDisplayNumber(numberToRawString(state.previousValue))} ${OPERATOR_SYMBOLS[nextOperator]}`;
    render();
  }

  function evaluate() {
    if (state.hasError) return;

    // Repeated equals press: reuse previous operator & right-hand operand
    if (state.operator === null) {
      if (state.justEvaluated && state.lastOperator !== null && state.lastOperand !== null) {
        const left = Number.parseFloat(state.currentInput);
        const outcome = compute(left, state.lastOperator, state.lastOperand);
        if (!outcome.ok) {
          setError(outcome.message);
          return;
        }
        if (!Number.isFinite(outcome.value)) {
          setError('Result overflow');
          return;
        }

        const exprText = `${formatDisplayNumber(numberToRawString(left))} ${OPERATOR_SYMBOLS[state.lastOperator]} ${formatDisplayNumber(numberToRawString(state.lastOperand))}`;
        const rawResult = numberToRawString(outcome.value);

        state.expression = `${exprText} =`;
        state.currentInput = rawResult;
        addHistoryEntry(exprText, rawResult);
        render(true);
      }
      return;
    }

    const left = state.previousValue;
    const right = Number.parseFloat(state.currentInput);
    const activeOp = state.operator;

    const outcome = compute(left, activeOp, right);
    if (!outcome.ok) {
      state.expression = `${formatDisplayNumber(numberToRawString(left))} ${OPERATOR_SYMBOLS[activeOp]} ${formatDisplayNumber(numberToRawString(right))} =`;
      setError(outcome.message);
      return;
    }
    if (!Number.isFinite(outcome.value)) {
      setError('Result overflow');
      return;
    }

    const exprText = `${formatDisplayNumber(numberToRawString(left))} ${OPERATOR_SYMBOLS[activeOp]} ${formatDisplayNumber(numberToRawString(right))}`;
    const rawResult = numberToRawString(outcome.value);

    state.expression = `${exprText} =`;
    state.currentInput = rawResult;
    state.previousValue = null;
    state.operator = null;
    state.shouldResetInput = true;
    state.justEvaluated = true;
    state.lastOperator = activeOp;
    state.lastOperand = right;

    addHistoryEntry(exprText, rawResult);
    render(true);
  }

  /* ------------------------------------------------------------------------
   * History Management (with localStorage persistence)
   * ------------------------------------------------------------------------ */

  function loadHistory() {
    try {
      const saved =
        window.localStorage.getItem(STORAGE_KEY) ||
        window.localStorage.getItem(LEGACY_STORAGE_KEY);
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter((item) => item && typeof item.expression === 'string' && typeof item.rawResult === 'string')
        .slice(0, MAX_HISTORY_ITEMS);
    } catch {
      return [];
    }
  }

  function saveHistory() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state.history));
    } catch {
      // Ignore storage quota / privacy mode errors gracefully.
    }
  }

  function addHistoryEntry(expression, rawResult) {
    const entry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      expression,
      rawResult,
      formattedResult: formatDisplayNumber(rawResult),
    };

    state.history.unshift(entry);
    if (state.history.length > MAX_HISTORY_ITEMS) {
      state.history.length = MAX_HISTORY_ITEMS;
    }

    saveHistory();
    renderHistory();
  }

  function removeHistoryEntry(id) {
    state.history = state.history.filter((item) => item.id !== id);
    saveHistory();
    renderHistory();
  }

  function clearHistory() {
    if (state.history.length === 0) return;
    state.history = [];
    saveHistory();
    renderHistory();
    showToast('History cleared');
  }

  function useHistoryEntry(entry) {
    state.hasError = false;
    state.errorMessage = '';
    state.currentInput = entry.rawResult;
    state.previousValue = null;
    state.operator = null;
    state.expression = `${entry.expression} =`;
    state.shouldResetInput = true;
    state.justEvaluated = true;
    state.lastOperator = null;
    state.lastOperand = null;

    render(true);
    showToast(`Loaded ${entry.formattedResult}`);

    if (window.innerWidth <= MOBILE_BREAKPOINT) {
      closeMobileDrawer();
    }
  }

  /* ------------------------------------------------------------------------
   * Rendering
   * ------------------------------------------------------------------------ */

  function render(popResult = false) {
    const hasActiveOperator = Boolean(state.operator && !state.hasError);
    displayEl.classList.toggle('is-error', state.hasError);
    displayEl.classList.toggle('has-operator', hasActiveOperator);

    if (state.hasError) {
      resultEl.textContent = state.errorMessage;
      resultEl.classList.remove('size-md', 'size-sm', 'size-xs');
    } else {
      const formatted = formatDisplayNumber(state.currentInput);
      resultEl.textContent = formatted;
      applyAdaptiveFontSize(formatted.length);
    }

    expressionEl.textContent = state.expression || '\u00A0';

    if (hasActiveOperator) {
      operatorPillEl.textContent = OPERATOR_SYMBOLS[state.operator];
      operatorPillEl.hidden = false;
    } else {
      operatorPillEl.hidden = true;
    }

    // Highlight active operator key
    operatorButtons.forEach((btn) => {
      const isActive =
        !state.hasError &&
        state.operator === btn.dataset.value &&
        state.shouldResetInput;
      btn.classList.toggle('is-active', isActive);
    });

    if (popResult) {
      resultEl.classList.remove('is-popping');
      // Force reflow so rapid presses replay the pop animation.
      void resultEl.offsetWidth;
      resultEl.classList.add('is-popping');
    }
  }

  function applyAdaptiveFontSize(charLength) {
    resultEl.classList.remove('size-md', 'size-sm', 'size-xs');
    if (charLength > 17) {
      resultEl.classList.add('size-xs');
    } else if (charLength > 13) {
      resultEl.classList.add('size-sm');
    } else if (charLength > 9) {
      resultEl.classList.add('size-md');
    }
  }

  function renderHistory() {
    const count = state.history.length;
    historyCountEl.textContent = String(count);
    clearHistoryBtn.disabled = count === 0;

    if (count > 0) {
      historyBadgeEl.textContent = count > 99 ? '99+' : String(count);
      historyBadgeEl.hidden = false;
    } else {
      historyBadgeEl.hidden = true;
    }

    historyListEl.innerHTML = '';

    if (count === 0) {
      historyEmptyEl.hidden = false;
      return;
    }

    historyEmptyEl.hidden = true;

    const fragment = document.createDocumentFragment();
    state.history.forEach((entry) => {
      const li = document.createElement('li');
      li.className = 'history-item';

      const loadBtn = document.createElement('button');
      loadBtn.type = 'button';
      loadBtn.className = 'history-item-btn';
      loadBtn.setAttribute('aria-label', `Use result ${entry.formattedResult} from ${entry.expression}`);

      const exprSpan = document.createElement('span');
      exprSpan.className = 'history-item-expression';
      exprSpan.textContent = `${entry.expression} =`;

      const resSpan = document.createElement('span');
      resSpan.className = 'history-item-result';
      resSpan.textContent = entry.formattedResult;

      loadBtn.appendChild(exprSpan);
      loadBtn.appendChild(resSpan);
      loadBtn.addEventListener('click', () => useHistoryEntry(entry));

      const deleteBtn = document.createElement('button');
      deleteBtn.type = 'button';
      deleteBtn.className = 'history-item-delete';
      deleteBtn.setAttribute('aria-label', `Remove calculation ${entry.expression}`);
      deleteBtn.innerHTML = `
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M18 6 6 18"></path>
          <path d="m6 6 12 12"></path>
        </svg>
      `;
      deleteBtn.addEventListener('click', (event) => {
        event.stopPropagation();
        removeHistoryEntry(entry.id);
      });

      li.appendChild(loadBtn);
      li.appendChild(deleteBtn);
      fragment.appendChild(li);
    });

    historyListEl.appendChild(fragment);
  }

  /* ------------------------------------------------------------------------
   * UI Feedback Helpers (Key Press, Toast, Copy, Tape Drawer)
   * ------------------------------------------------------------------------ */

  function flashButton(button) {
    if (!button) return;
    button.classList.add('is-pressed');
    window.setTimeout(() => button.classList.remove('is-pressed'), 110);
  }

  function showToast(message) {
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toastEl.classList.remove('is-visible');
    }, 1800);
  }

  async function copyCurrentValue() {
    if (state.hasError) {
      showToast('Nothing valid to copy');
      return;
    }

    const textToCopy = state.currentInput;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(textToCopy);
      } else {
        const temp = document.createElement('textarea');
        temp.value = textToCopy;
        temp.style.position = 'fixed';
        temp.style.opacity = '0';
        document.body.appendChild(temp);
        temp.select();
        document.execCommand('copy');
        temp.remove();
      }
      displayEl.classList.add('is-copied');
      window.setTimeout(() => displayEl.classList.remove('is-copied'), 650);
      showToast(`Copied ${formatDisplayNumber(textToCopy)}`);
    } catch {
      showToast('Unable to copy');
    }
  }

  function syncHistoryUI() {
    const isMobile = window.innerWidth <= MOBILE_BREAKPOINT;

    if (isMobile) {
      workspace.classList.remove('history-collapsed');
      historyPanel.classList.toggle('is-open', state.isMobileDrawerOpen);
      drawerBackdrop.classList.toggle('is-open', state.isMobileDrawerOpen);
      historyToggleBtn.setAttribute('aria-expanded', String(state.isMobileDrawerOpen));
      historyToggleBtn.setAttribute(
        'aria-label',
        state.isMobileDrawerOpen ? 'Close calculation history' : 'Open calculation history'
      );
    } else {
      historyPanel.classList.remove('is-open');
      drawerBackdrop.classList.remove('is-open');
      state.isMobileDrawerOpen = false;
      workspace.classList.toggle('history-collapsed', !state.isDesktopHistoryOpen);
      historyToggleBtn.setAttribute('aria-expanded', String(state.isDesktopHistoryOpen));
      historyToggleBtn.setAttribute(
        'aria-label',
        state.isDesktopHistoryOpen ? 'Close calculation history' : 'Open calculation history'
      );
    }
  }

  function closeHistory() {
    if (window.innerWidth <= MOBILE_BREAKPOINT) {
      state.isMobileDrawerOpen = false;
    } else {
      state.isDesktopHistoryOpen = false;
    }
    syncHistoryUI();
  }

  function toggleHistory() {
    if (window.innerWidth <= MOBILE_BREAKPOINT) {
      state.isMobileDrawerOpen = !state.isMobileDrawerOpen;
    } else {
      state.isDesktopHistoryOpen = !state.isDesktopHistoryOpen;
    }
    syncHistoryUI();
  }

  function closeMobileDrawer() {
    state.isMobileDrawerOpen = false;
    syncHistoryUI();
  }

  /* ------------------------------------------------------------------------
   * Event Handlers
   * ------------------------------------------------------------------------ */

  function dispatchAction(action, value) {
    switch (action) {
      case 'number':
        inputNumber(value);
        break;
      case 'decimal':
        inputDecimal();
        break;
      case 'operator':
        chooseOperator(value);
        break;
      case 'equals':
        evaluate();
        break;
      case 'clear':
        clearAll();
        break;
      case 'delete':
        deleteLast();
        break;
      case 'percent':
        applyPercent();
        break;
      case 'sign':
        toggleSign();
        break;
      default:
        break;
    }
  }

  keypadEl.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-action]');
    if (!button) return;

    dispatchAction(button.dataset.action, button.dataset.value);
  });

  historyToggleBtn.addEventListener('click', toggleHistory);
  historyCloseBtn.addEventListener('click', closeHistory);
  drawerBackdrop.addEventListener('click', closeMobileDrawer);
  clearHistoryBtn.addEventListener('click', clearHistory);

  window.addEventListener('resize', syncHistoryUI);

  document.addEventListener('keydown', (event) => {
    // Allow browser / OS shortcuts like Ctrl+R, Ctrl+L, Ctrl+V, etc.
    if (event.ctrlKey || event.metaKey || event.altKey) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'c') {
        const selection = window.getSelection();
        if (!selection || selection.toString().length === 0) {
          event.preventDefault();
          copyCurrentValue();
        }
      }
      return;
    }

    const { key } = event;

    if (key === 'Escape' && (state.isMobileDrawerOpen || state.isDesktopHistoryOpen)) {
      event.preventDefault();
      closeHistory();
      return;
    }

    let matchedSelector = null;

    if (/^[0-9]$/.test(key)) {
      event.preventDefault();
      matchedSelector = `[data-action="number"][data-value="${key}"]`;
      inputNumber(key);
    } else if (key === '.' || key === ',') {
      event.preventDefault();
      matchedSelector = '[data-action="decimal"]';
      inputDecimal();
    } else if (key === '+' || key === '-' || key === '*' || key === '/') {
      event.preventDefault();
      matchedSelector = `[data-action="operator"][data-value="${key}"]`;
      chooseOperator(key);
    } else if (key === 'Enter' || key === '=') {
      event.preventDefault();
      matchedSelector = '[data-action="equals"]';
      evaluate();
    } else if (key === 'Backspace') {
      event.preventDefault();
      matchedSelector = '[data-action="delete"]';
      deleteLast();
    } else if (key === 'Escape' || key === 'Delete' || key.toLowerCase() === 'c') {
      event.preventDefault();
      matchedSelector = '[data-action="clear"]';
      clearAll();
    } else if (key === '%') {
      event.preventDefault();
      matchedSelector = '[data-action="percent"]';
      applyPercent();
    } else if (key.toLowerCase() === 'n' || key === 'F9') {
      event.preventDefault();
      matchedSelector = '[data-action="sign"]';
      toggleSign();
    }

    if (matchedSelector) {
      flashButton(keypadEl.querySelector(matchedSelector));
    }
  });

  /* ------------------------------------------------------------------------
   * Initialize App
   * ------------------------------------------------------------------------ */

  render();
  renderHistory();
  syncHistoryUI();
})();
