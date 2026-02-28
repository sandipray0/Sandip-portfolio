'use client';

import { useEffect, useRef, useState, useCallback, memo } from 'react';
import Image from 'next/image';

/* ─── Typing Effect ─── */
function useTypingEffect(text: string, speed = 38, started = false) {
  const [displayed, setDisplayed] = useState('');
  useEffect(() => {
    if (!started) return;
    setDisplayed('');
    let i = 0;
    const iv = setInterval(() => {
      i++;
      setDisplayed(text.slice(0, i));
      if (i >= text.length) clearInterval(iv);
    }, speed);
    return () => clearInterval(iv);
  }, [text, speed, started]);
  return displayed;
}

/* ─── GSC Graph ─── */
function GSCGraph({ color, data }: { color: string; data: number[] }) {
  const max = Math.max(...data);
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * 100},${100 - (v / max) * 100}`).join(' ');
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" style={{ height: 50, width: '100%' }}>
      <polyline points={pts} fill="none" stroke={color} strokeWidth="2.5"
        strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/* ─── Particles ─── */
function ParticlesCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current; if (!c) return;
    const ctx = c.getContext('2d'); if (!ctx) return;
    let id: number;
    const pts: { x: number; y: number; vx: number; vy: number; r: number; a: number }[] = [];
    const resize = () => { c.width = window.innerWidth; c.height = window.innerHeight; };
    resize(); window.addEventListener('resize', resize);
    for (let i = 0; i < 80; i++) pts.push({ x: Math.random() * window.innerWidth, y: Math.random() * window.innerHeight, vx: (Math.random() - .5) * .3, vy: (Math.random() - .5) * .3, r: Math.random() * 1.5 + .3, a: Math.random() * .4 + .1 });
    const draw = () => {
      ctx.clearRect(0, 0, c.width, c.height);
      pts.forEach(p => {
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0) p.x = c.width; if (p.x > c.width) p.x = 0;
        if (p.y < 0) p.y = c.height; if (p.y > c.height) p.y = 0;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(59,130,246,${p.a})`; ctx.fill();
      });
      id = requestAnimationFrame(draw);
    };
    draw();
    return () => { cancelAnimationFrame(id); window.removeEventListener('resize', resize); };
  }, []);
  return <canvas ref={ref} id="particles-canvas" />;
}

/* ─── Character Silhouette ─── */
const CharFigure = memo(function CharFigure({ variant = '' }: { variant?: string }) {
  return (
    <div className={`char-figure${variant ? ` char-${variant}` : ''}`}>
      <div className="char-head" />
      <div className="char-neck" />
      <div className="char-torso">
        <div className="char-shoulders" />
        <div className="char-arms"><div className="char-arm-l" /><div className="char-arm-r" /></div>
      </div>
      <div className="char-hips" />
      <div className="char-legs"><div className="char-leg" /><div className="char-leg" /></div>
      <div className="char-shoes"><div className="char-shoe" /><div className="char-shoe" /></div>
    </div>
  );
});

/* ─── Easing helpers ─── */
const eo = (t: number) => 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);
const rp = (p: number, s: number, e: number) => eo(Math.max(0, Math.min(1, (p - s) / (e - s))));

