let catElement = null;
let isVisible = false;
let isDragging = false;
let dragOffsetX = 0;
let dragOffsetY = 0;

const SIT_IMG = chrome.runtime.getURL('assets/cat-sit.png');
const BLINK_IMG = chrome.runtime.getURL('assets/cat-blink.png');
const CARRIED_IMG = chrome.runtime.getURL('assets/cat-carried.png');

function createCat() {
  const wrapper = document.createElement('div');
  wrapper.id = 'web-cat-wrapper';
  Object.assign(wrapper.style, {
    position: 'fixed',
    bottom: '20px',
    right: '20px',
    width: '128px',
    height: '128px',
    zIndex: '2147483647',
    pointerEvents: 'none',
    margin: '0',
    padding: '0',
    border: 'none',
    overflow: 'visible'
  });

  const cat = document.createElement('img');
  cat.src = SIT_IMG;
  cat.id = 'web-cat-companion';
  Object.assign(cat.style, {
    width: '100%',
    height: '100%',
    cursor: 'grab',
    userSelect: 'none',
    pointerEvents: 'auto',
    animation: 'webCatBreathe 3s ease-in-out infinite',
    transformOrigin: 'center bottom',
    display: 'block',
    margin: '0',
    padding: '0',
    border: 'none'
  });

  wrapper.appendChild(cat);
  document.body.appendChild(wrapper);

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
  cat.addEventListener('mousedown', (e) => startDrag(e, wrapper));
  document.addEventListener('mousemove', onDrag);
  document.addEventListener('mouseup', endDrag);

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

  return { wrapper, cat };
}

function startDrag(e, wrapper) {
  isDragging = true;
  const rect = wrapper.getBoundingClientRect();
  dragOffsetX = e.clientX - rect.left;
  dragOffsetY = e.clientY - rect.top;
  wrapper.style.pointerEvents = 'none';
  catElement.cat.style.cursor = 'grabbing';
  catElement.cat.src = CARRIED_IMG;
  catElement.cat.style.animation = 'none';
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
  catElement.wrapper.style.pointerEvents = 'none';
  catElement.cat.style.cursor = 'grab';
  catElement.cat.src = SIT_IMG;
  catElement.cat.style.animation = 'webCatBreathe 3s ease-in-out infinite';
}

// Animasyon ve stiller shadow DOM benzeri izolasyon ile
const style = document.createElement('style');
style.textContent = `
  #web-cat-wrapper { all: initial; position: fixed !important; }
  #web-cat-wrapper * { all: revert; }
  @keyframes webCatBreathe {
    0%, 100% { transform: scaleY(1) scale(1); }
    50% { transform: scaleY(1.01) scale(1.005); }
  }
`;
document.head.appendChild(style);

chrome.runtime.onMessage.addListener((msg) => {
  if (msg.action === 'toggleCat') {
    if (!catElement) catElement = createCat();
    isVisible = !isVisible;
    catElement.wrapper.style.display = isVisible ? 'block' : 'none';
  }
});
