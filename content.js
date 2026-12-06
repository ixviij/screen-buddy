let catElement = null;
let isVisible = false;
let isDragging = false;
let dragOffsetX = 0;
let dragOffsetY = 0;

const SIZE_PRESETS = { small: 96, default: 128, large: 176 };
let settings = { character: 'cat', sizeMode: 'default', customSize: 128 };

function resolvePx() {
  return settings.sizeMode === 'custom'
    ? settings.customSize
    : (SIZE_PRESETS[settings.sizeMode] || SIZE_PRESETS.default);
}

function applySettings(newSettings) {
  if (!newSettings) return;
  settings = Object.assign({}, settings, newSettings);
  if (catElement) {
    const px = resolvePx() + 'px';
    catElement.wrapper.style.width = px;
    catElement.wrapper.style.height = px;
  }
}

const SIT_IMG = chrome.runtime.getURL('assets/cat-sit.png');
const BLINK_IMG = chrome.runtime.getURL('assets/cat-blink.png');
const CARRIED_IMG = chrome.runtime.getURL('assets/cat-carried.png');
const PETTING_IMG = chrome.runtime.getURL('assets/cat-petting.png');

let isPetted = false;
let petHideTimer = null;
let petCooldownUntil = 0;

// Kedi, gölge DOM (shadow DOM) içinde izole edilir.
// Böylece hiçbir stil veya eleman ana sayfanın DOM'una sızmaz;
// Wikipedia / Google gibi sitelerde sayfa düzeni bozulmaz.
function createCat() {
  const host = document.createElement('div');
  host.id = 'web-cat-host';
  Object.assign(host.style, {
    position: 'fixed',
    left: '0',
    top: '0',
    width: '0',
    height: '0',
    zIndex: '2147483647',
    pointerEvents: 'none',
    margin: '0',
    padding: '0',
    border: 'none',
    overflow: 'visible'
  });

  const root = host.attachShadow({ mode: 'open' });

  // Animasyon stilleri yalnızca gölge ağacı içinde geçerlidir.
  const style = document.createElement('style');
  style.textContent = `
    :host { all: initial; }
    #web-cat-wrapper {
      position: fixed;
      bottom: 20px;
      right: 20px;
      width: 128px;
      height: 128px;
      z-index: 2147483647;
      pointer-events: none;
      margin: 0;
      padding: 0;
      border: none;
      overflow: visible;
    }
    #web-cat-companion {
      width: 100%;
      height: 100%;
      cursor: grab;
      user-select: none;
      -webkit-user-select: none;
      pointer-events: auto;
      animation: webCatBreathe 3s ease-in-out infinite;
      transform-origin: center bottom;
      display: block;
      margin: 0;
      padding: 0;
      border: none;
    }
    @keyframes webCatBreathe {
      0%, 100% { transform: scaleY(1) scale(1); }
      50% { transform: scaleY(1.01) scale(1.005); }
    }
    /* Taima modunda hafif sallanma */
    #web-cat-companion.dragging {
      animation: webCatSwing 0.5s ease-in-out infinite;
      transform-origin: center top;
    }
    @keyframes webCatSwing {
      0%, 100% { transform: rotate(-3deg); }
      50% { transform: rotate(3deg); }
    }
  `;
  root.appendChild(style);

  const wrapper = document.createElement('div');
  wrapper.id = 'web-cat-wrapper';
  const startPx = resolvePx() + 'px';
  wrapper.style.width = startPx;
  wrapper.style.height = startPx;

  const cat = document.createElement('img');
  cat.src = SIT_IMG;
  cat.id = 'web-cat-companion';
  cat.alt = '';
  cat.draggable = false;

  wrapper.appendChild(cat);
  root.appendChild(wrapper);
  document.documentElement.appendChild(host);

  // Göz kırpma (kedi sevilirken veya taşınırken çalışmaz)
  setInterval(() => {
    if (!isDragging && !isPetted && isVisible && cat.src !== CARRIED_IMG) {
      cat.src = BLINK_IMG;
      setTimeout(() => {
        if (!isDragging && !isPetted && isVisible) cat.src = SIT_IMG;
      }, 200);
    }
  }, 4000);

  // Drag & drop + petting (tek tiklama ile sevme, suruklemek icin basili tutup hareket ettirme)
  let dragStarted = false; // gercek bir surukleme basladi mi?
  let downX = 0;
  let downY = 0;
  const DRAG_THRESHOLD = 6; // px; bu kadar hareket etmeden tasima moduna gecmez

  let mouseInside = false;
  let dwellTimer = null;
  let dwellArmed = false; // kisa bekleme tamamlandi mi?

  const startPetting = () => {
    if (isDragging || !isVisible) return;
    isPetted = true;
    cat.src = PETTING_IMG;
    clearTimeout(petHideTimer); // fare uzerindeyken gorunur kalir
  };

  const stopPetting = () => {
    if (isDragging) return;
    isPetted = false;
    cat.src = SIT_IMG;
    // Sonraki okşama için kısa bekleme: böylece göz kırpma devam edebilir
    petCooldownUntil = Date.now() + 2000;
  };

  // Kisa bekleme suresi: fare hizli gecip gitmezse tetiklenmez, ama uzun da degil
  const armDwell = () => {
    clearTimeout(dwellTimer);
    dwellTimer = setTimeout(() => {
      dwellArmed = true;
      startPetting();
    }, 400);
  };

  const onMouseDown = (e) => {
    if (!catElement) return;
    dragStarted = false;
    downX = e.clientX;
    downY = e.clientY;
    document.addEventListener('mousemove', onDrag);
    document.addEventListener('mouseup', endDrag);
    e.preventDefault();
  };

  const onDrag = (e) => {
    if (!catElement) return;
    // Esik asilmadan tasima moduna gecme: sade tiklama sevme olmali
    if (!dragStarted) {
      if (Math.abs(e.clientX - downX) < DRAG_THRESHOLD &&
          Math.abs(e.clientY - downY) < DRAG_THRESHOLD) {
        return;
      }
      dragStarted = true;
      isDragging = true;
      isPetted = false;
      clearTimeout(petHideTimer);
      clearTimeout(dwellTimer);
      const rect = catElement.wrapper.getBoundingClientRect();
      dragOffsetX = downX - rect.left;
      dragOffsetY = downY - rect.top;
      catElement.cat.style.cursor = 'grabbing';
      catElement.cat.src = CARRIED_IMG;
      // Tasima modunda hafif sallanma animasyonu (CSS class ile)
      catElement.cat.classList.add('dragging');
    }
    catElement.wrapper.style.left = (e.clientX - dragOffsetX) + 'px';
    catElement.wrapper.style.top = (e.clientY - dragOffsetY) + 'px';
    catElement.wrapper.style.right = 'auto';
    catElement.wrapper.style.bottom = 'auto';
  };

  const endDrag = () => {
    document.removeEventListener('mousemove', onDrag);
    document.removeEventListener('mouseup', endDrag);
    if (dragStarted && isDragging) {
      // Gercek surukleme bitti: oturma pozuna don
      isDragging = false;
      if (catElement) {
        catElement.cat.style.cursor = 'grab';
        catElement.cat.src = SIT_IMG;
        // Sallanma animasyonunu kapat: nefes alma geri donsun
        catElement.cat.classList.remove('dragging');
      }
    } else {
      // Hareket esigi asilmadi: bu bir tiklamaydi -> aninda sev
      startPetting();
    }
    dragStarted = false;
  };

  const onMouseEnter = () => {
    if (isDragging || !isVisible) return;
    mouseInside = true;
    dwellArmed = false;
    armDwell();
  };

  const onMouseMove = () => {
    if (isDragging || !isVisible) return;
    if (dwellArmed) {
      // Bekleme tamamlanmis: fare uzerinde gezindikce gorunmeye devam etsin
      startPetting();
    } else {
      // Hareket beklemeyi yeniden baslatsin; kisa sure sonra sevme aktif olur
      armDwell();
    }
  };

  const onMouseLeave = () => {
    mouseInside = false;
    dwellArmed = false;
    clearTimeout(dwellTimer);
    // Fare ayrildiktan 1.5 saniye sonra eski haline doner
    clearTimeout(petHideTimer);
    petHideTimer = setTimeout(stopPetting, 1500);
  };

  cat.addEventListener('mousedown', onMouseDown);
  cat.addEventListener('mouseenter', onMouseEnter);
  cat.addEventListener('mousemove', onMouseMove);
  cat.addEventListener('mouseleave', onMouseLeave);

  return { host, wrapper, cat };
}

// Load persisted settings (character, size) saved from the popup.
chrome.storage.local.get(['screenBuddySettings'], (res) => {
  if (res && res.screenBuddySettings) {
    settings = Object.assign(settings, res.screenBuddySettings);
  }
});

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg.action === 'toggleCat') {
    applySettings(msg.settings);
    if (!catElement) catElement = createCat();
    isVisible = !isVisible;
    catElement.host.style.display = isVisible ? 'block' : 'none';
    sendResponse({ visible: isVisible });
  } else if (msg.action === 'updateSettings') {
    applySettings(msg.settings);
    sendResponse({ ok: true });
  }
  return true;
});
