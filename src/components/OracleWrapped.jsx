import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { EXPECTED_PARTICIPANT_SET, normalizeParticipantCode } from '../participantRoster';
import {
  buildRoundsFromFirebase,
  computeOracleProfile,
} from '../utils/oracleAnalytics';
import { soundFX } from '../utils/oracleAudio';
import { exportTarotPNG } from '../utils/oracleExport';
import '../oracle.css';

const CHAPTER_NAMES = [
  'บทที่ 1: การเดินทางปี 2026',
  'บทที่ 2: เลขคู่บุญประจำปี',
  'บทที่ 3: โมเมนต์ลุ้นระทึก',
  'บทที่ 4: ถอดรหัส DNA สายเสี่ยงทาย',
  'บทที่ 5: พิธีเปิดไพ่ศิลา',
  'บทที่ 6: สรุปผล & โหลดการ์ด',
];

function TarotSymbolSVG({ symbol }) {
  switch (symbol) {
    case 'compass':
      return (
        <svg width="132" height="150" viewBox="0 0 140 160" fill="none">
          <circle cx="70" cy="80" r="54" stroke="#ffd475" strokeWidth="1.2" opacity="0.75" />
          <circle cx="70" cy="80" r="36" stroke="#99ecff" strokeWidth="1" strokeDasharray="4 4" opacity="0.7" />
          <path
            d="M70 16L80 68L128 80L80 92L70 144L60 92L12 80L60 68L70 16Z"
            fill="rgba(255,212,117,0.16)"
            stroke="#fff6d6"
            strokeWidth="1.5"
          />
          <circle cx="70" cy="80" r="7" fill="#fff6d6" />
        </svg>
      );
    case 'hourglass':
      return (
        <svg width="132" height="150" viewBox="0 0 140 160" fill="none">
          <circle cx="70" cy="80" r="56" stroke="#ffd475" strokeWidth="1" opacity="0.55" />
          <line x1="36" y1="26" x2="104" y2="26" stroke="#fff6d6" strokeWidth="2.2" />
          <line x1="36" y1="134" x2="104" y2="134" stroke="#fff6d6" strokeWidth="2.2" />
          <path
            d="M44 26L96 26L74 78L96 134L44 134L66 78L44 26Z"
            fill="rgba(255,212,117,0.12)"
            stroke="#ffd475"
            strokeWidth="1.6"
          />
          <polygon points="56,126 84,126 70,96" fill="rgba(153,236,255,0.45)" />
          <circle cx="70" cy="54" r="5" fill="#fff6d6" />
        </svg>
      );
    case 'sunburst':
      return (
        <svg width="132" height="150" viewBox="0 0 140 160" fill="none">
          <circle cx="70" cy="80" r="26" fill="rgba(255,212,117,0.2)" stroke="#fff6d6" strokeWidth="1.8" />
          <circle cx="70" cy="80" r="46" stroke="#99ecff" strokeWidth="1" strokeDasharray="2 6" />
          <g stroke="#ffd475" strokeWidth="1.5">
            <line x1="70" y1="16" x2="70" y2="42" />
            <line x1="70" y1="118" x2="70" y2="144" />
            <line x1="12" y1="80" x2="36" y2="80" />
            <line x1="104" y1="80" x2="128" y2="80" />
            <line x1="28" y1="38" x2="46" y2="56" />
            <line x1="94" y1="104" x2="112" y2="122" />
            <line x1="112" y1="38" x2="94" y2="56" />
            <line x1="46" y1="104" x2="28" y2="122" />
          </g>
          <path d="M70 64L74 76L86 80L74 84L70 96L66 84L54 80L66 76L70 64Z" fill="#fff6d6" />
        </svg>
      );
    case 'mirror':
      return (
        <svg width="132" height="150" viewBox="0 0 140 160" fill="none">
          <ellipse cx="70" cy="80" rx="38" ry="56" fill="rgba(255,212,117,0.1)" stroke="#ffd475" strokeWidth="1.8" />
          <ellipse cx="70" cy="80" rx="28" ry="44" stroke="#99ecff" strokeWidth="1" strokeDasharray="4 4" />
          <path d="M70 24V136" stroke="#fff6d6" strokeWidth="1" opacity="0.65" />
          <path d="M56 62A18 18 0 0 0 56 98A14 14 0 0 1 56 62Z" fill="#fff6d6" />
          <path d="M84 62A18 18 0 0 1 84 98A14 14 0 0 0 84 62Z" fill="#99ecff" />
        </svg>
      );
    case 'moon':
      return (
        <svg width="132" height="150" viewBox="0 0 140 160" fill="none">
          <circle cx="70" cy="80" r="54" stroke="#ffd475" strokeWidth="1" strokeDasharray="4 6" opacity="0.7" />
          <path
            d="M86 36A42 42 0 1 0 86 124A32 32 0 1 1 86 36Z"
            fill="rgba(255,212,117,0.22)"
            stroke="#fff6d6"
            strokeWidth="1.8"
          />
          <path d="M92 60L96 70L106 74L96 78L92 88L88 78L78 74L88 70L92 60Z" fill="#99ecff" />
          <circle cx="102" cy="102" r="3" fill="#fff6d6" />
          <circle cx="84" cy="108" r="2" fill="#fff6d6" />
        </svg>
      );
    case 'stone':
    default:
      return (
        <svg width="132" height="150" viewBox="0 0 140 160" fill="none">
          <circle cx="70" cy="80" r="56" stroke="#ffd475" strokeWidth="1" strokeDasharray="3 5" opacity="0.7" />
          <polygon
            points="70,18 118,80 70,142 22,80"
            fill="rgba(255,212,117,0.14)"
            stroke="#ffd475"
            strokeWidth="1.8"
          />
          <polygon points="70,34 102,80 70,126 38,80" stroke="#fff6d6" strokeWidth="1" opacity="0.8" />
          <circle cx="70" cy="80" r="14" fill="rgba(153,236,255,0.18)" stroke="#99ecff" strokeWidth="1.4" />
          <path d="M70 52V108M48 80H92" stroke="#fff6d6" strokeWidth="1" opacity="0.65" />
        </svg>
      );
  }
}