/* ─── Sound System (Web Audio API) ─── */
function useSoundEffects(enabled: boolean) {
  const ctxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const isMobile = typeof window !== 'undefined' && window.innerWidth <= 768;
  // Volume scaling based on device
  const volScale = isMobile ? 0.4 : 1.0;

  // Initialize context on first interaction if enabled
  const initAudio = useCallback(() => {
    if (!enabled || typeof window === 'undefined') return;
    if (!ctxRef.current || ctxRef.current.state === 'closed') {
      const Ctx = window.AudioContext || (window as any).webkitAudioContext;
      ctxRef.current = new Ctx();
      const master = ctxRef.current.createGain();
      // Master volume: EXTREMELY LOW
      master.gain.value = 0.05 * volScale;
      master.connect(ctxRef.current.destination);
      masterGainRef.current = master;
    }
    if (ctxRef.current.state === 'suspended') {
      ctxRef.current.resume();
    }
  }, [enabled, volScale]);

  const playSound = useCallback((type: 'enter' | 'transition' | 'arrival' | 'footstep' | 'scroll', customVol = 1.0) => {
    if (!enabled || !ctxRef.current || !masterGainRef.current) return;
    if (ctxRef.current.state === 'suspended') ctxRef.current.resume();

    const ctx = ctxRef.current;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.connect(gain);
    gain.connect(masterGainRef.current);

    const now = ctx.currentTime;

    if (type === 'enter') {
      // Soft whoosh
      osc.type = 'sine';
      osc.frequency.setValueAtTime(120, now);
      osc.frequency.exponentialRampToValueAtTime(40, now + 0.5);

      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.8 * customVol, now + 0.1);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.6);

      osc.start(now);
      osc.stop(now + 0.6);
    }
    else if (type === 'transition') {
      // Gentle spatial tone
      osc.type = 'sine';
      osc.frequency.setValueAtTime(220, now); // A3

      const osc2 = ctx.createOscillator();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(277.18, now); // C#4
      osc2.connect(gain);

      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.4 * customVol, now + 0.3);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 1.2);

      osc.start(now);
      osc2.start(now);
      osc.stop(now + 1.2);
      osc2.stop(now + 1.2);
    }
    else if (type === 'arrival') {
      // Calm resolution chord
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(261.63, now); // C4

      const osc2 = ctx.createOscillator();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(329.63, now); // E4

      const osc3 = ctx.createOscillator();
      osc3.type = 'sine';
      osc3.frequency.setValueAtTime(392.00, now); // G4

      osc2.connect(gain);
      osc3.connect(gain);

      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.5 * customVol, now + 0.5);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 2.5);

      osc.start(now);
      osc2.start(now);
      osc3.start(now);
      osc.stop(now + 2.5);
      osc2.stop(now + 2.5);
      osc3.stop(now + 2.5);
    }
    else if (type === 'footstep') {
      // Muted soft bump
      osc.type = 'sine';
      osc.frequency.setValueAtTime(60, now);
      osc.frequency.exponentialRampToValueAtTime(30, now + 0.1);

      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.6 * customVol, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);

      osc.start(now);
      osc.stop(now + 0.15);
    }
    else if (type === 'scroll') {
      // Very soft wind/texture
      osc.type = 'sine';
      osc.frequency.setValueAtTime(80, now);
      osc.frequency.linearRampToValueAtTime(60, now + 0.3);

      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.15 * customVol, now + 0.1);
      gain.gain.linearRampToValueAtTime(0, now + 0.3);

      osc.start(now);
      osc.stop(now + 0.3);
    }
  }, [enabled]);

  // Background Music Logic
  const bgmRef = useRef<HTMLAudioElement | null>(null);
  const bgmFadeIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const toggleBgm = useCallback((play: boolean) => {
    if (typeof window === 'undefined') return;

    if (!bgmRef.current) {
      if (!play) return; // Don't create if just stopping
      // Lazily create audio element
      const audio = new Audio();
      // Try mp3, fallback gracefully if not found (browser handles this)
      audio.src = '/audio/bg-song.mp3';
      audio.loop = true;
      audio.volume = 0; // Start at 0 for fade-in
      bgmRef.current = audio;
    }

    const audio = bgmRef.current;
    if (bgmFadeIntervalRef.current) clearInterval(bgmFadeIntervalRef.current);

    // Increased volume by another ~25%
    const targetVol = isMobile ? 0.049 : 0.122;

    if (play) {
      // Must be called from user gesture context
      audio.play().catch(e => console.warn('BGM play prevented:', e));

      // Fade in over ~3 seconds
      let vol = audio.volume;
      bgmFadeIntervalRef.current = setInterval(() => {
        vol += targetVol / 30; // 30 steps
        if (vol >= targetVol) {
          vol = targetVol;
          if (bgmFadeIntervalRef.current) clearInterval(bgmFadeIntervalRef.current);
        }
        audio.volume = vol;
      }, 100); // 30 steps * 100ms = 3 seconds
    } else {
      // Fade out over ~1.5 seconds
      let vol = audio.volume;
      bgmFadeIntervalRef.current = setInterval(() => {
        vol -= targetVol / 15; // 15 steps
        if (vol <= 0) {
          vol = 0;
          audio.pause();
          if (bgmFadeIntervalRef.current) clearInterval(bgmFadeIntervalRef.current);
        }
        audio.volume = Math.max(0, vol);
      }, 100); // 15 steps * 100ms = 1.5 seconds
    }
  }, [isMobile]);

  return { initAudio, playSound, toggleBgm };
}

/* ════════════════════════════════════
   SCENE COMPONENTS  (prog = 0 → 1)
   All wrapped in React.memo to prevent
   re-renders when prog hasn't changed.
════════════════════════════════════ */

/* Scene 1 — The Question */
const S1_Question = memo(function S1_Question({ prog }: { prog: number }) {
  return (
    <div className="scene-wrap">
      <div className="env-grid-floor" style={{ opacity: rp(prog, 0, 0.3) }} />
      <p className="scene-eyebrow" style={{ opacity: rp(prog, 0, 0.2) }}>Chapter 01 — Today&apos;s Realities</p>
      <div style={{ opacity: rp(prog, 0.05, 0.3), transform: `scale(${0.5 + rp(prog, 0.05, 0.3) * 0.5})`, marginBottom: 28 }}>
        <span className="big-qmark">?</span>
      </div>
      <h2 className="scene-headline" style={{ opacity: rp(prog, 0.3, 0.55), transform: `translateY(${(1 - rp(prog, 0.3, 0.55)) * 30}px)` }}>
        Let me ask you just one thing…
      </h2>
      <p className="scene-subtext" style={{ opacity: rp(prog, 0.55, 0.78), transform: `translateY(${(1 - rp(prog, 0.55, 0.78)) * 20}px)` }}>
        What is the <strong style={{ color: '#22d3ee' }}>one problem</strong> stopping your business from growing digitally?
      </p>
    </div>
  );
});

