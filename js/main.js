// initialize score variable as requested
let score = 0;

/* add lofi background audio: try autoplay on load, and resume on first user interaction if blocked */
const lofiAudio = document.getElementById?.('lofi-audio') || new Audio('lofi.mp3');
if(lofiAudio){
  lofiAudio.volume = 0.28;
  lofiAudio.preload = 'auto';
  // attempt immediate play once DOM is ready
  window.addEventListener('load', async () => {
    try { await lofiAudio.play(); } catch (e) {
      // autoplay blocked — resume on first user gesture
      const resume = async () => {
        try { await lofiAudio.play(); } catch (err) {}
        window.removeEventListener('pointerdown', resume);
        window.removeEventListener('keydown', resume);
      };
      window.addEventListener('pointerdown', resume, { once: true });
      window.addEventListener('keydown', resume, { once: true });
    }
  });
}

// prevent scroll via wheel/touch/keys (keep UI interactive)
window.addEventListener('wheel', (e) => { e.preventDefault(); }, { passive: false });
window.addEventListener('touchmove', (e) => { e.preventDefault(); }, { passive: false });
window.addEventListener('keydown', (e) => {
  const keys = ['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','PageUp','PageDown','Home','End',' '];
  if(keys.includes(e.key)) e.preventDefault();
});