function TarotFrontCard({ profile }) {
  const a = profile.archetype;
  return (
    <div className="oracle-tarot-inner">
      <div className="oracle-tarot-top">
        <span>{a.roman}</span>
        <span className="oracle-tarot-el">{a.element.split(' • ')[0]}</span>
      </div>
      <div>
        <TarotSymbolSVG symbol={a.symbol} />
      </div>
      <div>
        <div className="oracle-tarot-en">{a.enTitle}</div>
        <div className="oracle-tarot-th oracle-tarot-personal-title">{profile.personalTitle}</div>
        <div className="oracle-tarot-tag">{a.element}</div>
      </div>
    </div>
  );
}

function ResultBadge({ result }) {
  if (result === 'exact') return <span className="oracle-badge oracle-badge-exact">ตรงเป๊ะ</span>;
  if (result === 'near') return <span className="oracle-badge oracle-badge-near">เฉียด 1 แต้ม</span>;
  if (result === 'swapped') return <span className="oracle-badge oracle-badge-swapped">สลับหลัก</span>;
  if (result === 'oneDigit') return <span className="oracle-badge oracle-badge-tail">ถูก 1 หลัก</span>;
  if (result === 'pending') return <span style={{ color: '#b9aee0', fontSize: '0.8rem' }}>รอผลงวด</span>;
  return <span style={{ color: '#9c92c4', fontSize: '0.8rem' }}>—</span>;
}

function LuxuryPanel({ children, extraClass = '' }) {
  return (
    <section className={`oracle-panel ${extraClass}`}>
      <span className="oracle-corner oracle-corner-tl" aria-hidden="true" />
      <span className="oracle-corner oracle-corner-tr" aria-hidden="true" />
      <span className="oracle-corner oracle-corner-bl" aria-hidden="true" />
      <span className="oracle-corner oracle-corner-br" aria-hidden="true" />
      {children}
    </section>
  );
}

function triggerPageSweep(canvas, dir = 'next') {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = window.innerWidth;
  const h = window.innerHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const fromRight = dir === 'next';
  const particles = Array.from({ length: 42 }, () => {
    const startX = fromRight ? w * (0.65 + Math.random() * 0.35) : w * (Math.random() * 0.35);
    const startY = h * (0.18 + Math.random() * 0.64);
    const speed = (fromRight ? -1 : 1) * (9 + Math.random() * 14);
    return {
      x: startX,
      y: startY,
      vx: speed,
      vy: (Math.random() - 0.5) * 3.2,
      r: 1.5 + Math.random() * 2.8,
      alpha: 0.95,
      decay: 0.026 + Math.random() * 0.02,
      color: Math.random() < 0.68 ? '#ffd475' : Math.random() < 0.5 ? '#99ecff' : '#e9d5ff',
    };
  });

  function step() {
    ctx.clearRect(0, 0, w, h);
    let alive = false;
    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.vx *= 0.96;
      p.alpha -= p.decay;
      if (p.alpha > 0) {
        alive = true;
        ctx.save();
        ctx.globalAlpha = p.alpha;
        const grad = ctx.createLinearGradient(p.x, p.y, p.x - p.vx * 3.2, p.y - p.vy * 3.2);
        grad.addColorStop(0, p.color);
        grad.addColorStop(1, 'transparent');
        ctx.strokeStyle = grad;
        ctx.lineWidth = p.r;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 3.2, p.y - p.vy * 3.2);
        ctx.stroke();

        ctx.fillStyle = '#fff6d6';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 0.75, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    if (alive) requestAnimationFrame(step);
    else ctx.clearRect(0, 0, w, h);
  }
  requestAnimationFrame(step);
}

function triggerStardustBurst(canvas) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = rect.width * dpr;
  canvas.height = rect.height * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const cx = rect.width / 2;
  const cy = rect.height / 2;
  const particles = Array.from({ length: 68 }, () => {
    const angle = Math.random() * Math.PI * 2;
    const speed = 2.2 + Math.random() * 6.5;
    return {
      x: cx,
      y: cy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      r: Math.random() * 3.2 + 1.2,
      alpha: 1,
      decay: 0.015 + Math.random() * 0.015,
      color: Math.random() < 0.72 ? '#ffd475' : Math.random() < 0.5 ? '#99ecff' : '#d8b4fe',
    };
  });

  function step() {
    ctx.clearRect(0, 0, rect.width, rect.height);
    let alive = false;
    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.vx *= 0.96;
      p.vy *= 0.96;
      p.alpha -= p.decay;
      if (p.alpha > 0) {
        alive = true;
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    if (alive) requestAnimationFrame(step);
    else ctx.clearRect(0, 0, rect.width, rect.height);
  }
  requestAnimationFrame(step);
}

