let catElement = null;
let isVisible = false;
let isDragging = false;
let dragOffsetX = 0;
let dragOffsetY = 0;

const SIT_IMG = chrome.runtime.getURL('assets/cat-sit.png');
const BLINK_IMG = chrome.runtime.getURL('assets/cat-blink.png');
const CARRIED_IMG = chrome.runtime.getURL('assets/cat-carried.png');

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
  `;
  root.appendChild(style);

  const wrapper = document.createElement('div');
  wrapper.id = 'web-cat-wrapper';

  const cat = document.createElement('img');
  cat.src = SIT_IMG;
  cat.id = 'web-cat-companion';
  cat.alt = '';
  cat.draggable = false;

  wrapper.appendChild(cat);
  root.appendChild(wrapper);
  document.documentElement.appendChild(host);

  // Göz kırpma
  setInterval(() => {
    if (!isDragging && isVisible && cat.src !== CARRIED_IMG) {
      cat.src = BLINK_IMG;
      setTimeout(() => {
        if (!isDragging && isVisible) cat.src = SIT_IMG;
      }, 200);
    }
  }, 4000);

  // Sürükle-bırak
  cat.addEventListener('mousedown', startDrag);

  // Sevilme
  cat.addEventListener('click', () => {
    if (!isDragging) {
      cat.style.transition = 'transform 0.15s ease';
      cat.style.transform = 'rotate(5deg) scale(1.05)';
      setTimeout(() => {
        cat.style.transform = '';
        setTimeout(() => { cat.style.transition = ''; }, 150);
      }, 300);
    }
  });

  return { host, wrapper, cat };
}

function startDrag(e) {
  if (!catElement) return;
  isDragging = true;
  const rect = catElement.wrapper.getBoundingClientRect();
  dragOffsetX = e.clientX - rect.left;
  dragOffsetY = e.clientY - rect.top;
  catElement.cat.style.cursor = 'grabbing';
  catElement.cat.src = CARRIED_IMG;
  catElement.cat.style.animation = 'none';
  document.addEventListener('mousemove', onDrag);
  document.addEventListener('mouseup', endDrag);
  e.preventDefault();
}

function onDrag(e) {
  if (!isDragging || !catElement) return;
  catElement.wrapper.style.left = (e.clientX - dragOffsetX) + 'px';
  catElement.wrapper.style.top = (e.clientY - dragOffsetY) + 'px';
  catElement.wrapper.style.right = 'auto';
  catElement.wrapper.style.bottom = 'auto';
}

function endDrag() {
  if (!isDragging) return;
  isDragging = false;
  document.removeEventListener('mousemove', onDrag);
  document.removeEventListener('mouseup', endDrag);
  if (!catElement) return;
  catElement.cat.style.cursor = 'grab';
  catElement.cat.src = SIT_IMG;
  catElement.cat.style.animation = 'webCatBreathe 3s ease-in-out infinite';
}

chrome.runtime.onMessage.addListener((msg) => {
  if (msg.action === 'toggleCat') {
    if (!catElement) catElement = createCat();
    isVisible = !isVisible;
    catElement.host.style.display = isVisible ? 'block' : 'none';
  }
});
