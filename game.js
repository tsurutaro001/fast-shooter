
// Fast Shooter - smooth 60+ FPS canvas shooter with object pooling
(() => {
  const canvas = document.getElementById('canvas');
  const ctx = canvas.getContext('2d', { alpha: false });
  let W = 800, H = 600;

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    W = Math.floor(canvas.clientWidth  || window.innerWidth);
    H = Math.floor(canvas.clientHeight || window.innerHeight - 64);
    canvas.width  = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function fit() { canvas.style.width='100%'; canvas.style.height='100%'; resize(); }
  window.addEventListener('resize', resize, { passive: true });
  fit();

  const keys = { left:false, right:false, shoot:false };
  window.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') keys.left = true;
    if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') keys.right = true;
    if (e.code === 'Space') keys.shoot = true;
  });
  window.addEventListener('keyup', e => {
    if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') keys.left = false;
    if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') keys.right = false;
    if (e.code === 'Space') keys.shoot = false;
  });
  canvas.addEventListener('pointerdown', e => { keys.shoot = true; });
  canvas.addEventListener('pointerup',   e => { keys.shoot = false; });
  canvas.addEventListener('pointermove', e => { ship.x = Math.max(20, Math.min(W-20, e.clientX)); });

  const btnPause = document.getElementById('btnPause');
  let paused = false; btnPause.onclick = () => { paused = !paused; btnPause.textContent = paused ? 'Resume' : 'Pause'; };

  const ship = { x: W/2, y: H-60, speed: 7, cooldown: 0, life: 3 };
  function resetShip(){ ship.x=W/2; ship.y=H-60; ship.speed=7; ship.cooldown=0; }

  const MAX_BULLETS=120, MAX_ENEMIES=60;
  const bullets = new Array(MAX_BULLETS).fill(0).map(()=>({x:0,y:0,v:0,alive:false}));
  const enemies = new Array(MAX_ENEMIES).fill(0).map(()=>({x:0,y:0,v:0,alive:false,hp:1,size:10,wave:0}));

  function spawnEnemy(){
    for (let e of enemies) if (!e.alive){
      e.alive=true; e.size=10+Math.random()*14; e.x=20+Math.random()*(W-40); e.y=-e.size;
      e.v=1.5+Math.random()*1.8; e.hp=e.size>20?2:1; e.wave=Math.random()*Math.PI*2; return;
    }
  }
  function shoot(){
    for (let b of bullets) if (!b.alive){ b.alive=true; b.x=ship.x; b.y=ship.y-16; b.v=-12; return; }
  }

  let score=0, time=0, spawnTimer=0, gameOver=false, flash=0;
  function resetGame(){ bullets.forEach(b=>b.alive=false); enemies.forEach(e=>e.alive=false);
    score=0; time=0; spawnTimer=0; gameOver=false; ship.life=3; flash=0; resetShip(); }
  resetGame();

  function hit(e,x,y,r){ const dx=e.x-x, dy=e.y-y; return (dx*dx+dy*dy)<r*r; }

  let last=performance.now();
  function loop(now){
    requestAnimationFrame(loop);
    if (paused) return;
    const dt=Math.min(33, now-last); last=now; time+=dt;

    if (!gameOver){
      if (keys.left)  ship.x-=ship.speed;
      if (keys.right) ship.x+=ship.speed;
      ship.x=Math.max(20, Math.min(W-20, ship.x));

      if (ship.cooldown>0) ship.cooldown-=dt;
      if (keys.shoot && ship.cooldown<=0){ shoot(); ship.cooldown=120; }

      for (let b of bullets) if (b.alive){ b.y+=b.v; if (b.y<-20) b.alive=false; }

      spawnTimer-=dt; if (spawnTimer<=0){ spawnEnemy(); spawnTimer=Math.max(200, 800-time*0.02); }
      for (let e of enemies) if (e.alive){
        e.wave+=0.05; e.x+=Math.sin(e.wave)*0.8; e.y+=e.v; if (e.y>H+40) e.alive=false;
        for (let b of bullets) if (b.alive && hit(e,b.x,b.y,e.size)){ b.alive=false; e.hp-=1; score+=10; if (e.hp<=0){ e.alive=false; score+=40; flash=120; } }
        if (hit(e,ship.x,ship.y,e.size+10)){ e.alive=false; ship.life-=1; flash=180; if (ship.life<=0) gameOver=true; }
      }
    }

    ctx.fillStyle = flash>0 ? 'rgb(35,40,70)' : '#0b0f1a'; if (flash>0) flash-=dt; ctx.fillRect(0,0,W,H);

    ctx.save(); ctx.globalAlpha=.3;
    for (let i=0;i<80;i++){ const y=((time*.1+i*50)%(H+50))-50; ctx.fillStyle=i%2?'#8fd3ff':'#ffffff'; ctx.fillRect((i*97%W), y, 2, 8); }
    ctx.restore();

    ctx.save(); ctx.translate(ship.x, ship.y); ctx.fillStyle='#58ffa1';
    ctx.beginPath(); ctx.moveTo(0,-14); ctx.lineTo(10,12); ctx.lineTo(-10,12); ctx.closePath(); ctx.fill(); ctx.restore();

    ctx.fillStyle='#ffd86b'; for (let b of bullets) if (b.alive){ ctx.fillRect(b.x-2,b.y-10,4,12); }

    for (let e of enemies) if (e.alive){ ctx.strokeStyle='#7ab6ff'; ctx.lineWidth=2; ctx.beginPath(); ctx.arc(e.x,e.y,e.size,0,Math.PI*2); ctx.stroke(); }

    ctx.fillStyle='#fff'; ctx.font='14px system-ui, sans-serif';
    ctx.fillText(`SCORE ${score}`, 12, 20); ctx.fillText(`LIFE  ${'❤'.repeat(Math.max(0, ship.life))}`, 12, 40);
    if (gameOver){ ctx.font='bold 28px system-ui, sans-serif'; ctx.fillText('GAME OVER - Press Space / Click to Restart', Math.max(12, W/2-260), H/2);
      if (keys.shoot) resetGame(); }
  }
  requestAnimationFrame(loop);
})();
