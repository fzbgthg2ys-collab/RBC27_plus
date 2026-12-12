// RBC27+ Christmas visual effects. Cosmetic overlay only; does not touch game state.
(() => {
  "use strict";
  if (window.__RBC27ChristmasEffectsInstalled) return;
  window.__RBC27ChristmasEffectsInstalled = true;
  const SECTION = "christmas-effects";
  const state = { snow: false, lights: false, intensity: 65 };
  let root, canvas, ctx, frame = 0, flakes = [];

  function readStored(id, fallback) {
    try {
      const value = JSON.parse(localStorage.getItem("rbc27plus:setting:" + SECTION + ":" + id));
      return value == null ? fallback : value;
    } catch (_) { return fallback; }
  }
  function ensureOverlay() {
    if (root && root.isConnected) return;
    root = document.createElement("div");
    root.id = "rbc27-christmas-effects";
    Object.assign(root.style, { position:"fixed", inset:"0", zIndex:"2147482000", pointerEvents:"none", overflow:"hidden", display:"none" });
    canvas = document.createElement("canvas");
    Object.assign(canvas.style, { width:"100%", height:"100%", display:"block" });
    root.appendChild(canvas);
    document.documentElement.appendChild(root);
    ctx = canvas.getContext("2d");
    resize();
    window.addEventListener("resize", resize, { passive:true });
  }
  function resize() {
    if (!canvas || !ctx) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.floor(innerWidth*dpr));
    canvas.height = Math.max(1, Math.floor(innerHeight*dpr));
    ctx.setTransform(dpr,0,0,dpr,0,0);
    const count = Math.min(150, Math.max(18, Math.round(innerWidth*innerHeight/18000*(state.intensity/65))));
    flakes = Array.from({length:count}, () => ({x:Math.random()*innerWidth,y:Math.random()*innerHeight,r:1+Math.random()*2.4,s:.45+Math.random()*1.25,d:(Math.random()-.5)*.55,a:.35+Math.random()*.55}));
  }
  function draw() {
    if (!root || !root.isConnected) ensureOverlay();
    if (!state.snow && !state.lights) { root.style.display="none"; frame=0; return; }
    root.style.display="block";
    ctx.clearRect(0,0,innerWidth,innerHeight);
    if (state.snow) for (const f of flakes) {
      f.y+=f.s; f.x+=f.d;
      if (f.y>innerHeight+5) { f.y=-5; f.x=Math.random()*innerWidth; }
      if (f.x < -5) f.x=innerWidth+5;
      if (f.x > innerWidth+5) f.x=-5;
      ctx.beginPath(); ctx.arc(f.x,f.y,f.r,0,Math.PI*2);
      ctx.fillStyle="rgba(255,255,255,"+f.a+")"; ctx.fill();
    }
    if (state.lights) {
      const colors=["#ff4d6d","#ffd166","#06d6a0","#4dabf7","#ffffff"];
      ctx.save(); ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(0,8);
      for(let x=0;x<=innerWidth;x+=8) ctx.lineTo(x,10+Math.sin(x/34)*5);
      ctx.strokeStyle="rgba(30,30,30,.8)"; ctx.stroke();
      for(let x=12,i=0;x<innerWidth;x+=34,i++) {
        const y=10+Math.sin(x/34)*5;
        ctx.shadowBlur=11; ctx.shadowColor=colors[i%colors.length];
        ctx.fillStyle=colors[i%colors.length]; ctx.globalAlpha=.65+Math.sin(performance.now()/360+i)*.25;
        ctx.beginPath(); ctx.ellipse(x,y+9,4,6,0,0,Math.PI*2); ctx.fill();
      }
      ctx.restore();
    }
    frame=requestAnimationFrame(draw);
  }
  function apply() {
    ensureOverlay();
    if(frame) cancelAnimationFrame(frame);
    frame=0;
    if(state.snow||state.lights) frame=requestAnimationFrame(draw);
    else root.style.display="none";
  }
  function start() {
    state.snow=Boolean(readStored("snow",false));
    state.lights=Boolean(readStored("lights",false));
    state.intensity=Number(readStored("intensity",65))||65;
    ensureOverlay();
    const ui=window.RBC27SettingsUI;
    if(!ui) { setTimeout(start,500); return; }
    ui.registerSection({id:SECTION,title:"Christmas Effects",description:"Optional festive visuals. These effects are cosmetic and do not change gameplay."});
    ui.registerSetting(SECTION,{id:"snow",type:"checkbox",label:"Falling snow",description:"Show gentle snow across the screen.",value:state.snow,onChange(v){state.snow=Boolean(v);apply();}});
    ui.registerSetting(SECTION,{id:"lights",type:"checkbox",label:"Christmas lights",description:"Add softly glowing lights along the top edge.",value:state.lights,onChange(v){state.lights=Boolean(v);apply();}});
    ui.registerSetting(SECTION,{id:"intensity",type:"range",label:"Snow amount",description:"Adjust how many snowflakes appear.",value:state.intensity,min:20,max:100,step:5,onChange(v){state.intensity=Number(v);resize();apply();}});
    apply();
    console.info("[RBC27+] Christmas effects loaded.");
  }
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",start,{once:true});
  else start();
})();