// Increment score on logo click
(function(){
  const logo = document.getElementById('chrome-logo');
  const scoreValue = document.querySelector('.score-value');
  // ensure UI shows initial score
  if(scoreValue) scoreValue.textContent = score;

  // prepare click sound
  const clickSound = new Audio('click.mp3');
  clickSound.preload = 'auto';
  clickSound.volume = 1.0;

  // source for quiet tick sound played for each falling logo (low volume)
  const tickSoundSrc = 'click.mp3';
  
  // prepare store bell for purchases (not too loud)
  const bellSound = new Audio('store-bell.mp3');
  bellSound.preload = 'auto';
  bellSound.volume = 0.9;

  if(logo && scoreValue){
    logo.addEventListener('click', () => {
      // visual press feedback
      logo.classList.add('pressed');
      setTimeout(() => logo.classList.remove('pressed'), 120);

      // play click sound (play returns a promise)
      try { clickSound.currentTime = 0; clickSound.play().catch(()=>{}); } catch(e){}

      // update score
      score += 1;
      scoreValue.textContent = score;

      // trigger grandma squeeze on each +1 score
      // (removed: do not animate grandmas when clicking the logo)
      
      // update angry button availability
      updateAngryButton();
    });
  }

  // Angry Grandma purchase logic
  const angryBtn = document.getElementById('angry-btn');
  const angryPriceEl = document.getElementById('angry-price');
  let grandmaCount = 0;
  let grandmaInterval = null;
  let grandmaCost = 25; // dynamic cost — increases by 33% after each purchase

  const grandmaLayer = document.getElementById('grandma-layer');

  // create a draggable grandma sprite and append to layer
  function createGrandmaSprite(){
    if(!grandmaLayer) return;
    const el = document.createElement('img');
    el.src = 'angry-grandma.png';
    el.className = 'grandma-sprite';
    // spawn near top-right area with slight random offset
    el.style.left = `${70 + Math.random()*20}%`;
    el.style.top = `${40 + Math.random()*30}%`;
    el.tabIndex = 0;
    grandmaLayer.appendChild(el);

    // pointer-based drag handling
    let dragging = false;
    let startX=0, startY=0, ox=0, oy=0;
    el.addEventListener('pointerdown', (ev) => {
      ev.preventDefault();
      el.setPointerCapture(ev.pointerId);
      dragging = true;
      el.style.transition = 'none';
      startX = ev.clientX; startY = ev.clientY;
      const rect = el.getBoundingClientRect();
      // origin coords in % relative to layer
      const layerRect = grandmaLayer.getBoundingClientRect();
      ox = (rect.left + rect.width/2 - layerRect.left) / layerRect.width * 100;
      oy = (rect.top + rect.height/2 - layerRect.top) / layerRect.height * 100;
      el.style.cursor = 'grabbing';
    });
    el.addEventListener('pointermove', (ev) => {
      if(!dragging) return;
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      const layerRect = grandmaLayer.getBoundingClientRect();
      const px = ox + (dx / layerRect.width) * 100;
      const py = oy + (dy / layerRect.height) * 100;
      el.style.left = `${Math.max(2, Math.min(98, px))}%`;
      el.style.top = `${Math.max(2, Math.min(98, py))}%`;
    });
    el.addEventListener('pointerup', (ev) => {
      dragging = false;
      try { el.releasePointerCapture(ev.pointerId); } catch(e){}
      el.style.transition = '';
      el.style.cursor = 'grab';
    });
    // remove on double-click (optional quick remove)
    el.addEventListener('dblclick', () => el.remove());
  }

  function updateAngryButton(){
    if(!angryBtn) return;
    const canAfford = score >= grandmaCost;
    angryBtn.classList.toggle('disabled', !canAfford);
    angryBtn.classList.toggle('active', grandmaCount > 0);
    angryBtn.setAttribute('aria-disabled', (!canAfford).toString());
    angryBtn.setAttribute('aria-label', `Angry Grandma — owned ${grandmaCount} — cost ${grandmaCost}`);
    const countEl = angryBtn.querySelector('.grandma-count');
    if(countEl) countEl.textContent = `×${grandmaCount}`;
    // update visible price text (e.g. "33 Glooglos")
    if(angryPriceEl) angryPriceEl.textContent = `${grandmaCost} Glooglos`;
  }

  // spawn N falling logos staggered 0.1s–0.5s apart
  function spawnFallingDrops(container, count){
    for(let i=0, delay=0; i<count; i++){
      const gap = 100 + Math.random()*400; // ms between 100 and 500
      delay += gap;
      setTimeout(() => {
        const drop = document.createElement('img');
        drop.src = 'https://upload.wikimedia.org/wikipedia/commons/8/87/Google_Chrome_icon_%282011%29.png';
        drop.className = 'falling-logo';
        drop.style.left = `${8 + Math.random() * 84}%`;
        drop.style.transform = `translateX(${(Math.random()-0.5)*6}vw)`;
        container.appendChild(drop);
        // play a quiet tick for each falling logo
        try {
          const t = new Audio(tickSoundSrc);
          t.volume = 0.25;
          t.play().catch(()=>{});
        } catch(e){}
        drop.addEventListener('animationend', () => drop.remove());
      }, delay);
    }
  }

  // trigger a brief squeeze animation on all grandma sprites
  function triggerGrandmaSqueeze(){
    const sprites = document.querySelectorAll('.grandma-sprite');
    if(!sprites.length) return;
    sprites.forEach(el => {
      el.classList.remove('squeeze');
      // force reflow to restart animation
      // eslint-disable-next-line no-unused-expressions
      void el.offsetWidth;
      el.classList.add('squeeze');
    });
  }

  if(angryBtn){
    // make it accessible to keyboard too
    angryBtn.tabIndex = 0;
    angryBtn.addEventListener('click', () => {
      if(score < grandmaCost) return;
      // play click sound and subtract cost; allow repeated purchases
      try { clickSound.currentTime = 0; clickSound.play().catch(()=>{}); } catch(e){}
      try { bellSound.currentTime = 0; bellSound.play().catch(()=>{}); } catch(e){}
      score -= grandmaCost;
      scoreValue.textContent = score;
      // increase number of grandmas and ensure interval adds per-grandma income
      grandmaCount += 1;
      // visually add one grandma sprite per purchase
      createGrandmaSprite();
      // increase cost by 33% for next purchase (rounded up)
      grandmaCost = Math.ceil(grandmaCost * 1.33);
      if(!grandmaInterval){
        // tick every 1000ms so score updates exactly once per second
        grandmaInterval = setInterval(() => {
          score += grandmaCount; // +1 per grandma each second
          scoreValue.textContent = score;
          updateAngryButton();
          // trigger squeeze for each increment (once per second when score increased)
          if(grandmaCount > 0) triggerGrandmaSqueeze();
          // spawn one falling chrome logo for this tick
          const container = document.querySelector('.center-wrap');
          if(container){
            // spawn grandmaCount drops staggered 0.1s-0.5s apart
            spawnFallingDrops(container, grandmaCount);
          }
        }, 1000);
      } else {
        // still reflect new count immediately (income will scale on next tick)
        updateAngryButton();
      }
    });
    angryBtn.addEventListener('keydown', (e) => {
      if(e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        angryBtn.click();
      }
    });
    // ensure initial state
    updateAngryButton();
  }
})();