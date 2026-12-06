const SIZE_PRESETS = { small: 96, default: 128, large: 176 };

const toggleBtn = document.getElementById('toggle-btn');
const charCards = document.querySelectorAll('.char-card');
const sizeRadios = document.querySelectorAll('input[name="size"]');
const customRow = document.getElementById('custom-size-row');
const slider = document.getElementById('size-slider');
const sizeValue = document.getElementById('size-value');

let settings = { character: 'cat', sizeMode: 'default', customSize: 128 };

chrome.storage.local.get(['screenBuddySettings'], (res) => {
  if (res && res.screenBuddySettings) {
    settings = Object.assign(settings, res.screenBuddySettings);
  }
  applyToUI();
  saveAndBroadcast();
});

function resolvePx() {
  return settings.sizeMode === 'custom'
    ? settings.customSize
    : SIZE_PRESETS[settings.sizeMode];
}

function applyToUI() {
  charCards.forEach((card) => {
    card.classList.toggle('selected', card.dataset.character === settings.character);
  });
  sizeRadios.forEach((radio) => {
    radio.checked = radio.value === settings.sizeMode;
  });
  customRow.hidden = settings.sizeMode !== 'custom';
  slider.value = settings.customSize;
  sizeValue.textContent = settings.customSize + ' px';
}

function saveAndBroadcast() {
  chrome.storage.local.set({ screenBuddySettings: settings });
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (tabs[0] && tabs[0].id != null) {
      chrome.tabs.sendMessage(tabs[0].id, {
        action: 'updateSettings',
        settings: { ...settings, px: resolvePx() }
      }).catch(() => {});
    }
  });
}

charCards.forEach((card) => {
  card.addEventListener('click', () => {
    settings.character = card.dataset.character;
    applyToUI();
    saveAndBroadcast();
  });
});

sizeRadios.forEach((radio) => {
  radio.addEventListener('change', () => {
    settings.sizeMode = radio.value;
    applyToUI();
    saveAndBroadcast();
  });
});

slider.addEventListener('input', () => {
  settings.customSize = Number(slider.value);
  sizeValue.textContent = settings.customSize + ' px';
  if (settings.sizeMode !== 'custom') {
    settings.sizeMode = 'custom';
    applyToUI();
  }
  saveAndBroadcast();
});

toggleBtn.addEventListener('click', () => {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (!tabs[0] || tabs[0].id == null) return;
    chrome.tabs.sendMessage(
      tabs[0].id,
      { action: 'toggleCat', settings: { ...settings, px: resolvePx() } },
      (resp) => {
        if (chrome.runtime.lastError || !resp) return;
        toggleBtn.textContent = resp.visible ? 'Hide Cat' : 'Show Cat';
      }
    );
  });
});