export default function OracleWrapped({
  selections,
  archives,
  drawResults,
  currentUser,
  onBackToMain,
}) {
  const [empInput, setEmpInput] = useState(() => normalizeParticipantCode(currentUser || ''));
  const [errorMsg, setErrorMsg] = useState('');
  const [stage, setStage] = useState('portal'); // 'portal' | 'story'
  const [chapter, setChapter] = useState(1);
  const [navDir, setNavDir] = useState('next'); // 'next' | 'prev'
  const [profile, setProfile] = useState(null);
  const [cardRevealed, setCardRevealed] = useState(false);
  const [exportMode, setExportMode] = useState('story');
  const [soundEnabled, setSoundEnabled] = useState(() => soundFX.enabled);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyFilter, setHistoryFilter] = useState('all');
  const [countUpVal, setCountUpVal] = useState(0);

  const burstCanvasRef = useRef(null);
  const stageFxCanvasRef = useRef(null);
  const tiltCardRef = useRef(null);
  const touchRef = useRef({ x: 0, y: 0 });

  const rounds = useMemo(
    () => buildRoundsFromFirebase(selections, archives, drawResults),
    [selections, archives, drawResults]
  );

  // Keep an open Oracle reading synchronized with real-time Firestore updates.
  // This ensures a new selection (including the Dec 17 round) refreshes the
  // participant's average time, participation count and result statistics.
  useEffect(() => {
    if (stage !== 'story' || !profile?.emp?.id) return;
    const refreshedProfile = computeOracleProfile(profile.emp.id, rounds);
    if (refreshedProfile) setProfile(refreshedProfile);
  }, [rounds, stage, profile?.emp?.id]);

  const enterStory = useCallback(
    (rawCode) => {
      const code = normalizeParticipantCode(rawCode);
      if (!code) {
        setErrorMsg('กรุณากรอกรหัสพนักงานก่อนเข้าสู่หอศิลา');
        return;
      }

      const computed = computeOracleProfile(code, rounds);
      if (!computed) {
        if (EXPECTED_PARTICIPANT_SET.has(code)) {
          setErrorMsg(
            `พบรหัส ${code} ในบัญชีพิธี แต่ยังไม่มีประวัติการเลือกเลข ลองไปผนึกเลขในลานพิธีหลักก่อนนะ!`
          );
        } else {
          setErrorMsg(`ไม่พบรหัสพนักงาน "${code}" ในระบบ Stone Lottery กรุณาตรวจสอบรหัสอีกครั้ง`);
        }
        return;
      }

      setErrorMsg('');
      setProfile(computed);
      setNavDir('next');
      setStage('story');
      setChapter(1);
      setCardRevealed(false);
      soundFX.chime();
      triggerPageSweep(stageFxCanvasRef.current, 'next');
    },
    [rounds]
  );

  const goChapter = useCallback(
    (next) => {
      if (stage !== 'story') return;
      const clamped = Math.max(1, Math.min(6, next));
      if (clamped === chapter) return;
      const dir = clamped > chapter ? 'next' : 'prev';
      setNavDir(dir);
      setChapter(clamped);
      soundFX.chime();
      triggerPageSweep(stageFxCanvasRef.current, dir);
    },
    [stage, chapter]
  );

  const handleLogout = useCallback(() => {
    setStage('portal');
    setChapter(1);
    setProfile(null);
    setCardRevealed(false);
    soundFX.chime();
  }, []);

  // Animated count-up for Chapter 1
  useEffect(() => {
    if (stage !== 'story' || chapter !== 1 || !profile) return undefined;
    const target = profile.totalRounds;
    const start = performance.now();
    let rafId;
    const frame = (now) => {
      const p = Math.min(1, (now - start) / 850);
      const eased = 1 - Math.pow(1 - p, 3);
      setCountUpVal(Math.round(target * eased));
      if (p < 1) rafId = requestAnimationFrame(frame);
    };
    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [stage, chapter, profile]);

  // Keyboard navigation
  useEffect(() => {
    const onKeyDown = (e) => {
      if (historyOpen) {
        if (e.key === 'Escape') setHistoryOpen(false);
        return;
      }
      if (stage !== 'story') return;
      if (e.key === 'ArrowRight') goChapter(chapter + 1);
      if (e.key === 'ArrowLeft') goChapter(chapter - 1);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stage, chapter, historyOpen, goChapter]);

  // Touch swipe navigation
  useEffect(() => {
    if (stage !== 'story' || historyOpen) return undefined;
    const onTouchStart = (e) => {
      touchRef.current = {
        x: e.changedTouches[0].clientX,
        y: e.changedTouches[0].clientY,
      };
    };
    const onTouchEnd = (e) => {
      const dx = e.changedTouches[0].clientX - touchRef.current.x;
      const dy = e.changedTouches[0].clientY - touchRef.current.y;
      if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        if (dx < 0) goChapter(chapter + 1);
        else goChapter(chapter - 1);
      }
    };
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    return () => {
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchend', onTouchEnd);
    };
  }, [stage, chapter, historyOpen, goChapter]);

  const handleRevealCard = () => {
    if (cardRevealed) return;
    setCardRevealed(true);
    soundFX.harpReveal();
    triggerStardustBurst(burstCanvasRef.current);
  };

  const handleCardMouseMove = (e) => {
    const cardEl = tiltCardRef.current;
    if (!cardEl) return;
    const rect = cardEl.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    const rotY = (x - 0.5) * 18;
    const rotX = (0.5 - y) * 18;
    cardEl.style.transform = `perspective(900px) rotateX(${rotX.toFixed(1)}deg) rotateY(${rotY.toFixed(1)}deg) scale3d(1.02,1.02,1.02)`;
    cardEl.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`);
    cardEl.style.setProperty('--my', `${(y * 100).toFixed(1)}%`);
  };

  const handleCardMouseLeave = () => {
    const cardEl = tiltCardRef.current;
    if (!cardEl) return;
    cardEl.style.transform = 'perspective(900px) rotateX(0deg) rotateY(0deg) scale3d(1,1,1)';
  };

  const filteredHistory = useMemo(() => {
    if (!profile) return [];
    if (historyFilter === 'hits') {
      return profile.history.filter(
        (h) => h.result === 'exact' || h.result === 'near' || h.result === 'swapped' || h.result === 'oneDigit'
      );
    }
    return profile.history;
  }, [profile, historyFilter]);

  return (
    <div className="oracle-shell">
      <canvas ref={stageFxCanvasRef} className="oracle-stage-fx-canvas" aria-hidden="true" />
      {/* Astrolabe Background Rings */}
      <svg className="oracle-astrolabe-bg" viewBox="0 0 600 600" fill="none" aria-hidden="true">
        <g className="oracle-ring-slow">
          <circle cx="300" cy="300" r="270" stroke="#ffd475" strokeWidth="1" strokeDasharray="4 8" />
          <circle cx="300" cy="300" r="224" stroke="#99ecff" strokeWidth="0.9" opacity="0.7" />
          <polygon points="300,45 520,425 80,425" stroke="#ffd475" strokeWidth="0.8" opacity="0.45" />
        </g>
        <g className="oracle-ring-rev">
          <circle cx="300" cy="300" r="176" stroke="#ffd475" strokeWidth="1" strokeDasharray="2 10" />
          <polygon points="300,555 80,175 520,175" stroke="#9d4edd" strokeWidth="0.9" opacity="0.55" />
        </g>
      </svg>

      {/* Top Bar */}
      <div className="oracle-top-bar">
        <div className="oracle-brand">
          <div className="oracle-brand-sigil" aria-hidden="true">✦</div>
          <div>
            <div className="oracle-brand-title">THE STONE ORACLE</div>
            <div className="oracle-brand-sub">Year-End Wrapped 2026</div>
          </div>
        </div>

        <div className="oracle-top-actions">
          <button
            type="button"
            className="oracle-pill-btn"
            onClick={() => setSoundEnabled(soundFX.toggle())}
            aria-pressed={soundEnabled}
          >
            {soundEnabled ? '🔊 เสียง: เปิด' : '🔇 เสียง: ปิด'}
          </button>

          {stage === 'story' && (
            <button type="button" className="oracle-pill-btn" onClick={handleLogout}>
              เปลี่ยนรหัส
            </button>
          )}

          <button type="button" className="oracle-pill-btn" onClick={onBackToMain}>
            ← กลับลานพิธีหลัก
          </button>
        </div>
      </div>

      {/* Progress Bar */}
      {stage === 'story' && profile && (
        <div className="oracle-progress-wrap">
          <div className="oracle-progress-segments">
            {Array.from({ length: 6 }, (_, i) => {
              const ch = i + 1;
              const cls = ch < chapter ? 'done' : ch === chapter ? 'active' : '';
              return (
                <button
                  key={ch}
                  type="button"
                  className={`oracle-progress-seg ${cls}`}
                  onClick={() => goChapter(ch)}
                  aria-label={`ไปยังบทที่ ${ch}`}
                >
                  <span className="oracle-progress-fill" />
                </button>
              );
            })}
          </div>
          <div className="oracle-progress-meta">
            <span className="oracle-progress-chapter">{CHAPTER_NAMES[chapter - 1]}</span>
            <span>{profile.emp.id} • {profile.totalRounds} งวด</span>
          </div>
        </div>
      )}

      {/* Main Stage */}
      <div className="oracle-stage-main">
        {stage === 'portal' && (
          <LuxuryPanel key="portal" extraClass="oracle-portal-panel oracle-enter-portal">
            <div className="oracle-portal-emblem" aria-hidden="true">
              <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#ffd475" strokeWidth="1.5">
                <polygon points="12,2 20,12 12,22 4,12" />
                <circle cx="12" cy="12" r="3" stroke="#99ecff" />
              </svg>
            </div>
            <p className="oracle-eyebrow">Stone Lottery • Year-End Wrapped 2026</p>
            <h1 className="oracle-title">เปิดบันทึกศิลาเสี่ยงทายของคุณ</h1>
            <p className="oracle-subtitle">
              ย้อนรอยทุกตัวเลขและจังหวะการลุ้นตลอดปี 2026 พร้อมเปิดไพ่ทาโร่ประจำชะตาที่ผนึกไว้เฉพาะคุณ
            </p>

            <div className="oracle-portal-guide">
              <span>1. กรอกรหัสพนักงาน</span>
              <span className="dot">•</span>
              <span>2. ไล่ดูสถิติ 6 บท</span>
              <span className="dot">•</span>
              <span>3. โหลดการ์ดไพ่ทาโร่</span>
            </div>

            <form
              className="oracle-portal-form"
              onSubmit={(e) => {
                e.preventDefault();
                enterStory(empInput);
              }}
            >
              <label htmlFor="oracle-emp-input" className="oracle-input-label">
                รหัสพนักงาน (Employee ID)
              </label>
              <input
                id="oracle-emp-input"
                type="text"
                className="oracle-input"
                value={empInput}
                onChange={(e) => {
                  setEmpInput(e.target.value);
                  setErrorMsg('');
                }}
                placeholder="เช่น 30063 หรือ IL201"
                maxLength={20}
                autoComplete="off"
                required
              />
              {errorMsg && (
                <div className="oracle-error-banner" role="alert">
                  {errorMsg}
                </div>
              )}
              <button type="submit" className="oracle-btn oracle-btn-gold">
                เข้าสู่หอศิลาเสี่ยงทาย →
              </button>
            </form>
          </LuxuryPanel>
        )}

        {stage === 'story' && profile && chapter === 1 && (
          <LuxuryPanel key="ch-1" extraClass={`oracle-enter-${navDir}`}>
            <div className="oracle-center-flex">
              <div className="oracle-welcome-pill">
                {profile.emp.name} • {profile.emp.department}
              </div>
            </div>
            <p className="oracle-eyebrow">Chapter I • Your Journey</p>
            <h1 className="oracle-title">การเดินทางตลอดปี 2026</h1>
            <p className="oracle-subtitle">
              ทุกงวดที่คุณแวะเข้ามาฝากตัวเลขไว้บนศิลา ถูกจารึกไว้เป็นเรื่องราวเฉพาะตัวแล้ว
            </p>

            <div className="oracle-hero-metric">
              <div className="oracle-hero-num">{countUpVal}</div>
              <div className="oracle-hero-unit">
                งวดที่ร่วมสนุก จากทั้งหมด {profile.totalDrawsInYear} งวดในปี 2026
              </div>
            </div>

            <div className="oracle-stat-grid-3 oracle-stagger">
              <div className="oracle-stat-card">
                <div className="oracle-stat-label">อัตราการเข้าร่วม</div>
                <div className="oracle-stat-val teal">{profile.participationPct}%</div>
                <div className="oracle-stat-sub">ความสม่ำเสมอตลอดปี</div>
              </div>
              <div className="oracle-stat-card">
                <div className="oracle-stat-label">เลขที่ตรงหรือใกล้ผล</div>
                <div className="oracle-stat-val">{profile.hasDrawResults ? profile.matchedCount : '—'}</div>
                <div className="oracle-stat-sub">
                  {profile.hasDrawResults
                    ? `ตรงเป๊ะ ${profile.exactCount} • ใกล้เคียง ${profile.closeCount}`
                    : 'รอผลรางวัลที่ผูกกับ Archive'}
                </div>
              </div>
              <div className="oracle-stat-card">
                <div className="oracle-stat-label">ช่วงเวลาที่ลงเลขบ่อย</div>
                <div className="oracle-stat-val" style={{ fontSize: '1.1rem', paddingTop: '6px' }}>
                  {profile.ritual.range}
                </div>
                <div className="oracle-stat-sub">จังหวะประจำของคุณ</div>
              </div>
            </div>

            <div className="oracle-ritual-banner">
              <span>ช่วงเวลาเสี่ยงทายประจำ:</span>
              <strong>
                {profile.ritual.label} ({profile.ritual.range})
              </strong>
            </div>
          </LuxuryPanel>
        )}

        {stage === 'story' && profile && chapter === 2 && (
          <LuxuryPanel key="ch-2" extraClass={`oracle-enter-${navDir}`}>
            <p className="oracle-eyebrow">Chapter II • Signature Number</p>
            <h1 className="oracle-title">
              {profile.hasRepeats ? 'เลขคู่บุญประจำปีของคุณ' : 'สไตล์การเลือกเลขของคุณ'}
            </h1>
            <p className="oracle-subtitle">
              {profile.hasRepeats
                ? 'ตัวเลขที่ถูกสลักลงบนศิลาซ้ำบ่อยที่สุด และร่องรอยสไตล์การเลือกเลขจากประวัติจริง'
                : `ตลอด ${profile.totalRounds} งวด คุณไม่เคยเลือกเลขซ้ำกันเลยแม้แต่ครั้งเดียว — นี่คือบันทึกตัวตนสายเปลี่ยนเลขทุกงวดของคุณ`}
            </p>

            <div className="oracle-stone-stage">
              <div className="oracle-stone-orbit">
                <div className="oracle-orbit-ring" aria-hidden="true" />
                <div className="oracle-orbit-ring-inner" aria-hidden="true" />
                <div className="oracle-stone-badge">
                  <span className="oracle-stone-num">
                    {profile.hasRepeats ? profile.signature.num : profile.latestPick}
                  </span>
                </div>
              </div>
              {!profile.hasRepeats && (
                <div className="oracle-norepeat-pill">
                  ไม่มีเลขที่เลือกซ้ำเลย • เปลี่ยนเลขใหม่ 100%
                </div>
              )}
              <div className="oracle-stone-caption">
                {profile.hasRepeats ? (
                  <>
                    เลือกซ้ำทั้งหมด <strong>{profile.signature.count} งวด</strong> ตลอดปี 2026
                  </>
                ) : (
                  <>
                    เลขงวดล่าสุดคือ <strong>{profile.latestPick}</strong> • ทุกเลขที่เลือกตลอด{' '}
                    {profile.totalRounds} งวดใช้เพียงครั้งเดียว (ไม่ซ้ำ)
                  </>
                )}
              </div>
            </div>

            <div className="oracle-top4-grid oracle-stagger">
              {profile.top4.map((item, idx) => (
                <div key={item.num} className="oracle-top4-item">
                  <div className="oracle-top4-rank">
                    {profile.hasRepeats ? `อันดับ #${idx + 1}` : `เลขที่เลือก`}
                  </div>
                  <div className="oracle-top4-num">{item.num}</div>
                  <div className="oracle-top4-count">
                    {item.count > 1 ? `เลือกซ้ำ ${item.count} ครั้ง` : 'เลือก 1 ครั้ง (ไม่ซ้ำ)'}
                  </div>
                </div>
              ))}
            </div>

            <div className="oracle-stat-grid-3 oracle-stagger">
              <div className="oracle-stat-card">
                <div className="oracle-stat-label">จำนวนเลขไม่ซ้ำ</div>
                <div className="oracle-stat-val">{profile.uniqueCount}</div>
                <div className="oracle-stat-sub">ความหลากหลาย {profile.uniqueRatio}%</div>
              </div>
              <div className="oracle-stat-card">
                <div className="oracle-stat-label">จำนวนเลขเบิ้ล (00–99)</div>
                <div className="oracle-stat-val teal">{profile.doublesCount}</div>
                <div className="oracle-stat-sub">ครั้งที่เลือกเลขคู่เหมือน</div>
              </div>
              <div className="oracle-stat-card">
                <div className="oracle-stat-label">ช่วงตัวเลขที่ชอบ</div>
                <div className="oracle-stat-val" style={{ fontSize: '1.1rem', paddingTop: '6px' }}>
                  {profile.highCount >= profile.lowCount ? 'เลขสูง (50–99)' : 'เลขต่ำ (00–49)'}
                </div>
                <div className="oracle-stat-sub">
                  ต่ำกว่า 50: {profile.lowCount} • 50+: {profile.highCount}
                </div>
              </div>
            </div>

            <div className="oracle-ratio-wrap">
              <div className="oracle-ratio-labels">
                <span style={{ color: '#ffd475' }}>
                  เลขคู่ {profile.evenPct}% ({profile.evenCount} งวด)
                </span>
                <span style={{ color: '#99ecff' }}>
                  เลขคี่ {profile.oddPct}% ({profile.oddCount} งวด)
                </span>
              </div>
              <div className="oracle-ratio-track">
                <div className="oracle-ratio-even" style={{ width: `${profile.evenPct}%` }} />
              </div>
            </div>
          </LuxuryPanel>
        )}

        {stage === 'story' && profile && chapter === 3 && (
          <LuxuryPanel key="ch-3" extraClass={`oracle-enter-${navDir}`}>
            <p className="oracle-eyebrow">Chapter III • Luck Moments</p>
            <h1 className="oracle-title">โมเมนต์ลุ้นระทึกแห่งปี</h1>
            <p className="oracle-subtitle">
              {profile.hasDrawResults
                ? 'สรุปผลเลขที่ตรวจสอบได้จาก Archive ที่ยืนยันแล้ว ทั้งตรงเป๊ะ เฉียด สลับหลัก และถูก 1 หลัก'
                : 'บันทึกทุกงวดที่คุณเลือกไว้ตลอดปี 2026 พร้อมให้ย้อนดูทุกจังหวะสำคัญ'}
            </p>

            <div className="oracle-stat-grid-4 oracle-stagger">
              <div className="oracle-stat-card">
                <div className="oracle-stat-label">ตรงเป๊ะ (Exact)</div>
                <div className="oracle-stat-val teal">{profile.exactCount}</div>
                <div className="oracle-stat-sub">งวดที่แม่นจับวาง</div>
              </div>
              <div className="oracle-stat-card">
                <div className="oracle-stat-label">เฉียด 1 แต้ม (Near ±1)</div>
                <div className="oracle-stat-val">{profile.nearCount}</div>
                <div className="oracle-stat-sub">อีกนิดเดียวก็เข้าเป้า</div>
              </div>
              <div className="oracle-stat-card">
                <div className="oracle-stat-label">สลับหลัก (Swapped)</div>
                <div className="oracle-stat-val" style={{ color: '#e9d5ff' }}>
                  {profile.swappedCount}
                </div>
                <div className="oracle-stat-sub">ตัวเลขมาครบแค่สลับฝั่ง</div>
              </div>
              <div className="oracle-stat-card">
                <div className="oracle-stat-label">ถูก 1 หลัก</div>
                <div className="oracle-stat-val">{profile.oneDigitCount}</div>
                <div className="oracle-stat-sub">หลักสิบหรือหลักหน่วยตรงตำแหน่งเดียว</div>
              </div>
            </div>

            <div style={{ fontSize: '0.86rem', color: '#ffd475', fontWeight: 600, marginTop: '14px' }}>
              {profile.highlights.length > 0 ? 'ไฮไลต์งวดที่น่าจดจำ' : 'ประวัติการเลือกเลขล่าสุด'}
            </div>
            <div className="oracle-moment-list oracle-stagger">
              {(profile.highlights.length > 0
                ? profile.highlights
                : [...profile.history].reverse().slice(0, 3)
              ).map((h) => (
                <div key={h.drawId} className="oracle-moment-item">
                  <div>
                    <span className="oracle-moment-date">
                      {h.dateKind === 'draw' ? `งวด #${h.drawId} • ${h.date}` : `Archive #${h.drawId} • บันทึก ${h.date}`} • เวลาเลือก {h.time} น.
                    </span>
                    <span className="oracle-moment-nums">
                      เลือก <strong>{h.pick}</strong>
                      {h.winning ? (
                        <>
                          {' '}
                          | เลขที่ออก <strong>{h.winning}</strong>
                        </>
                      ) : null}
                    </span>
                  </div>
                  {h.dateKind === 'archive' && h.drawResultStatus !== 'linked' ? (
                    <span className="oracle-history-unlinked">ยังไม่ผูกผลรางวัล</span>
                  ) : h.dateKind === 'current' ? (
                    <span className="oracle-history-unlinked">รอปิดงวด</span>
                  ) : (
                    <ResultBadge result={h.result} />
                  )}
                </div>
              ))}
            </div>

            <div className="oracle-center-flex">
              <button
                type="button"
                className="oracle-btn oracle-btn-ghost"
                onClick={() => {
                  setHistoryFilter('all');
                  setHistoryOpen(true);
                }}
              >
                ดูประวัติครบทุกงวด ({profile.totalRounds} งวด)
              </button>
            </div>
          </LuxuryPanel>
        )}

        {stage === 'story' && profile && chapter === 4 && (
          <LuxuryPanel key="ch-4" extraClass={`oracle-enter-${navDir}`}>
            <p className="oracle-eyebrow">Chapter IV • Player DNA</p>
            <h1 className="oracle-title">ถอดรหัส DNA สายเสี่ยงทาย</h1>
            <p className="oracle-subtitle">
              วิเคราะห์ 4 แกนบุคลิกจากพฤติกรรมจริงตลอดปี เพื่อผนึกเป็นไพ่ศิลาประจำชะตาของคุณ
            </p>

            <div className="oracle-dna-grid oracle-stagger">
              {[
                {
                  title: 'LOYALTY',
                  score: profile.dna.loyalty,
                  desc: profile.hasRepeats
                    ? `ความผูกพันกับเลขคู่บุญ "${profile.signature.num}" (${profile.signature.count} งวด)`
                    : 'ไม่ยึดติดเลขซ้ำ (เลือกเลขใหม่ทุกงวด 100%)',
                },
                {
                  title: 'WILD & FREE',
                  score: profile.dna.wild,
                  desc: `ความอิสระในการเปลี่ยนเลขใหม่ (${profile.uniqueCount} เลขไม่ซ้ำ)`,
                },
                {
                  title: 'PARTICIPATION',
                  score: profile.dna.consistency,
                  desc: `เข้าร่วม ${profile.totalRounds} จาก ${profile.totalDrawsInYear} งวด (${profile.participationPct}%)`,
                },
                {
                  title: 'LUCK ENERGY',
                  score: profile.dna.luck,
                  desc: profile.hasDrawResults
                    ? `ตรงเป๊ะ ${profile.exactCount} • เฉียด ${profile.nearCount} • สลับหลัก ${profile.swappedCount} • ถูก 1 หลัก ${profile.oneDigitCount}`
                    : `พลังสะสมจาก ${profile.totalRounds} งวด และเลขเบิ้ล ${profile.doublesCount} ครั้ง`,
                },
              ].map((ax) => (
                <div key={ax.title} className="oracle-dna-card">
                  <div className="oracle-dna-head">
                    <span className="oracle-dna-title">{ax.title}</span>
                    <span className="oracle-dna-score">{ax.score}/100</span>
                  </div>
                  <div className="oracle-dna-track">
                    <div className="oracle-dna-fill" style={{ width: `${ax.score}%` }} />
                  </div>
                  <p className="oracle-dna-desc">{ax.desc}</p>
                </div>
              ))}
            </div>

            <div className="oracle-dna-summary">
              <strong>สัญญาณพฤติกรรมเด่น:</strong> คุณคือ{' '}
              <strong>{profile.ritual.label}</strong> ({profile.ritual.range}) ที่มักเลือกเลข
              {profile.evenPct >= 50 ? 'คู่' : 'คี่'}เป็นหลัก ({Math.max(profile.evenPct, profile.oddPct)}%)
              — ศิลาได้ถอดรหัสพลังงานของคุณครบสมบูรณ์แล้ว พร้อมเข้าสู่พิธีเปิดไพ่ในบทถัดไป
            </div>
          </LuxuryPanel>
        )}

        {stage === 'story' && profile && chapter === 5 && (
          <LuxuryPanel key="ch-5" extraClass={`oracle-enter-${navDir}`}>
            <p className="oracle-eyebrow">Chapter V • Reveal Ceremony</p>
            <h1 className="oracle-title">พิธีเปิดไพ่ศิลาประจำปี 2026</h1>
            <p className="oracle-subtitle">
              ไพ่ใบนี้ถูกผนึกไว้เฉพาะพฤติกรรมของคุณตลอดปีเพียงใบเดียวเท่านั้น
            </p>

            <div className="oracle-ceremony-stage">
              <canvas ref={burstCanvasRef} className="oracle-burst-canvas" aria-hidden="true" />

              <div
                className="oracle-flip-scene"
                role="button"
                tabIndex={0}
                aria-label="แตะเพื่อเปิดไพ่ศิลา"
                onClick={handleRevealCard}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleRevealCard();
                  }
                }}
              >
                <div className={`oracle-flip-card ${cardRevealed ? 'flipped' : ''}`}>
                  <div className="oracle-tarot-face oracle-tarot-back">
                    <svg width="176" height="236" viewBox="0 0 180 240" fill="none">
                      <rect x="8" y="8" width="164" height="224" rx="12" stroke="#ffd475" strokeWidth="1.2" opacity="0.7" />
                      <circle cx="90" cy="120" r="64" stroke="#ffd475" strokeWidth="1.2" />
                      <circle cx="90" cy="120" r="46" stroke="#99ecff" strokeWidth="1" strokeDasharray="3 5" />
                      <polygon points="90,56 144,152 36,152" stroke="#ffd475" strokeWidth="1.1" opacity="0.75" />
                      <polygon points="90,184 36,88 144,88" stroke="#99ecff" strokeWidth="1" opacity="0.65" />
                      <path d="M90 96L96 114L114 120L96 126L90 144L84 126L66 120L84 114L90 96Z" fill="#fff6d6" />
                    </svg>
                    <div
                      style={{
                        fontFamily: 'var(--font-mystic)',
                        fontSize: '0.75rem',
                        letterSpacing: '0.2em',
                        color: '#ffd475',
                        marginTop: '6px',
                      }}
                    >
                      THE STONE ORACLE
                    </div>
                  </div>

                  <div className="oracle-tarot-face oracle-tarot-front">
                    <TarotFrontCard profile={profile} />
                  </div>
                </div>
              </div>

              <div className="oracle-tap-hint">
                {cardRevealed ? (
                  <>
                    ไพ่ของคุณคือ{' '}
                    <strong>
                      {profile.personalTitle}
                    </strong>{' '}
                    — กด &quot;ไปต่อ&quot; เพื่ออ่านคำทำนายเต็ม
                  </>
                ) : (
                  'แตะที่หลังไพ่เพื่อพลิกเปิดคำทำนาย'
                )}
              </div>
            </div>
          </LuxuryPanel>
        )}

        {stage === 'story' && profile && chapter === 6 && (
          <LuxuryPanel key="ch-6" extraClass={`oracle-enter-${navDir}`}>
            <p className="oracle-eyebrow">Chapter VI • Grand Finale</p>
            <h1 className="oracle-title oracle-personal-title">{profile.personalTitle}</h1>
            <p className="oracle-subtitle" style={{ marginBottom: '12px' }}>
              คำอ่านบุคลิกจากรูปแบบตัวเลข • {profile.archetype.element}
            </p>
            <div className="oracle-center-flex" style={{ marginBottom: '20px' }}>
              <div className="oracle-lucky-pill">
                <span>เลขเสริมชะตาเชิงสัญลักษณ์ปี 2570:</span>
                <strong>{profile.luckyNumber2570}</strong>
              </div>
            </div>

            <div className="oracle-finale-grid">
              <div className="oracle-tilt-wrap">
                <div
                  ref={tiltCardRef}
                  className="oracle-tilt-card"
                  onMouseMove={handleCardMouseMove}
                  onMouseLeave={handleCardMouseLeave}
                >
                  <TarotFrontCard profile={profile} />
                  <div className="oracle-holo-sheen" aria-hidden="true" />
                </div>
                <span style={{ fontSize: '0.75rem', color: '#c5bce6', marginTop: '10px' }}>
                  ขยับเมาส์บนการ์ดเพื่อชมแสงฟอยล์ 3 มิติ
                </span>
              </div>

              <div className="oracle-stagger">
                <section className="oracle-prophecy-block oracle-reading-evidence">
                  <div className="oracle-reading-heading">
                    <span aria-hidden="true">✧</span>
                    <div>
                      <h2 className="oracle-block-heading">ทำไมคุณจึงได้ฉายานี้</h2>
                      <p>โหราจารย์อ่านจากเลขที่คุณชอบเลือกซ้ำและรูปแบบที่คุณมักเลือก</p>
                    </div>
                  </div>
                  <div className="oracle-block-text oracle-prophecy-copy">
                    {Array.isArray(profile.prophecyParagraphs) && profile.prophecyParagraphs.length > 0
                      ? profile.prophecyParagraphs.map((paragraph, index) => (
                        <p key={`prophecy-${index}`}>{paragraph}</p>
                      ))
                      : <p>{profile.prophecyText}</p>}
                  </div>
                  <div className="oracle-reading-facts">
                    <span>เลือกเลข {profile.totalRounds} งวด</span>
                    <span>{profile.behaviorTagline}</span>
                    <span>จุดเด่น: {profile.behaviorStrength}</span>
                  </div>
                </section>

                <section className="oracle-forecast-block oracle-fortune-overview">
                  <p className="oracle-fortune-kicker">THE STONE ORACLE · YEAR 2570</p>
                  <h2 className="oracle-block-heading">คำพยากรณ์ดวงชะตาปี 2570</h2>
                  <div className="oracle-block-text oracle-forecast-intro">
                    {Array.isArray(profile.forecastOverviewParagraphs) && profile.forecastOverviewParagraphs.length > 0
                      ? profile.forecastOverviewParagraphs.map((paragraph, index) => (
                        <p key={`forecast-intro-${index}`}>{paragraph}</p>
                      ))
                      : <p>{profile.forecastOverview || profile.forecastText || 'คำพยากรณ์ประจำปีของคุณกำลังเตรียมพร้อม'}</p>}
                  </div>
                  <div className="oracle-fortune-grid">
                    {Array.isArray(profile.forecastSections) && profile.forecastSections.length > 0 ? profile.forecastSections.map((section) => (
                      <article className={`oracle-fortune-card oracle-fortune-${section.key}`} key={section.key}>
                        <div className="oracle-fortune-card-head">
                          <span aria-hidden="true">{section.icon}</span>
                          <h3>{section.title}</h3>
                        </div>
                        {section.key === 'love' && Array.isArray(section.cases) ? (
                          <div className="oracle-love-cases">
                            {section.cases.map((caseReading) => (
                              <article className={`oracle-love-case oracle-love-${caseReading.key}`} key={caseReading.key}>
                                <h4>{caseReading.label}</h4>
                                <p className="oracle-fortune-omen">{caseReading.omen}</p>
                                <p className="oracle-fortune-advice">{caseReading.advice}</p>
                              </article>
                            ))}
                          </div>
                        ) : (
                          <>
                            <p className="oracle-fortune-omen">{section.omen}</p>
                            <p className="oracle-fortune-advice">{section.advice}</p>
                          </>
                        )}
                      </article>
                    )) : (
                      <p className="oracle-fortune-advice">คำพยากรณ์รายด้านยังไม่พร้อมแสดงในข้อมูลชุดนี้ กรุณากลับมาเปิดใหม่อีกครั้ง</p>
                    )}
                  </div>
                  <div className="oracle-fortune-lucky">
                    <span>เลขเสริมชะตาปี 2570</span>
                    <strong>{profile.luckyNumber2570}</strong>
                  </div>
                </section>

                <div className="oracle-export-box">
                  <div className="oracle-export-row">
                    <span style={{ fontSize: '0.84rem', color: '#ffd475', fontWeight: 600 }}>
                      เลือกขนาดการ์ดสำหรับบันทึก (.PNG)
                    </span>
                    <div className="oracle-size-pills">
                      <button
                        type="button"
                        className={`oracle-size-pill ${exportMode === 'story' ? 'active' : ''}`}
                        onClick={() => setExportMode('story')}
                      >
                        Story 9:16
                      </button>
                      <button
                        type="button"
                        className={`oracle-size-pill ${exportMode === 'card' ? 'active' : ''}`}
                        onClick={() => setExportMode('card')}
                      >
                        Card 3:4
                      </button>
                    </div>
                  </div>
                  <div className="oracle-finale-actions">
                    <button
                      type="button"
                      className="oracle-btn oracle-btn-gold"
                      onClick={() => {
                        soundFX.chime();
                        exportTarotPNG(profile, exportMode);
                      }}
                    >
                      บันทึกการ์ด .PNG
                    </button>
                    <button
                      type="button"
                      className="oracle-btn oracle-btn-teal"
                      onClick={() => {
                        setHistoryFilter('all');
                        setHistoryOpen(true);
                      }}
                    >
                      ดูประวัติย้อนหลัง
                    </button>
                    <button
                      type="button"
                      className="oracle-btn oracle-btn-ghost"
                      onClick={handleLogout}
                    >
                      ตรวจรหัสอื่น
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </LuxuryPanel>
        )}
      </div>

      {/* Story Navigation */}
      {stage === 'story' && (
        <div className="oracle-story-nav">
          <button
            type="button"
            className="oracle-btn oracle-btn-ghost"
            style={{ visibility: chapter === 1 ? 'hidden' : 'visible' }}
            onClick={() => goChapter(chapter - 1)}
          >
            ← ย้อนกลับ
          </button>
          <span className="oracle-swipe-hint">
            ปัดซ้าย–ขวา หรือใช้ปุ่มลูกศร ← → เพื่อเปลี่ยนหน้า
          </span>
          <button
            type="button"
            className="oracle-btn oracle-btn-gold"
            style={{ visibility: chapter === 6 ? 'hidden' : 'visible' }}
            onClick={() => goChapter(chapter + 1)}
          >
            ไปต่อ →
          </button>
        </div>
      )}

      {/* History Modal */}
      {historyOpen && profile && (
        <div
          className="oracle-modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setHistoryOpen(false);
          }}
        >
          <div className="oracle-modal-card" role="dialog" aria-modal="true" aria-label="ประวัติการเลือกเลข">
            <div className="oracle-modal-head">
              <div>
                <h3 style={{ margin: 0, color: '#fff6d6', fontSize: '1.05rem' }}>
                  ประวัติการเลือกเลข ({profile.emp.id})
                </h3>
                <span style={{ fontSize: '0.78rem', color: '#c5bce6' }}>
                  แสดง {filteredHistory.length} จาก {profile.history.length} งวด
                </span>
              </div>
              <button
                type="button"
                className="oracle-pill-btn"
                onClick={() => setHistoryOpen(false)}
              >
                ✕ ปิด
              </button>
            </div>
            <div className="oracle-modal-body">
              <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
                <button
                  type="button"
                  className={`oracle-size-pill ${historyFilter === 'all' ? 'active' : ''}`}
                  onClick={() => setHistoryFilter('all')}
                >
                  ทั้งหมด
                </button>
                <button
                  type="button"
                  className={`oracle-size-pill ${historyFilter === 'hits' ? 'active' : ''}`}
                  onClick={() => setHistoryFilter('hits')}
                >
                  เฉพาะผลตรง/ใกล้เคียง
                </button>
              </div>

              {filteredHistory.length === 0 ? (
                <p style={{ textAlign: 'center', color: '#c5bce6', padding: '20px 0' }}>
                  ยังไม่มีรายการที่ตรงกับตัวกรองนี้
                </p>
              ) : (
                <table className="oracle-table">
                  <thead>
                    <tr>
                      <th>งวด / วันที่บันทึก</th>
                      <th>เวลาลงเลข</th>
                      <th>เลขที่เลือก</th>
                      <th>เลขที่ออก</th>
                      <th>ผลลัพธ์</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredHistory.map((h) => (
                      <tr key={h.drawId}>
                        <td>
                          {h.dateKind === 'draw' ? (
                            <span>งวด #{h.drawId} • ออกรางวัล {h.date}</span>
                          ) : h.dateKind === 'archive' ? (
                            <span className="oracle-history-archive-date">
                              Archive #{h.drawId} • บันทึก {h.date}
                              <small>วันที่เก็บข้อมูล ไม่ใช่วันออกรางวัล</small>
                            </span>
                          ) : (
                            <span>รอบปัจจุบัน • {h.date}</span>
                          )}
                        </td>
                        <td>{h.time} น.</td>
                        <td className="oracle-num-cell">{h.pick}</td>
                        <td className="oracle-num-cell" style={{ color: '#99ecff' }}>
                          {h.winning || '—'}
                        </td>
                        <td>
                          {h.dateKind === 'archive' && h.drawResultStatus !== 'linked' ? (
                            <span className="oracle-history-unlinked">ยังไม่ผูกผลรางวัล</span>
                          ) : h.dateKind === 'current' ? (
                            <span className="oracle-history-unlinked">รอปิดงวด</span>
                          ) : (
                            <ResultBadge result={h.result} />
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
