let catElement = null;
let isVisible = false;
let isDragging = false;

const SIT_IMG = chrome.runtime.getURL('assets/cat-sit.png');
const BLINK_IMG = chrome.runtime.getURL('assets/cat-blink.png');
const CARRIED_IMG = chrome.runtime.getURL('assets/cat-carried.png');

function createCat() {
  const cat = document.createElement('img');
  cat.src = SIT_IMG;
  cat.id = 'web-cat-companion';
  Object.assign(cat.style, {
    position: 'fixed',
    bottom: '20px',
    right: '20px',
    width: '128px',
    height: 'auto',
    zIndex: '2147483647',
    cursor: 'grab',
    userSelect: 'none',
    animation: 'catBreathe 3s ease-in-out infinite'
  });

  // Göz kırpma
  setInterval(() => {
    if (!isDragging && isVisible) {
      cat.src = BLINK_IMG;
      setTimeout(() => { cat.src = SIT_IMG; }, 200);
    }
  }, 4000);

  // Sürükle-bırak
  cat.addEventListener('mousedown', startDrag);
  document.addEventListener('mousemove', onDrag);
  document.addEventListener('mouseup', endDrag);

  // Sevilme (tıklama)
  cat.addEventListener('click', () => {
    if (!isDragging) {
      cat.style.transform = 'rotate(5deg) scale(1.05)';
      setTimeout(() => { cat.style.transform = ''; }, 300);
    }
  });

  document.body.appendChild(cat);
  return cat;
}

function startDrag(e) {
  isDragging = true;
  catElement.style.cursor = 'grabbing';
  catElement.src = CARRIED_IMG;
  catElement.style.animation = 'none';
  e.preventDefault();
}

function onDrag(e) {
  if (!isDragging || !catElement) return;
  catElement.style.left = (e.clientX - 64) + 'px';
  catElement.style.top = (e.clientY - 64) + 'px';
  catElement.style.right = 'auto';
  catElement.style.bottom = 'auto';
}

function endDrag() {
  if (!isDragging) return;
  isDragging = false;
  catElement.style.cursor = 'grab';
  catElement.src = SIT_IMG;
  catElement.style.animation = 'catBreathe 3s ease-in-out infinite';
}

// CSS animasyonları enjekte et
const style = document.createElement('style');
style.textContent = `
  @keyframes catBreathe {
    0%, 100% { transform: scaleY(1) scale(1); }
    50% { transform: scaleY(1.01) scale(1.005); }
  }
`;
document.head.appendChild(style);

// Mesaj dinleyici
chrome.runtime.onMessage.addListener((msg) => {
  if (msg.action === 'toggleCat') {
    if (!catElement) catElement = createCat();
    isVisible = !isVisible;
    catElement.style.display = isVisible ? 'block' : 'none';
  }
});