/* Scene 2 — The Truth (characters) */
const S2_Truth = memo(function S2_Truth({ prog, playSound }: { prog: number; playSound?: (type: 'footstep') => void }) {
  const aIn = prog >= 0.1, bIn = prog >= 0.35, cIn = prog >= 0.6;
  const aSpk = prog >= 0.24, bSpk = prog >= 0.48, cSpk = prog >= 0.73;
  const truth = [prog >= 0.78, prog >= 0.83, prog >= 0.88, prog >= 0.92, prog >= 0.96];
  const truthLines = ['"We tried 2–3 SEO agencies…"', '"Big promises."', '"Fancy reports."', 'No real results.', "Yeah… that's the truth for most businesses."];

  // Track footstep played states so we only play once per threshold
  const [played, setPlayed] = useState({ a: false, b: false, c: false });

  useEffect(() => {
    if (!playSound) return;
    if (aIn && !played.a) { playSound('footstep'); setPlayed(p => ({ ...p, a: true })); }
    if (bIn && !played.b) { playSound('footstep'); setPlayed(p => ({ ...p, b: true })); }
    if (cIn && !played.c) { playSound('footstep'); setPlayed(p => ({ ...p, c: true })); }
  }, [aIn, bIn, cIn, played, playSound]);

  return (
    <div className="scene-wrap" style={{ flexDirection: 'column', justifyContent: 'center' }}>
      <div className="ch2-fog" /><div className="ch2-fog-center" />
      <p className="scene-eyebrow" style={{ opacity: rp(prog, 0, 0.15) }}>Chapter 02 — The Truth</p>
      <div className={`ch2-ground${prog > 0.05 ? ' visible' : ''}`} style={{ position: 'relative', width: '100%', maxWidth: 820, flexShrink: 0 }} />
      <div className="ch2-characters" style={{ position: 'relative', width: '100%', maxWidth: 820, flexShrink: 0 }}>
        <div className={`ch2-char char-right${aIn ? ' entered' : ''}`}>
          <div style={{ position: 'relative' }}>
            <div className={`char-speech${aSpk ? ' speaking' : ''}`}>&ldquo;We need more traffic.&rdquo;</div>
            <CharFigure />
          </div>
          <div className="char-shadow" />
        </div>
        <div className={`ch2-char char-left${bIn ? ' entered' : ''}`}>
          <div style={{ position: 'relative' }}>
            <div className={`char-speech${bSpk ? ' speaking' : ''}`}>&ldquo;We need more sales.&rdquo;</div>
            <CharFigure variant="feminine" />
          </div>
          <div className="char-shadow" />
        </div>
        <div className={`ch2-char char-center${cIn ? ' entered' : ''}`}>
          <div style={{ position: 'relative' }}>
            <div className={`char-speech${cSpk ? ' speaking' : ''}`}>&ldquo;We need more revenue.&rdquo;</div>
            <CharFigure variant="forward" />
          </div>
          <div className="char-shadow" />
        </div>
      </div>
      <div className="ch2-truth-block" style={{ marginTop: 20 }}>
        {truthLines.map((line, i) => (
          <p key={i} className={`truth-reveal${i === 3 ? ' truth-red' : ''}${i === 4 ? ' truth-final' : ''}${truth[i] ? ' show' : ''}`}>{line}</p>
        ))}
      </div>
    </div>
  );
});

/* Scene 3 — Relief (doors open) */
const S3_Relief = memo(function S3_Relief({ prog }: { prog: number }) {
  const dp = rp(prog, 0.05, 0.5);
  return (
    <div className="scene-wrap" style={{ overflow: 'hidden' }}>
      <div className="env-door-glow" style={{ opacity: dp * 0.7 }} />
      <div className="env-door-left" style={{ transform: `translateX(${-dp * 106}%)` }} />
      <div className="env-door-right" style={{ transform: `translateX(${dp * 106}%)` }} />
      <div className="scene-wrap" style={{ zIndex: 2, flexDirection: 'column' }}>
        <p className="scene-eyebrow" style={{ opacity: rp(prog, 0.5, 0.65), color: '#10b981' }}>Chapter 03 — Relief &amp; Trust</p>
        <h2 className="scene-headline" style={{ opacity: rp(prog, 0.5, 0.7), transform: `translateY(${(1 - rp(prog, 0.5, 0.7)) * 30}px)`, fontSize: 'clamp(32px,6vw,72px)' }}>Haha… I know.</h2>
        <h2 className="scene-headline" style={{ opacity: rp(prog, 0.58, 0.75), transform: `translateY(${(1 - rp(prog, 0.58, 0.75)) * 30}px)`, fontSize: 'clamp(32px,6vw,72px)' }}>Don&apos;t worry.</h2>
        <p className="scene-subtext" style={{ opacity: rp(prog, 0.72, 0.87), marginTop: 24 }}>I have something different for you. That will increase your bank account number. 💰</p>
        <p className="scene-subtext" style={{ opacity: rp(prog, 0.84, 0.97), color: '#22d3ee' }}>Before I explain — let me show you who I am quickly.</p>
      </div>
    </div>
  );
});

/* Scene 4 — Who I Am */
const S4_Identity = memo(function S4_Identity({ prog, typingStarted }: { prog: number; typingStarted: boolean }) {
  const typingText = "I'm Sandip Ray, a results-oriented SEO specialist who works with real businesses. I focus on search visibility that turns into revenue — not vanity metrics.";
  const typed = useTypingEffect(typingText, 35, typingStarted);
  const gscData = {
    clicks: [2, 3, 4, 3, 5, 6, 8, 10, 12, 14, 13, 16, 18, 15, 20, 22, 25, 28, 26, 30, 35, 32, 38, 42],
    impressions: [10, 15, 20, 22, 30, 40, 50, 60, 70, 80, 90, 100, 120, 140, 160, 180, 200, 220, 240, 280, 320, 360, 400, 450],
    queries: [5, 8, 10, 15, 20, 25, 30, 35, 45, 50, 60, 70, 80, 90, 100, 115, 130, 150, 165, 185, 200, 220, 240, 265],
    pages: [3, 4, 5, 6, 7, 8, 10, 12, 14, 16, 18, 20, 22, 25, 28, 30, 34, 38, 42, 46, 50, 55, 60, 66],
  };
  const graphs = [
    { label: 'Total Clicks', value: '↑ 576', color: '#3b82f6', data: gscData.clicks },
    { label: 'Impressions', value: '↑ 239K', color: '#22d3ee', data: gscData.impressions },
    { label: 'Queries Growing', value: '↑ 265+', color: '#a855f7', data: gscData.queries },
    { label: 'Pages Indexed', value: '↑ 66+', color: '#10b981', data: gscData.pages },
  ];
  return (
    <div className="scene-wrap scene-row" style={{ gap: 60, padding: '0 24px', maxWidth: 1100 }}>
      <div className="env-workspace" style={{ opacity: rp(prog, 0, 0.3) * 0.35 }} />
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20, opacity: rp(prog, 0.05, 0.3), transform: `translateX(${(1 - rp(prog, 0.05, 0.3)) * -60}px)`, flexShrink: 0 }}>
        <div className="avatar-circle">🧑‍💻</div>
        <p style={{ fontSize: 11, letterSpacing: '0.2em', textTransform: 'uppercase', color: '#4a5580', fontWeight: 600 }}>Sandip Ray</p>
        <div className="review-bubble" style={{ opacity: rp(prog, 0.15, 0.4) }}>This is the first time SEO actually worked for us.</div>
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ fontSize: 11, letterSpacing: '0.2em', textTransform: 'uppercase', color: '#22d3ee', fontWeight: 600, marginBottom: 20, opacity: rp(prog, 0.1, 0.3) }}>Chapter 04 — Who I Am</p>
        <div className="ch4-typing" style={{ opacity: rp(prog, 0.1, 0.35) }}>
          {typingStarted ? <>{typed}<span className="cursor" /></> : "I'm Sandip Ray…"}
        </div>
        <div className="graphs-wrap" style={{ opacity: rp(prog, 0.5, 0.72), transform: `translateX(${(1 - rp(prog, 0.5, 0.72)) * 60}px)` }}>
          {graphs.map((g, i) => (
            <div key={i} className="graph-card">
              <div className="graph-label">{g.label}</div>
              <div className="graph-value">{g.value}</div>
              <GSCGraph color={g.color} data={g.data} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
});

/* Scene 5 — Real Results */
const S5_Results = memo(function S5_Results({ prog }: { prog: number }) {
  const cards = [
    { label: 'Client #1 — 348 Clicks, 239K Impressions', src: '/gsc1.jpg', t: 0.2 },
    { label: 'Client #2 — 576 Clicks, 121K Impressions', src: '/gsc2.jpg', t: 0.38 },
    { label: 'Client #3 — 676 Clicks, 117K Impressions', src: '/gsc3.jpg', t: 0.56 },
    { label: 'Client #4 — 165 Clicks, 30.7K Impressions', src: '/gsc4.jpg', t: 0.72 },
  ];
  return (
    <div className="scene-wrap" style={{ flexDirection: 'column', padding: '60px 24px', maxWidth: 1100, width: '100%' }}>
      <div className="env-data-bg" style={{ opacity: rp(prog, 0, 0.2) }} />
      <p style={{ fontSize: 11, letterSpacing: '0.2em', textTransform: 'uppercase', color: '#3b82f6', fontWeight: 600, textAlign: 'center', marginBottom: 8, opacity: rp(prog, 0, 0.2) }}>Chapter 05 — My Work</p>
      <h2 className="scene-headline" style={{ opacity: rp(prog, 0, 0.2), transform: `translateY(${(1 - rp(prog, 0, 0.2)) * 30}px)`, marginBottom: 8, textAlign: 'center' }}>Real Client Results</h2>
      <p className="scene-subtext" style={{ opacity: rp(prog, 0, 0.2), marginBottom: 40, textAlign: 'center' }}>Google Search Console — Proof of Work</p>
      <div className="gsc-grid">
        {cards.map((c, i) => (
          <div key={i} className="gsc-card" style={{ opacity: rp(prog, c.t, c.t + 0.15), transform: `translateY(${(1 - rp(prog, c.t, c.t + 0.15)) * 40}px)` }}>
            <Image src={c.src} alt={c.label} width={600} height={340} style={{ width: '100%', height: 'auto' }} unoptimized />
            <div className="gsc-card-label">{c.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
});

/* Scene 6 — Services (road checkpoints) */
const S6_Services = memo(function S6_Services({ prog }: { prog: number }) {
  const services = [
    { icon: '🎯', title: 'SEO that brings buyers — not just traffic', desc: 'Targeted, intent-driven search strategies that attract decision-makers, not just browsers.', t: 0.2 },
    { icon: '⚙️', title: 'Technical + content strategies at low or $0 cost', desc: 'Smart SEO execution leveraging existing assets and low-cost content frameworks.', t: 0.45 },
    { icon: '📈', title: 'Long-term growth, not short-term tricks', desc: 'Sustainable visibility that builds authority month over month — no black-hat shortcuts.', t: 0.68 },
  ];
  return (
    <div className="scene-wrap" style={{ flexDirection: 'column', padding: '60px 24px', maxWidth: 900, width: '100%' }}>
      <div className="env-road" style={{ opacity: rp(prog, 0, 0.25) }} />
      <p style={{ fontSize: 11, letterSpacing: '0.2em', textTransform: 'uppercase', color: '#a855f7', fontWeight: 600, marginBottom: 16, opacity: rp(prog, 0, 0.2) }}>Chapter 06 — Services</p>
      <h2 className="scene-headline" style={{ opacity: rp(prog, 0, 0.2), marginBottom: 12 }}>Here&apos;s what I actually help with:</h2>
      <p className="scene-subtext" style={{ opacity: rp(prog, 0, 0.2), marginBottom: 40 }}>No fluff. Just what works.</p>
      <div className="offer-cards">
        {services.map((s, i) => (
          <div key={i} className="offer-card" style={{ opacity: rp(prog, s.t, s.t + 0.18), transform: `translateX(${(1 - rp(prog, s.t, s.t + 0.18)) * -50}px)` }}>
            <span className="offer-icon">{s.icon}</span>
            <div><h3>{s.title}</h3><p>{s.desc}</p></div>
          </div>
        ))}
      </div>
      <p className="ch6-exclusion" style={{ opacity: rp(prog, 0.88, 1) }}>But I don&apos;t work with everyone. →</p>
    </div>
  );
});

/* Scene 7 — Who It's For */
const S7_ForWho = memo(function S7_ForWho({ prog }: { prog: number }) {
  const forItems = ['Travel site owners', 'Dentists', 'Accounting firms', 'E-commerce businesses', 'SaaS companies', 'Home service businesses', 'Movers'];
  const notForItems = ["You want overnight ranking tricks", "You don't want to invest time or consistency", "You think SEO is magic cooked in 2 minutes", "You see SEO as an expense, not an investment"];
  return (
    <div className="scene-wrap" style={{ flexDirection: 'column', maxWidth: 1000, width: '100%', padding: '40px 24px' }}>
      <div className="env-path-fork" style={{ opacity: rp(prog, 0.05, 0.3) }} />
      <p style={{ fontSize: 11, letterSpacing: '0.2em', textTransform: 'uppercase', color: '#10b981', fontWeight: 600, textAlign: 'center', marginBottom: 16, opacity: rp(prog, 0, 0.2) }}>Chapter 07 — Ideal Client</p>
      <h2 className="scene-headline" style={{ opacity: rp(prog, 0, 0.2), marginBottom: 40, textAlign: 'center' }}>Who is this for?</h2>
      <div className="audience-grid">
        <div className="audience-col for-col" style={{ opacity: rp(prog, 0.2, 0.42), transform: `translateX(${(1 - rp(prog, 0.2, 0.42)) * -40}px)` }}>
          <h3><span>✅</span> This is for you if:</h3>
          {forItems.map((item, i) => <div key={i} className="audience-item"><span className="check">✓</span><span>{item}</span></div>)}
        </div>
        <div className="audience-col not-for" style={{ opacity: rp(prog, 0.4, 0.62), transform: `translateX(${(1 - rp(prog, 0.4, 0.62)) * 40}px)` }}>
          <h3><span>🚫</span> This is NOT for you if:</h3>
          {notForItems.map((item, i) => <div key={i} className="audience-item"><span className="check">✗</span><span>{item}</span></div>)}
        </div>
      </div>
    </div>
  );
});

/* Scene 8 — Why Sandip */
const S8_WhySandip = memo(function S8_WhySandip({ prog }: { prog: number }) {
  const agencyItems = ['📊 Vanity traffic with no buying intent', '📝 Lots of generic blogs', "📉 Reports that look good but don't convert", '💸 High cost, unclear results'];
  const sandipItems = ['💰 Real revenue from targeted search', '🎯 Business-driven pages that convert', '📈 Transparent growth you can measure', '⚡ Low-cost, high-impact strategies'];
  return (
    <div className="scene-wrap" style={{ flexDirection: 'column', maxWidth: 1100, width: '100%', padding: '40px 24px' }}>
      <div className="env-two-towers" style={{ opacity: rp(prog, 0.05, 0.3) }} />
      <p style={{ fontSize: 11, letterSpacing: '0.2em', textTransform: 'uppercase', color: '#22d3ee', fontWeight: 600, textAlign: 'center', marginBottom: 16, opacity: rp(prog, 0, 0.2) }}>Why Work With Sandip</p>
      <h2 className="scene-headline" style={{ opacity: rp(prog, 0, 0.2), marginBottom: 40, textAlign: 'center' }}>The real difference</h2>
      <div className="comparison-grid">
        <div className="compare-col agency-col" style={{ opacity: rp(prog, 0.2, 0.42), transform: `translateX(${(1 - rp(prog, 0.2, 0.42)) * -40}px)` }}>
          <h3>❌ Agencies give you:</h3>
          {agencyItems.map((item, i) => <div key={i} className="compare-item"><span>{item}</span></div>)}
        </div>
        <div className="compare-col sandip-col" style={{ opacity: rp(prog, 0.4, 0.62), transform: `translateX(${(1 - rp(prog, 0.4, 0.62)) * 40}px)` }}>
          <h3>✅ I give you:</h3>
          {sandipItems.map((item, i) => <div key={i} className="compare-item"><span>{item}</span></div>)}
        </div>
      </div>
    </div>
  );
});

/* Scene 9 — Gifts */
const S9_Gifts = memo(function S9_Gifts({ prog }: { prog: number }) {
  const gifts = [
    { emoji: '1️⃣', title: '30-Minute SEO Audit', desc: "I'll audit your website and show you the exact problems killing your rankings.", cta: '📞 Book a Call', t: 0.35 },
    { emoji: '2️⃣', title: '30-Min SEO Consultation', desc: "Not sure if SEO is right for you? Let's find out — no pressure.", cta: '🗓 Book Consultation', t: 0.52 },
    { emoji: '3️⃣', title: '30-Min Digital Marketing Strategy Session', desc: 'Get a Proved digital marketing strategies low cost to 0 cost roadmap for your business growth — completely free.', cta: '🚀 Book Strategy Session', t: 0.68 },
  ];
  return (
    <div className="scene-wrap" style={{ flexDirection: 'column', maxWidth: 1000, width: '100%', padding: '20px 24px', justifyContent: 'flex-start' }}>
      <div className="env-arrival-glow" style={{ opacity: rp(prog, 0, 0.25) }} />
      <p style={{ fontSize: 11, letterSpacing: '0.2em', textTransform: 'uppercase', color: '#f59e0b', fontWeight: 600, marginBottom: 8, opacity: rp(prog, 0.05, 0.22) }}>Final Chapter</p>
      <p className="scene-subtext" style={{ opacity: rp(prog, 0.1, 0.28) }}>Even if you don&apos;t hire me —</p>
      <h2 className="scene-headline" style={{ opacity: rp(prog, 0.15, 0.32), marginBottom: 0, fontSize: 'clamp(32px, 6vw, 56px)', lineHeight: 1.1, maxWidth: '100%', wordWrap: 'break-word' }}>Take these free gifts 🎁</h2>
      <p className="scene-subtext" style={{ opacity: rp(prog, 0.2, 0.36), marginBottom: 20 }}>No strings attached. Real value, guaranteed.</p>
      <div className="gift-cards">
        {gifts.map((g, i) => (
          <div key={i} className="gift-card" style={{ opacity: rp(prog, g.t, g.t + 0.15), transform: `translateY(${(1 - rp(prog, g.t, g.t + 0.15)) * 40}px)` }}>
            <span className="gift-emoji">{g.emoji}</span>
            <div className="gift-content">
              <h3>{g.title}</h3><p>{g.desc}</p>
              <button className="gift-cta-btn" onClick={() => window.open('mailto:sandip@example.com', '_blank')}>{g.cta}</button>
            </div>
          </div>
        ))}
      </div>
      <div style={{ opacity: rp(prog, 0.86, 0.98) }}>
        <div className="why-trust">
          <h3>Why you can trust my advice for your business</h3>
          <p>I&apos;ve worked with many businesses across different industries. I understand their markets, their problems, and their teams. I focus on low-cost, proven strategies — not hype. That&apos;s why my clients consistently see real growth.</p>
        </div>
        <div className="final-cta-group">
          <button className="btn-pulse" onClick={() => window.open('mailto:sandip@example.com', '_blank')}>📅 Book Your Free Session</button>
          <div className="social-links">
            <a href="https://wa.me/91XXXXXXXXXX" className="social-link" target="_blank" rel="noopener noreferrer">💬 WhatsApp</a>
            <a href="mailto:sandip@example.com" className="social-link">✉ Email</a>
          </div>
        </div>
      </div>
    </div>
  );
});

/* ════════════════════════════════════
   MAIN COMPONENT
════════════════════════════════════ */
const SCENE_COUNT = 9;
const SCENE_NAMES = ["Today's Realities", 'The Truth', 'Relief & Trust', 'Who I Am', 'My Work', 'Services', 'Ideal Client', 'Why Sandip', 'Free Gifts'];

export default function Home() {
  const [started, setStarted] = useState(false);
  const [gateExiting, setGateExiting] = useState(false);
  const [gateGone, setGateGone] = useState(false);
  const [scrollProg, setScrollProg] = useState(0);
  const [showHint, setShowHint] = useState(false);

  // Sound system state (controls BOTH SFX and Music)
  const [soundEnabled, setSoundEnabled] = useState(false);
  const { initAudio, playSound, toggleBgm } = useSoundEffects(soundEnabled);

  // Load sound preferences from session storage on mount
  useEffect(() => {
    const sPref = sessionStorage.getItem('soundPref');
    if (sPref === 'true') {
      setSoundEnabled(true);
      // Wait for first interaction to actually play if user reloads
      const handleFirstInteraction = () => {
        toggleBgm(true);
        window.removeEventListener('click', handleFirstInteraction);
        window.removeEventListener('touchstart', handleFirstInteraction);
      };
      window.addEventListener('click', handleFirstInteraction);
      window.addEventListener('touchstart', handleFirstInteraction);
    }
  }, [toggleBgm]);

  // Effect to handle music toggling after initial load
  const isFirstMount = useRef(true);
  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      return;
    }
    toggleBgm(soundEnabled);
  }, [soundEnabled, toggleBgm]);

  const toggleSound = (e: React.MouseEvent) => {
    e.stopPropagation();
    const newVal = !soundEnabled;
    setSoundEnabled(newVal);
    sessionStorage.setItem('soundPref', String(newVal));
    if (newVal) initAudio();
  };

  /* Scroll → progress: rAF-gated + cached max to avoid layout thrashing */
  const maxScrollRef = useRef(0);
  const scrollTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastScrollSoundRef = useRef<number>(0);

  useEffect(() => {
    if (!started) return;
    // Cache scrollHeight once (avoids forced layout on every scroll event)
    const updateMax = () => {
      maxScrollRef.current = document.documentElement.scrollHeight - window.innerHeight;
    };
    updateMax();
    window.addEventListener('resize', updateMax, { passive: true });

    let rafId: number | null = null;
    const onScroll = () => {
      // Trigger ambient movement sound (debounced + throttled to max 1 per 1000ms)
      const now = Date.now();
      if (now - lastScrollSoundRef.current > 1000) {
        playSound('scroll');
        lastScrollSoundRef.current = now;
      }
      if (scrollTimeoutRef.current) clearTimeout(scrollTimeoutRef.current);
      scrollTimeoutRef.current = setTimeout(() => {
        // Reset throttle when user stops scrolling
        lastScrollSoundRef.current = 0;
      }, 400);

      if (rafId !== null) return; // already scheduled for this frame
      rafId = requestAnimationFrame(() => {
        const max = maxScrollRef.current;
        if (max > 0) setScrollProg(Math.min(window.scrollY / max, 1));
        rafId = null;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', updateMax);
      if (rafId !== null) cancelAnimationFrame(rafId);
      if (scrollTimeoutRef.current) clearTimeout(scrollTimeoutRef.current);
    };
  }, [started, playSound]);

  /* Scroll hint */
  useEffect(() => {
    if (!started) return;
    setShowHint(true);
    const t = setTimeout(() => setShowHint(false), 3500);
    return () => clearTimeout(t);
  }, [started]);

  /* Entry gate text reveal */
  const gateLines = useRef<HTMLElement[]>([]);
  useEffect(() => {
    document.body.classList.add('scroll-locked');
    [200, 500, 800, 1200, 1600, 2000, 2400, 2900].forEach((d, i) => {
      setTimeout(() => {
        const el = gateLines.current[i];
        if (!el) return;
        el.style.opacity = '1';
        el.style.transform = 'translateY(0)';
        el.style.transition = 'opacity 0.7s ease, transform 0.7s ease';
      }, d);
    });
  }, []);

  const handleEnter = useCallback(() => {
    // Automatically turn SOUND ON when entering the experience
    setSoundEnabled(true);
    sessionStorage.setItem('soundPref', 'true');

    initAudio();
    toggleBgm(true);
    playSound('enter');

    setGateExiting(true);
    document.body.classList.remove('scroll-locked');
    setTimeout(() => { setGateGone(true); setStarted(true); }, 1100);
  }, [initAudio, playSound, toggleBgm]);

  const handleSkip = useCallback(() => {
    initAudio();
    if (soundEnabled) toggleBgm(true);
    document.body.classList.remove('scroll-locked');
    setGateGone(true); setStarted(true);
    setTimeout(() => window.scrollTo({ top: (5 / SCENE_COUNT) * (document.documentElement.scrollHeight - window.innerHeight), behavior: 'smooth' }), 200);
  }, [initAudio, soundEnabled, toggleBgm]);

  /* Scene math */
  const rawSceneF = scrollProg * SCENE_COUNT;
  const sceneIdx = Math.min(Math.floor(rawSceneF), SCENE_COUNT - 1);
  // Ensure sceneProg stays at 1.0 when we reach the absolute bottom
  const sceneProg = scrollProg >= 1 ? 1 : (rawSceneF - Math.floor(rawSceneF));
  const displayScene = Math.min(sceneIdx + 1, SCENE_COUNT);
  const progressPct = started ? (scrollProg * 100) : 0;

  /* Typing starts at scene 3 (Who I Am) */
  const typingStarted = sceneIdx >= 3;

  /* Scene sound transitions */
  const prevSceneRef = useRef(0);
  useEffect(() => {
    if (!started || sceneIdx === prevSceneRef.current) return;
    if (sceneIdx > 0 && sceneIdx < 8 && sceneIdx !== prevSceneRef.current) {
      playSound('transition');
    } else if (sceneIdx === 8 && prevSceneRef.current !== 8) {
      playSound('arrival');
    }
    prevSceneRef.current = sceneIdx;
  }, [sceneIdx, started, playSound]);

  /* Scene opacity helper — cross-fade */
  const sOp = (idx: number) => {
    if (sceneIdx === idx) return 1;
    if (sceneIdx === idx - 1 && sceneProg > 0.85) return (sceneProg - 0.85) / 0.15;
    return 0;
  };

  const scenes = [
    <S1_Question key={0} prog={sceneIdx === 0 ? sceneProg : sceneIdx > 0 ? 1 : 0} />,
    <S2_Truth key={1} prog={sceneIdx === 1 ? sceneProg : sceneIdx > 1 ? 1 : 0} playSound={playSound} />,
    <S3_Relief key={2} prog={sceneIdx === 2 ? sceneProg : sceneIdx > 2 ? 1 : 0} />,
    <S4_Identity key={3} prog={sceneIdx === 3 ? sceneProg : sceneIdx > 3 ? 1 : 0} typingStarted={typingStarted} />,
    <S5_Results key={4} prog={sceneIdx === 4 ? sceneProg : sceneIdx > 4 ? 1 : 0} />,
    <S6_Services key={5} prog={sceneIdx === 5 ? sceneProg : sceneIdx > 5 ? 1 : 0} />,
    <S7_ForWho key={6} prog={sceneIdx === 6 ? sceneProg : sceneIdx > 6 ? 1 : 0} />,
    <S8_WhySandip key={7} prog={sceneIdx === 7 ? sceneProg : sceneIdx > 7 ? 1 : 0} />,
    <S9_Gifts key={8} prog={sceneIdx === 8 ? sceneProg : 1} />,
  ];

  return (
    <>
      <ParticlesCanvas />
      <div className="noise-overlay" />

      {/* Global Sound Toggle */}
      <div
        onClick={toggleSound}
        style={{
          position: 'fixed',
          top: 24,
          right: 24,
          zIndex: 9999,
          cursor: 'pointer',
          background: 'rgba(6, 11, 18, 0.6)',
          backdropFilter: 'blur(8px)',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          borderRadius: 50,
          padding: '8px 16px',
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          fontSize: 13,
          fontWeight: 600,
          color: soundEnabled ? '#22d3ee' : '#8b9cc8',
          transition: 'all 0.3s ease',
        }}
      >
        <span style={{ fontSize: 16 }}>{soundEnabled ? '🔊' : '🔇'}</span>
        <span className="hide-on-mobile">{soundEnabled ? 'Sound On' : 'Sound Off'}</span>
      </div>

      {/* ── ENTRY GATE ── */}
      {!gateGone && (
        <div className={`entry-gate${gateExiting ? ' exiting' : ''}`}>
          <div className="door-panel-left" /><div className="door-panel-right" />
          <div className="entry-content">
            <p ref={el => { if (el) gateLines.current[0] = el; }} className="entry-greeting" style={{ marginBottom: 20 }}>Hey human 👋</p>
            <p ref={el => { if (el) gateLines.current[1] = el; }} className="entry-question">Do you have a business…</p>
            <p ref={el => { if (el) gateLines.current[2] = el; }} className="entry-question" style={{ marginBottom: 32 }}>but you&apos;re struggling to generate revenue or grow consistently?</p>
            <p ref={el => { if (el) gateLines.current[3] = el; }} className="entry-sub">Give me 2 minutes of scrolling.</p>
            <p ref={el => { if (el) gateLines.current[4] = el; }} className="entry-sub">If it helps your business → <strong style={{ color: '#22d3ee' }}>great.</strong></p>
            <p ref={el => { if (el) gateLines.current[5] = el; }} className="entry-sub">If not → you still get 3 free gifts 🎁</p>
            <p ref={el => { if (el) gateLines.current[6] = el; }} className="entry-sub" style={{ marginBottom: 0 }}>Either way, enjoy the experience.</p>
            <div ref={el => { if (el) gateLines.current[7] = el; }} className="entry-cta-group">
              <button className="btn-primary" onClick={handleEnter}>▶ Enter Experience</button>
              <button className="btn-secondary" onClick={handleSkip}>→ Skip to Services</button>
            </div>
          </div>
          <div className="progress-bar-wrap visible" style={{ position: 'absolute' }}>
            <span className="progress-chapter-text">Chapter 0 / {SCENE_COUNT}</span>
            <div className="progress-track"><div className="progress-fill" style={{ width: '0%' }} /></div>
            <span className="progress-chapter-right">Entry Gate</span>
          </div>
        </div>
      )}

      {/* ── SCROLL SPACER (creates scrollable height) ── */}
      {started && <div style={{ height: `${SCENE_COUNT * 100}vh`, pointerEvents: 'none' }} />}

      {/* ── FIXED SCENE CANVAS ── */}
      {started && (
        <div className="scene-canvas">
          {/* Background gradient shifts per scene */}
          <div className="scene-bg-layer" style={{
            background: [
              'radial-gradient(ellipse at 50% 60%, rgba(34,211,238,0.04) 0%, transparent 70%)',
              'radial-gradient(ellipse at 50% 70%, rgba(59,130,246,0.06) 0%, transparent 70%)',
              'radial-gradient(ellipse at 50% 50%, rgba(16,185,129,0.07) 0%, transparent 65%)',
              'radial-gradient(ellipse at 30% 50%, rgba(59,130,246,0.05) 0%, transparent 60%)',
              'radial-gradient(ellipse at 50% 40%, rgba(168,85,247,0.05) 0%, transparent 70%)',
              'radial-gradient(ellipse at 50% 80%, rgba(168,85,247,0.06) 0%, transparent 65%)',
              'radial-gradient(ellipse at 50% 60%, rgba(16,185,129,0.05) 0%, transparent 70%)',
              'radial-gradient(ellipse at 50% 50%, rgba(34,211,238,0.05) 0%, transparent 70%)',
              'radial-gradient(ellipse at 50% 40%, rgba(245,158,11,0.06) 0%, transparent 65%)',
            ][sceneIdx],
            transition: 'background 1s ease',
          }} />

          {/* Scene layers — each absolutely positioned, cross-faded */}
          {scenes.map((scene, i) => (
            <div
              key={i}
              className="scene-layer"
              style={{
                opacity: sOp(i),
                pointerEvents: sceneIdx === i ? 'auto' : 'none',
                transition: 'opacity 0.7s ease',
                overflowY: i === 8 ? 'auto' : 'hidden',
                alignItems: i === 8 ? 'flex-start' : 'center',
                paddingTop: i === 8 ? '8vh' : '0',
                paddingBottom: i === 8 ? '8vh' : '0',
              }}
            >
              {scene}
            </div>
          ))}

          {/* Scroll indicator overlay */}
          <div className="scroll-scene-indicator">
            <div className="scroll-scene-track">
              {Array.from({ length: SCENE_COUNT }).map((_, i) => (
                <div
                  key={i}
                  className={`scroll-scene-dot${i === sceneIdx ? ' active' : i < sceneIdx ? ' done' : ''}`}
                  onClick={() => {
                    const target = ((i + 0.1) / SCENE_COUNT) * (document.documentElement.scrollHeight - window.innerHeight);
                    window.scrollTo({ top: target, behavior: 'smooth' });
                  }}
                />
              ))}
            </div>
          </div>

          {/* Progress bar */}
          <div className="progress-bar-wrap visible">
            <span className="progress-chapter-text">Chapter {displayScene} / {SCENE_COUNT}</span>
            <div className="progress-track"><div className="progress-fill" style={{ width: `${progressPct}%` }} /></div>
            <span className="progress-chapter-right">{SCENE_NAMES[sceneIdx]}</span>
          </div>

          {/* Scroll hint */}
          <div className={`scroll-hint${showHint ? ' visible' : ''}`}>
            <span className="scroll-hint-text">Scroll</span>
            <div className="scroll-arrow" />
          </div>
        </div>
      )}
    </>
  );
}
