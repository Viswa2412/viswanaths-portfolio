// @ts-nocheck
import React, {
  useState,
  useEffect,
  useMemo,
  useRef,
  useCallback,
} from 'react';
import {
  User,
  Tv,
  HeartHandshake,
  BookOpen,
  Sparkles,
  MapPin,
  Mail,
  Linkedin,
  ExternalLink,
  RefreshCw,
  Lock,
  Palette,
  Cloud,
  CheckCircle2,
  AlertCircle,
  Plus,
  Edit3,
  Trash2,
  X,
  Search,
  Bookmark,
  ThumbsUp,
  Play,
  Clock,
  LogOut,
  Upload,
  Copy,
  ShieldCheck,
  Briefcase,
  ChevronRight,
} from 'lucide-react';

// ============================================================================
// CONFIGURATION & CONSTANTS
// ============================================================================
const LIVE_APPS_SCRIPT_URL =
  'https://script.google.com/macros/s/AKfycbxJumiGbyOBzyY_-1nG9u_0vl_ALmflCsB8co8yLMphlCsNjwHKehJ_E7By66tON1s/exec';
const CUSTOM_DOMAIN_URL = 'https://www.viswanaths.in';
const DEFAULT_YT_CHANNEL_ID = '';
const STORAGE_CACHE_KEY = 'viswanath_portfolio_cache_v3';
const STORAGE_SESSION_KEY = 'viswanath_owner_session_v3';

function normalizeAppsScriptUrl(rawUrl) {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return '';
  return trimmed.replace(/\/macros\/u\/\d+\/s\//i, '/macros/s/');
}

function isLightHexColor(hex) {
  if (!hex || typeof hex !== 'string') return true;
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return true;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if ([r, g, b].some(Number.isNaN)) return true;
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.58;
}

function copyTextSafely(text) {
  return new Promise((resolve) => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard
          .writeText(text)
          .then(() => resolve(true))
          .catch(() => resolve(fallbackExecCopy(text)));
        return;
      }
    } catch {}
    resolve(fallbackExecCopy(text));
  });
}

function fallbackExecCopy(text) {
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-9999px';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return Boolean(ok);
  } catch {
    return false;
  }
}

// ============================================================================
// THEMES & PAGE-SCOPED COLOR IDENTITIES
// ============================================================================
const THEME_PRESETS = {
  skyCloud: {
    name: 'Cloud & Sky (Profile) + Distinct Page Themes',
    pageBg: '#eaf6ff',
    cardBg: '#ffffff',
    navBg: '#f7fcff',
    textColor: '#0c2340',
    mutedTextColor: '#476788',
    borderColor: '#c5e4fd',
    tabs: {
      home: { accent: '#0284c7', bgOverride: '#eaf6ff', useCustomBg: true },
      stories: { accent: '#4f46e5', bgOverride: '#f8fafc', useCustomBg: true },
      youtube: { accent: '#ff0033', bgOverride: '#0f0f0f', useCustomBg: true },
      impact: { accent: '#0f766e', bgOverride: '#f6f5f0', useCustomBg: true },
    },
  },
};

const PAGE_THEME_STYLES = {
  home: {
    label: 'Cloud & Sky (Day/Night Auto)',
    dayPageBg: '#eaf6ff',
    nightPageBg: '#050b18',
    dayCardBg: '#ffffff',
    nightCardBg: '#0c192e',
    dayNavBg: '#f7fcff',
    nightNavBg: '#071124',
    dayText: '#0c2340',
    nightText: '#f0f9ff',
    dayMuted: '#476788',
    nightMuted: '#93c5fd',
    dayBorder: '#c5e4fd',
    nightBorder: '#1e3a5f',
    accent: '#0284c7',
  },
  stories: {
    label: 'Editorial Journal',
    pageBg: '#f8fafc',
    cardBg: '#ffffff',
    navBg: '#ffffff',
    text: '#0f172a',
    muted: '#64748b',
    border: '#e2e8f0',
    accent: '#4f46e5',
  },
  youtube: {
    label: 'YouTube Studio Dark',
    pageBg: '#0f0f0f',
    cardBg: '#181818',
    navBg: '#0f0f0f',
    text: '#f1f1f1',
    muted: '#aaaaaa',
    border: '#272727',
    accent: '#ff0033',
  },
  impact: {
    label: 'Civic & Community Warmth',
    pageBg: '#f6f5f0',
    cardBg: '#ffffff',
    navBg: '#fcfbf8',
    text: '#1c2524',
    muted: '#576563',
    border: '#dfd9cc',
    accent: '#0f766e',
  },
};

function getVisitorDaylightState(dateObj = new Date()) {
  const hour = dateObj.getHours();
  const isDaytime = hour >= 6 && hour < 18;
  let tzName = 'Local Time';
  try {
    tzName = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Local Time';
  } catch {}
  return {
    isDaytime,
    phaseLabel: isDaytime ? 'Daytime Sky' : 'Night Sky',
    timeString: dateObj.toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    }),
    tzName,
  };
}

// ============================================================================
// DEFAULT PORTFOLIO DATA (CONCISE PROFILE + LINKEDIN POINTER)
// ============================================================================
const DEFAULT_PORTFOLIO_DATA = {
  theme: THEME_PRESETS.skyCloud,
  profile: {
    name: 'Viswanath S',
    roleBadge: 'INCOSE ASEP • Mission Champion',
    tagline: 'Systems Engineering Leader — UAV & Defence Platforms',
    location: 'Bengaluru, India',
    email: 'viswanath12495@gmail.com',
    phone: '+91 6371487145',
    linkedinUrl: 'https://www.linkedin.com/in/viswanaths2412',
    resumeUrl: '',
    avatarUrl: '',
    avatarInitials: 'VS',
    bio: '6+ years leading UAV systems lifecycles, IV&V, and reliability from concept to deployment. Full career history, roles, and credentials are on LinkedIn.',
    quickStats: [
      {
        id: 'stat-1',
        label: 'UAV Experience',
        value: '6+ Yrs',
        targetTab: 'home',
      },
      {
        id: 'stat-2',
        label: 'Certification',
        value: 'INCOSE ASEP',
        targetTab: 'home',
      },
      {
        id: 'stat-3',
        label: 'Recognition',
        value: 'Mission Champion',
        targetTab: 'home',
      },
      {
        id: 'stat-4',
        label: 'Field Vlogs',
        value: 'Live Sync',
        targetTab: 'youtube',
      },
    ],
    roles: [
      {
        id: 'work',
        title: 'Systems Engineering',
        subtitle: 'UAV & Defence Platforms',
        summary:
          'Concept-to-deployment systems engineering, traceability, and IV&V. Open LinkedIn for the full experience breakdown.',
        highlights: [
          'INCOSE / ISO 15288 lifecycle & MBSE (Capella)',
          'JSS/MIL & IP54–IP67 qualification campaigns',
        ],
        ctaPage: 'stories',
      },
      {
        id: 'creator',
        title: 'Vlogs & Field Notes',
        subtitle: 'Auto-Refreshed YouTube',
        summary:
          'Short engineering reflections, test-range logs, and essays—with the newest upload always pinned on top.',
        highlights: [
          'Chronological auto-refresh feed',
          'Searchable blogs & field dispatches',
        ],
        ctaPage: 'youtube',
      },
      {
        id: 'impact',
        title: 'Volunteering & Outreach',
        subtitle: 'Community & Mentorship',
        summary:
          'Supporting STEM mentorship, local drives, and collaborative community initiatives.',
        highlights: ['Hands-on volunteer hours', 'Open community connections'],
        ctaPage: 'impact',
      },
    ],
  },
  youtube: {
    channelId: DEFAULT_YT_CHANNEL_ID,
    channelHandle: '@viswanaths',
    refreshIntervalSec: 300,
    apiKey: '',
    fallbackVideos: [
      {
        id: 'sample-1',
        title: 'UAV Verification & Test-Range Field Notes (Sample)',
        publishedAt: '2026-12-15T10:00:00Z',
        duration: '08:42',
        views: '1.4K',
        description:
          'Connect your YouTube Channel ID in Owner → YouTube Sync to auto-refresh your newest upload on top.',
      },
      {
        id: 'sample-2',
        title: 'Requirements Traceability Without the Clutter (Sample)',
        publishedAt: '2026-11-02T14:30:00Z',
        duration: '11:15',
        views: '980',
        description:
          'Practical notes on keeping verification matrices clean across multi-team programs.',
      },
    ],
  },
  posts: [
    {
      id: 'post-1',
      title: 'Why Good Verification Starts Before Hardware Arrives',
      type: 'Blog',
      category: 'Systems Engineering',
      date: 'Dec 2026',
      readTime: '4 min read',
      summary:
        'Notes on turning ambiguous mission requirements into testable acceptance criteria early.',
      body: 'Ambiguity compounds late in integration. Writing clear verification exit criteria alongside requirements keeps hardware, firmware, and test teams aligned before bench bring-up begins.',
      likes: 28,
    },
    {
      id: 'post-2',
      title: 'Packing a Lightweight Field-Test Kit',
      type: 'Vlog',
      category: 'Field Notes',
      date: 'Nov 2026',
      readTime: '6 min watch',
      summary:
        'Checklist habits for outdoor telemetry checks, spares, and weather readiness.',
      body: 'A calm test day starts the evening before: labeled harnesses, verified checklists, and clear abort thresholds.',
      likes: 19,
    },
  ],
  initiatives: [
    {
      id: 'imp-1',
      title: 'Aerospace & STEM Career Office Hours',
      cause: 'Mentorship',
      location: 'Bengaluru / Remote',
      hours: 64,
      volunteers: 18,
      status: 'Active',
      summary:
        'Guiding early-career engineers on fundamentals, portfolios, and structured problem-solving.',
      impact: '35+ students mentored across cohort sessions.',
    },
    {
      id: 'imp-2',
      title: 'Neighborhood Clean-Air & Tree Drive',
      cause: 'Environment',
      location: 'South Bengaluru',
      hours: 42,
      volunteers: 30,
      status: 'Ongoing',
      summary:
        'Weekend sapling care and public-space cleanup coordinated with resident volunteers.',
      impact: '220+ native saplings tracked through first monsoon.',
    },
  ],
};

// ============================================================================
// JSONP / FETCH HELPER FOR GOOGLE APPS SCRIPT
// ============================================================================
function callAppsScriptJsonp(baseUrl, params = {}, timeoutMs = 12000) {
  return new Promise((resolve, reject) => {
    const cleanUrl = normalizeAppsScriptUrl(baseUrl);
    if (!cleanUrl) {
      reject(new Error('Apps Script Web App URL is empty.'));
      return;
    }
    const cbName =
      '__viswanath_jsonp_' +
      Date.now() +
      '_' +
      Math.floor(Math.random() * 10000);
    const urlObj = new URL(cleanUrl);
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null) urlObj.searchParams.set(k, String(v));
    });
    urlObj.searchParams.set('callback', cbName);

    let finished = false;
    const script = document.createElement('script');
    const timer = setTimeout(() => {
      if (finished) return;
      finished = true;
      cleanup();
      reject(new Error('Request timed out contacting Google Apps Script.'));
    }, timeoutMs);

    function cleanup() {
      clearTimeout(timer);
      try {
        delete window[cbName];
      } catch {
        window[cbName] = undefined;
      }
      if (script.parentNode) script.parentNode.removeChild(script);
    }

    window[cbName] = (data) => {
      if (finished) return;
      finished = true;
      cleanup();
      resolve(data);
    };

    script.onerror = () => {
      if (finished) return;
      finished = true;
      cleanup();
      reject(
        new Error(
          'Failed to reach Apps Script endpoint. Check Web App access is Anyone.'
        )
      );
    };

    script.src = urlObj.toString();
    document.body.appendChild(script);
  });
}

async function callAppsScriptPost(baseUrl, payload) {
  const cleanUrl = normalizeAppsScriptUrl(baseUrl);
  if (!cleanUrl) throw new Error('Apps Script Web App URL is empty.');

  if (payload.action === 'requestOtp') {
    return callAppsScriptJsonp(cleanUrl, { action: 'requestOtp' });
  }
  if (payload.action === 'verifyOtp') {
    return callAppsScriptJsonp(cleanUrl, {
      action: 'verifyOtp',
      otp: payload.otp,
    });
  }

  const res = await fetch(cleanUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(payload),
  });
  return res.json();
}

// ============================================================================
// PROGRESSIVE SECTION COMPONENT
// ============================================================================
function ProgressiveSection({
  delayMs = 0,
  skeletonHeight = 'h-40',
  cardBg,
  borderColor,
  accentColor,
  label = 'Loading section...',
  onReady,
  children,
}) {
  const [ready, setReady] = useState(delayMs === 0);
  const notifiedRef = useRef(false);

  useEffect(() => {
    if (delayMs === 0) {
      if (!notifiedRef.current) {
        notifiedRef.current = true;
        onReady?.();
      }
      return;
    }
    const t = setTimeout(() => {
      setReady(true);
      if (!notifiedRef.current) {
        notifiedRef.current = true;
        onReady?.();
      }
    }, delayMs);
    return () => clearTimeout(t);
  }, [delayMs, onReady]);

  if (!ready) {
    return (
      <div
        style={{ backgroundColor: cardBg, borderColor }}
        className={`rounded-3xl border p-6 ${skeletonHeight} flex flex-col justify-between animate-pulse`}
      >
        <div className="flex items-center gap-2 text-xs font-semibold opacity-70">
          <span
            style={{ backgroundColor: accentColor }}
            className="w-2 h-2 rounded-full animate-ping"
          />
          <span>{label}</span>
        </div>
        <div className="space-y-2">
          <div className="h-3 w-2/3 rounded bg-current opacity-10" />
          <div className="h-3 w-1/2 rounded bg-current opacity-10" />
        </div>
      </div>
    );
  }

  return <div className="transition-all duration-500">{children}</div>;
}

// ============================================================================
// CLOUD & SKY ANIMATED BACKDROP (PROFILE PAGE ONLY)
// ============================================================================
function ProfileSkyBackdrop({ isDaytime, accentColor }) {
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <style>{`
        @keyframes skyDriftSlow {
          0% { transform: translateX(-14vw); }
          100% { transform: translateX(114vw); }
        }
        @keyframes skyDriftReverse {
          0% { transform: translateX(114vw); }
          100% { transform: translateX(-14vw); }
        }
        @keyframes droneHover {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-6px); }
        }
        @keyframes starTwinkle {
          0%, 100% { opacity: 0.25; transform: scale(0.9); }
          50% { opacity: 0.95; transform: scale(1.15); }
        }
      `}</style>

      {isDaytime ? (
        <>
          <div
            style={{
              background:
                'linear-gradient(180deg, #38bdf878 0%, #bae6fd66 48%, #ffffff 100%)',
            }}
            className="absolute inset-0"
          />
          <svg
            viewBox="0 0 1440 320"
            fill="none"
            className="absolute top-6 left-0 w-full h-44 opacity-90"
            preserveAspectRatio="none"
          >
            <path
              d="M-60 220 C50 155, 170 165, 250 205 C330 130, 470 135, 560 198 C660 145, 790 158, 880 212 C980 132, 1140 138, 1250 198 C1330 160, 1410 175, 1490 220 L1490 320 L-60 320 Z"
              fill="#ffffff"
              fillOpacity="0.82"
            />
          </svg>
          <div
            style={{
              animation: 'skyDriftSlow 20s linear infinite',
              top: '16%',
            }}
            className="absolute left-0 text-sky-900/75 drop-shadow-sm"
          >
            <svg width="52" height="24" viewBox="0 0 46 22" fill="currentColor">
              <path d="M4 12 L18 11 L28 3 L32 3 L26 11 L39 11 L43 7 L45 7 L43 13 L45 19 L43 19 L39 15 L26 15 L32 21 L28 21 L18 14 L4 14 Z" />
            </svg>
          </div>
          <div
            style={{
              animation: 'skyDriftReverse 26s linear infinite',
              top: '33%',
            }}
            className="absolute left-0 text-blue-900/70 drop-shadow-sm"
          >
            <svg width="46" height="22" viewBox="0 0 42 20" fill="currentColor">
              <rect x="8" y="2" width="26" height="2.4" rx="1" />
              <rect x="20" y="4" width="2.4" height="4" />
              <ellipse cx="22" cy="12" rx="10" ry="5.5" />
              <rect x="4" y="10.5" width="9" height="2.8" rx="1" />
              <path d="M13 18.5 H31" stroke="currentColor" strokeWidth="2.2" />
            </svg>
          </div>
          <div
            style={{
              animation: 'skyDriftSlow 16s linear infinite',
              top: '62%',
              color: accentColor,
            }}
            className="absolute left-0 opacity-80 drop-shadow-sm"
          >
            <div style={{ animation: 'droneHover 2.2s ease-in-out infinite' }}>
              <svg
                width="38"
                height="18"
                viewBox="0 0 34 16"
                fill="currentColor"
              >
                <rect x="3" y="2" width="8" height="2.2" rx="1" />
                <rect x="23" y="2" width="8" height="2.2" rx="1" />
                <rect x="6" y="4" width="22" height="2.2" rx="1" />
                <rect x="12" y="6" width="10" height="5" rx="2.5" />
                <path
                  d="M14 11 L11 15 M20 11 L23 15"
                  stroke="currentColor"
                  strokeWidth="1.8"
                />
              </svg>
            </div>
          </div>
        </>
      ) : (
        <>
          <div
            style={{
              background:
                'radial-gradient(circle at 75% 15%, #2563eb4d, transparent 45%), linear-gradient(180deg, #020617 0%, #071526 55%, #0c1f38 100%)',
            }}
            className="absolute inset-0"
          />
          {[
            { top: '10%', left: '12%', size: 3.5, delay: '0s' },
            { top: '16%', left: '34%', size: 3, delay: '0.7s' },
            { top: '12%', left: '62%', size: 4, delay: '1.2s' },
            { top: '24%', left: '84%', size: 3, delay: '0.4s' },
            { top: '36%', left: '22%', size: 3.5, delay: '1.6s' },
            { top: '42%', left: '72%', size: 3, delay: '1s' },
            { top: '56%', left: '44%', size: 3.5, delay: '0.5s' },
            { top: '68%', left: '16%', size: 3, delay: '1.4s' },
            { top: '72%', left: '88%', size: 3.5, delay: '0.2s' },
          ].map((star, idx) => (
            <span
              key={idx}
              style={{
                top: star.top,
                left: star.left,
                width: `${star.size}px`,
                height: `${star.size}px`,
                boxShadow: '0 0 8px rgba(224, 242, 254, 0.85)',
                animation: `starTwinkle 2.4s ease-in-out ${star.delay} infinite`,
              }}
              className="absolute rounded-full bg-sky-100"
            />
          ))}
          <div
            style={{
              animation: 'skyDriftSlow 24s linear infinite',
              top: '20%',
            }}
            className="absolute left-0 text-sky-200/90 drop-shadow"
          >
            <svg width="44" height="20" viewBox="0 0 38 18" fill="currentColor">
              <rect x="1" y="5" width="10" height="8" rx="1" opacity="0.8" />
              <rect x="14" y="6" width="10" height="6" rx="2" />
              <rect x="27" y="5" width="10" height="8" rx="1" opacity="0.8" />
              <line
                x1="19"
                y1="12"
                x2="15"
                y2="17"
                stroke="currentColor"
                strokeWidth="1.8"
              />
            </svg>
          </div>
          <div
            style={{
              animation: 'skyDriftReverse 20s linear infinite',
              top: '56%',
            }}
            className="absolute left-0 text-indigo-100/90 drop-shadow"
          >
            <svg width="48" height="20" viewBox="0 0 44 18" fill="currentColor">
              <path d="M4 9 L15 4 L34 6 L42 9 L34 12 L15 14 Z" />
              <circle cx="29" cy="9" r="2.4" fill="#38bdf8" />
              <path d="M4 9 L0 7 L1 9 L0 11 Z" fill="#38bdf8" />
            </svg>
          </div>
        </>
      )}
    </div>
  );
}

// ============================================================================
// MAIN APPLICATION
// ============================================================================
export default function App() {
  const [portfolio, setPortfolio] = useState(() => {
    try {
      const cached = localStorage.getItem(STORAGE_CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed && parsed.profile) {
          return { ...DEFAULT_PORTFOLIO_DATA, ...parsed };
        }
      }
    } catch {}
    return DEFAULT_PORTFOLIO_DATA;
  });

  const [activePage, setActivePage] = useState('home');
  const [streamGeneration, setStreamGeneration] = useState(0);
  const [readySections, setReadySections] = useState(1);

  const [authSession, setAuthSession] = useState(() => {
    try {
      const raw = sessionStorage.getItem(STORAGE_SESSION_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.sessionToken) {
          return { isAdmin: true, sessionToken: parsed.sessionToken };
        }
      }
    } catch {}
    return { isAdmin: false, sessionToken: '' };
  });

  const [scriptUrl, setScriptUrl] = useState(() =>
    normalizeAppsScriptUrl(LIVE_APPS_SCRIPT_URL)
  );
  const [syncStatus, setSyncStatus] = useState('idle');
  const [syncMessage, setSyncMessage] = useState('');
  const [lastSyncedAt, setLastSyncedAt] = useState('');

  // Modals & Editors
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMethodTab, setAuthMethodTab] = useState('otp');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCodeInput, setOtpCodeInput] = useState('');
  const [adminPasswordInput, setAdminPasswordInput] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authNotice, setAuthNotice] = useState('');
  const [authError, setAuthError] = useState('');

  const [studioModalOpen, setStudioModalOpen] = useState(false);
  const [studioTab, setStudioTab] = useState('profile');
  const [profileDraft, setProfileDraft] = useState(portfolio.profile);
  const [ytDraft, setYtDraft] = useState(portfolio.youtube);
  const [copyFeedback, setCopyFeedback] = useState('');

  const [postModalOpen, setPostModalOpen] = useState(false);
  const [editingPost, setEditingPost] = useState(null);
  const [postSearch, setPostSearch] = useState('');
  const [postTypeFilter, setPostTypeFilter] = useState('All');
  const [bookmarkedIds, setBookmarkedIds] = useState([]);
  const [activePostReader, setActivePostReader] = useState(null);

  const [impactModalOpen, setImpactModalOpen] = useState(false);
  const [editingImpact, setEditingImpact] = useState(null);
  const [impactCauseFilter, setImpactCauseFilter] = useState('All');

  const [daylightState, setDaylightState] = useState(() =>
    getVisitorDaylightState()
  );

  useEffect(() => {
    const timer = setInterval(() => {
      setDaylightState(getVisitorDaylightState());
    }, 60000);
    return () => clearInterval(timer);
  }, []);

  const handleSectionReady = useCallback(() => {
    setReadySections((prev) => prev + 1);
  }, []);

  const navigateTo = useCallback((pageId) => {
    setActivePage(pageId);
    setReadySections(1);
    setStreamGeneration((g) => g + 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const pullFromDrive = useCallback(
    async (urlOverride, silent = false) => {
      const targetUrl = normalizeAppsScriptUrl(urlOverride || scriptUrl);
      if (!targetUrl) return;
      if (!silent) {
        setSyncStatus('syncing');
        setSyncMessage('Pulling from Google Drive...');
      }
      try {
        const res = await callAppsScriptJsonp(targetUrl, { t: Date.now() });
        if (res && res.ok && res.data && res.data.profile) {
          const merged = {
            ...DEFAULT_PORTFOLIO_DATA,
            ...res.data,
            profile: { ...DEFAULT_PORTFOLIO_DATA.profile, ...res.data.profile },
            youtube: {
              ...DEFAULT_PORTFOLIO_DATA.youtube,
              ...(res.data.youtube || {}),
            },
            theme: {
              ...DEFAULT_PORTFOLIO_DATA.theme,
              ...(res.data.theme || {}),
            },
          };
          setPortfolio(merged);
          setProfileDraft(merged.profile);
          setYtDraft(merged.youtube);
          try {
            localStorage.setItem(STORAGE_CACHE_KEY, JSON.stringify(merged));
          } catch {}
          setSyncStatus('synced');
          setSyncMessage('Synced with Google Drive');
          setLastSyncedAt(
            new Date().toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            })
          );
        } else if (res && res.ok && res.empty) {
          setSyncStatus('idle');
          setSyncMessage('Drive folder empty — push to initialize');
        } else {
          setSyncStatus('error');
          setSyncMessage(res?.error || 'Could not read Drive data.');
        }
      } catch (err) {
        setSyncStatus('error');
        setSyncMessage(err.message || 'Drive sync error');
      }
    },
    [scriptUrl]
  );

  useEffect(() => {
    pullFromDrive(LIVE_APPS_SCRIPT_URL, true);
  }, [pullFromDrive]);

  const pushToDrive = useCallback(
    async (nextData, tokenOverride) => {
      const token = tokenOverride || authSession.sessionToken;
      if (!token) {
        setSyncStatus('error');
        setSyncMessage('Unlock Owner mode first to save to Drive.');
        return false;
      }
      setSyncStatus('syncing');
      setSyncMessage('Saving to Google Drive...');
      try {
        const res = await callAppsScriptPost(scriptUrl, {
          action: 'savePortfolio',
          sessionToken: token,
          data: nextData,
        });
        if (res && res.ok) {
          try {
            localStorage.setItem(STORAGE_CACHE_KEY, JSON.stringify(nextData));
          } catch {}
          setSyncStatus('synced');
          setSyncMessage('Saved to Google Drive');
          setLastSyncedAt(
            new Date().toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            })
          );
          return true;
        }
        setSyncStatus('error');
        setSyncMessage(res?.error || 'Save rejected by Drive backend.');
        return false;
      } catch (err) {
        setSyncStatus('error');
        setSyncMessage(err.message || 'Failed to save to Drive.');
        return false;
      }
    },
    [authSession.sessionToken, scriptUrl]
  );

  async function handleSendOtp() {
    setAuthError('');
    setAuthNotice('');
    setAuthLoading(true);
    try {
      const res = await callAppsScriptPost(scriptUrl, { action: 'requestOtp' });
      if (res && res.ok) {
        setOtpSent(true);
        setAuthNotice('6-digit login code sent to your backend Gmail.');
      } else {
        setAuthError(res?.error || 'Could not send login code.');
      }
    } catch (err) {
      setAuthError(err.message || 'Network error sending OTP.');
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleVerifyOtp(e) {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    try {
      const res = await callAppsScriptPost(scriptUrl, {
        action: 'verifyOtp',
        otp: otpCodeInput.trim(),
      });
      if (res && res.ok && res.sessionToken) {
        const nextSess = { isAdmin: true, sessionToken: res.sessionToken };
        setAuthSession(nextSess);
        try {
          sessionStorage.setItem(STORAGE_SESSION_KEY, JSON.stringify(nextSess));
        } catch {}
        setAuthModalOpen(false);
        setOtpCodeInput('');
        setOtpSent(false);
        setProfileDraft(portfolio.profile);
        setYtDraft(portfolio.youtube);
      } else {
        setAuthError(res?.error || 'Invalid login code.');
      }
    } catch (err) {
      setAuthError(err.message || 'Verification failed.');
    } finally {
      setAuthLoading(false);
    }
  }

  async function handlePasswordLogin(e) {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    try {
      const res = await callAppsScriptPost(scriptUrl, {
        action: 'verifyPassword',
        password: adminPasswordInput,
      });
      if (res && res.ok && res.sessionToken) {
        const nextSess = { isAdmin: true, sessionToken: res.sessionToken };
        setAuthSession(nextSess);
        try {
          sessionStorage.setItem(STORAGE_SESSION_KEY, JSON.stringify(nextSess));
        } catch {}
        setAuthModalOpen(false);
        setAdminPasswordInput('');
        setProfileDraft(portfolio.profile);
        setYtDraft(portfolio.youtube);
      } else {
        setAuthError(res?.error || 'Incorrect password.');
      }
    } catch (err) {
      setAuthError(err.message || 'Password login failed.');
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleLogout() {
    try {
      if (authSession.sessionToken) {
        await callAppsScriptPost(scriptUrl, {
          action: 'logout',
          sessionToken: authSession.sessionToken,
        });
      }
    } catch {}
    setAuthSession({ isAdmin: false, sessionToken: '' });
    try {
      sessionStorage.removeItem(STORAGE_SESSION_KEY);
    } catch {}
    setStudioModalOpen(false);
  }

  async function handleTestEndpoint() {
    setAuthError('');
    setAuthNotice('');
    setAuthLoading(true);
    try {
      const res = await callAppsScriptJsonp(scriptUrl, {
        action: 'ping',
        t: Date.now(),
      });
      if (res && res.ok) {
        setAuthNotice(
          `Connected to folder "${res.folderName}" (${
            res.hasFile ? 'portfolio.json found' : 'no file yet'
          }).`
        );
      } else {
        setAuthError(res?.error || 'Ping failed.');
      }
    } catch (err) {
      setAuthError(err.message || 'Could not reach Web App URL.');
    } finally {
      setAuthLoading(false);
    }
  }

  const baseTheme = portfolio.theme || THEME_PRESETS.skyCloud;
  const pagePalette = useMemo(() => {
    if (activePage === 'home') {
      const p = PAGE_THEME_STYLES.home;
      const customTab = baseTheme.tabs?.home;
      const useNight = !daylightState.isDaytime;
      return {
        pageBg:
          customTab?.useCustomBg &&
          customTab.bgOverride &&
          daylightState.isDaytime
            ? customTab.bgOverride
            : useNight
            ? p.nightPageBg
            : p.dayPageBg,
        cardBg: useNight ? p.nightCardBg : p.dayCardBg,
        navBg: useNight ? p.nightNavBg : p.dayNavBg,
        textColor: useNight ? p.nightText : p.dayText,
        mutedTextColor: useNight ? p.nightMuted : p.dayMuted,
        borderColor: useNight ? p.nightBorder : p.dayBorder,
        accent: customTab?.accent || p.accent,
        isDarkSurface: useNight,
        label: `${p.label} • ${daylightState.phaseLabel}`,
      };
    }

    const p = PAGE_THEME_STYLES[activePage] || PAGE_THEME_STYLES.stories;
    const customTab = baseTheme.tabs?.[activePage];
    return {
      pageBg: p.pageBg,
      cardBg: p.cardBg,
      navBg: p.navBg,
      textColor: p.text,
      mutedTextColor: p.muted,
      borderColor: p.border,
      accent: customTab?.accent || p.accent,
      isDarkSurface: activePage === 'youtube',
      label: p.label,
    };
  }, [
    activePage,
    baseTheme,
    daylightState.isDaytime,
    daylightState.phaseLabel,
  ]);

  const theme = {
    ...baseTheme,
    pageBg: pagePalette.pageBg,
    cardBg: pagePalette.cardBg,
    navBg: pagePalette.navBg,
    textColor: pagePalette.textColor,
    mutedTextColor: pagePalette.mutedTextColor,
    borderColor: pagePalette.borderColor,
  };
  const activeAccent = pagePalette.accent;
  const effectivePageBg = pagePalette.pageBg;

  const { profile, posts, initiatives, youtube } = portfolio;
  const isAdmin = authSession.isAdmin;

  const navItems = [
    { id: 'home', label: 'Profile', icon: User },
    { id: 'stories', label: 'Blogs & Vlogs', icon: BookOpen },
    { id: 'youtube', label: 'YouTube', icon: Tv },
    { id: 'impact', label: 'Social Works', icon: HeartHandshake },
  ];

  const sortedVideos = useMemo(() => {
    const list = Array.isArray(youtube?.fallbackVideos)
      ? [...youtube.fallbackVideos]
      : [];
    return list.sort(
      (a, b) => new Date(b.publishedAt || 0) - new Date(a.publishedAt || 0)
    );
  }, [youtube]);

  const filteredPosts = useMemo(() => {
    return (posts || []).filter((post) => {
      const matchesType =
        postTypeFilter === 'All' || post.type === postTypeFilter;
      const q = postSearch.trim().toLowerCase();
      const matchesQuery =
        !q ||
        post.title.toLowerCase().includes(q) ||
        post.summary.toLowerCase().includes(q) ||
        post.category.toLowerCase().includes(q);
      return matchesType && matchesQuery;
    });
  }, [posts, postSearch, postTypeFilter]);

  const causes = useMemo(() => {
    const set = new Set(
      (initiatives || []).map((i) => i.cause).filter(Boolean)
    );
    return ['All', ...Array.from(set)];
  }, [initiatives]);

  const filteredInitiatives = useMemo(() => {
    if (impactCauseFilter === 'All') return initiatives || [];
    return (initiatives || []).filter((i) => i.cause === impactCauseFilter);
  }, [initiatives, impactCauseFilter]);

  const totalVolunteerHours = useMemo(
    () =>
      (initiatives || []).reduce(
        (sum, item) => sum + Number(item.hours || 0),
        0
      ),
    [initiatives]
  );

  async function saveProfileAndTheme() {
    const next = {
      ...portfolio,
      profile: profileDraft,
      youtube: ytDraft,
    };
    setPortfolio(next);
    setStudioModalOpen(false);
    await pushToDrive(next);
  }

  function updateTabAccent(tabKey, accentHex) {
    const next = {
      ...portfolio,
      theme: {
        ...baseTheme,
        tabs: {
          ...(baseTheme.tabs || {}),
          [tabKey]: {
            ...(baseTheme.tabs?.[tabKey] || {}),
            accent: accentHex,
          },
        },
      },
    };
    setPortfolio(next);
  }

  function toggleLikePost(id) {
    const next = {
      ...portfolio,
      posts: (posts || []).map((p) =>
        p.id === id ? { ...p, likes: (p.likes || 0) + 1 } : p
      ),
    };
    setPortfolio(next);
  }

  function toggleBookmark(id) {
    setBookmarkedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  async function savePostForm(e) {
    e.preventDefault();
    if (!editingPost) return;
    const exists = (posts || []).some((p) => p.id === editingPost.id);
    const nextPosts = exists
      ? posts.map((p) => (p.id === editingPost.id ? editingPost : p))
      : [editingPost, ...(posts || [])];
    const next = { ...portfolio, posts: nextPosts };
    setPortfolio(next);
    setPostModalOpen(false);
    setEditingPost(null);
    await pushToDrive(next);
  }

  async function deletePost(id) {
    const next = {
      ...portfolio,
      posts: (posts || []).filter((p) => p.id !== id),
    };
    setPortfolio(next);
    await pushToDrive(next);
  }

  async function saveImpactForm(e) {
    e.preventDefault();
    if (!editingImpact) return;
    const exists = (initiatives || []).some((i) => i.id === editingImpact.id);
    const nextItems = exists
      ? initiatives.map((i) => (i.id === editingImpact.id ? editingImpact : i))
      : [editingImpact, ...(initiatives || [])];
    const next = { ...portfolio, initiatives: nextItems };
    setPortfolio(next);
    setImpactModalOpen(false);
    setEditingImpact(null);
    await pushToDrive(next);
  }

  async function deleteImpact(id) {
    const next = {
      ...portfolio,
      initiatives: (initiatives || []).filter((i) => i.id !== id),
    };
    setPortfolio(next);
    await pushToDrive(next);
  }

  const targetTotalSections = activePage === 'home' ? 3 : 2;
  const clampedReady = Math.min(readySections, targetTotalSections);

  return (
    <div
      style={{
        backgroundColor: effectivePageBg,
        color: theme.textColor,
      }}
      className="relative min-h-screen flex flex-col font-sans transition-colors duration-500 overflow-x-hidden"
    >
      {activePage === 'home' && (
        <ProfileSkyBackdrop
          isDaytime={daylightState.isDaytime}
          accentColor={activeAccent}
        />
      )}

      <header
        style={{
          backgroundColor: `${theme.navBg}e6`,
          borderColor: theme.borderColor,
        }}
        className="sticky top-0 z-30 border-b backdrop-blur-md"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <button
            onClick={() => navigateTo('home')}
            className="flex items-center gap-3 text-left group"
          >
            <div
              style={{ backgroundColor: PAGE_THEME_STYLES.home.accent }}
              className="w-9 h-9 rounded-xl text-white font-bold flex items-center justify-center shadow-sm"
            >
              {profile.avatarInitials || 'VS'}
            </div>
            <div className="leading-tight">
              <div className="font-bold text-sm sm:text-base">
                {profile.name}
              </div>
              <div
                style={{ color: theme.mutedTextColor }}
                className="text-[11px]"
              >
                {clampedReady < targetTotalSections
                  ? `Streaming (${clampedReady}/${targetTotalSections})...`
                  : pagePalette.label}
              </div>
            </div>
          </button>

          <nav className="hidden md:flex items-center gap-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activePage === item.id;
              const tabAccent =
                item.id === 'home'
                  ? PAGE_THEME_STYLES.home.accent
                  : PAGE_THEME_STYLES[item.id]?.accent || activeAccent;
              return (
                <button
                  key={item.id}
                  onClick={() => navigateTo(item.id)}
                  style={
                    isActive
                      ? {
                          backgroundColor: `${tabAccent}22`,
                          color: item.id === 'youtube' ? '#ff4d6d' : tabAccent,
                          borderColor: `${tabAccent}66`,
                        }
                      : {
                          color: theme.mutedTextColor,
                          borderColor: 'transparent',
                        }
                  }
                  className="px-3.5 py-2 rounded-xl text-sm font-semibold border transition-all duration-200 hover:-translate-y-0.5 flex items-center gap-2"
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            {isAdmin && (
              <>
                <button
                  onClick={() => {
                    setProfileDraft(portfolio.profile);
                    setYtDraft(portfolio.youtube);
                    setStudioTab('profile');
                    setStudioModalOpen(true);
                  }}
                  style={{ backgroundColor: activeAccent, color: '#ffffff' }}
                  className="px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm hover:opacity-95"
                >
                  <Palette className="w-3.5 h-3.5" />
                  <span>Studio</span>
                </button>
                <button
                  onClick={() => pushToDrive(portfolio)}
                  style={{
                    borderColor: theme.borderColor,
                    backgroundColor: theme.cardBg,
                  }}
                  className="px-3 py-2 rounded-xl text-xs font-semibold border flex items-center gap-1.5 hover:opacity-90"
                >
                  <Cloud className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Save Drive</span>
                </button>
              </>
            )}
            <button
              onClick={() => pullFromDrive(scriptUrl, false)}
              style={{
                borderColor: theme.borderColor,
                backgroundColor: theme.cardBg,
              }}
              className="p-2 rounded-xl border hover:opacity-85"
              title="Refresh from Google Drive"
            >
              <RefreshCw
                className={`w-4 h-4 ${
                  syncStatus === 'syncing' ? 'animate-spin' : ''
                }`}
              />
            </button>
          </div>
        </div>

        <div
          style={{ borderColor: theme.borderColor }}
          className="flex md:hidden border-t px-2 py-1.5 gap-1 overflow-x-auto"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            const tabAccent =
              PAGE_THEME_STYLES[item.id]?.accent || activeAccent;
            return (
              <button
                key={item.id}
                onClick={() => navigateTo(item.id)}
                style={
                  isActive
                    ? { backgroundColor: `${tabAccent}20`, color: tabAccent }
                    : { color: theme.mutedTextColor }
                }
                className="flex-1 min-w-fit px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-200 hover:-translate-y-0.5 flex items-center justify-center gap-1.5"
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </header>

      <main className="relative z-10 flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 space-y-4">
        {activePage === 'home' && (
          <>
            <ProgressiveSection
              key={`home-hero-${streamGeneration}`}
              delayMs={0}
              skeletonHeight="h-44"
              cardBg={theme.cardBg}
              borderColor={theme.borderColor}
              accentColor={activeAccent}
              onReady={handleSectionReady}
            >
              <section
                style={{
                  backgroundColor: daylightState.isDaytime
                    ? '#ffffffd9'
                    : `${theme.cardBg}d9`,
                  borderColor: theme.borderColor,
                }}
                className="rounded-2xl border p-5 sm:p-6 backdrop-blur-md shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-md space-y-4"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    style={{
                      backgroundColor: `${activeAccent}18`,
                      color: daylightState.isDaytime ? activeAccent : '#7dd3fc',
                      borderColor: `${activeAccent}40`,
                    }}
                    className="px-3 py-1 rounded-full text-[11px] font-bold border flex items-center gap-1.5"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>{profile.roleBadge}</span>
                  </span>
                  <span
                    style={{
                      backgroundColor: effectivePageBg,
                      borderColor: theme.borderColor,
                      color: theme.mutedTextColor,
                    }}
                    className="px-2.5 py-1 rounded-full text-[11px] font-semibold border flex items-center gap-1"
                  >
                    <Clock
                      className="w-3 h-3"
                      style={{ color: activeAccent }}
                    />
                    <span>
                      {daylightState.phaseLabel} • {daylightState.timeString} (
                      {daylightState.tzName})
                    </span>
                  </span>
                </div>

                <div className="space-y-1.5 max-w-2xl">
                  <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
                    {profile.name}
                  </h1>
                  <p
                    style={{ color: activeAccent }}
                    className="text-sm sm:text-base font-semibold"
                  >
                    {profile.tagline}
                  </p>
                  <p
                    style={{ color: theme.mutedTextColor }}
                    className="text-sm leading-relaxed"
                  >
                    {profile.bio}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  {profile.linkedinUrl && (
                    <a
                      href={profile.linkedinUrl}
                      target="_blank"
                      rel="noreferrer"
                      style={{
                        backgroundColor: activeAccent,
                        color: '#ffffff',
                      }}
                      className="px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:opacity-95"
                    >
                      <Linkedin className="w-4 h-4" />
                      <span>Full Profile on LinkedIn</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                  <a
                    href={`mailto:${profile.email}`}
                    style={{
                      borderColor: theme.borderColor,
                      backgroundColor: theme.cardBg,
                    }}
                    className="px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition-all duration-200 hover:-translate-y-0.5 flex items-center gap-2"
                  >
                    <Mail className="w-4 h-4" />
                    <span>{profile.email}</span>
                  </a>
                  <span
                    style={{ color: theme.mutedTextColor }}
                    className="px-2.5 py-1.5 text-xs font-medium flex items-center gap-1"
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    <span>{profile.location}</span>
                  </span>
                </div>
              </section>
            </ProgressiveSection>

            <ProgressiveSection
              key={`home-stats-${streamGeneration}`}
              delayMs={120}
              skeletonHeight="h-20"
              cardBg={theme.cardBg}
              borderColor={theme.borderColor}
              accentColor={activeAccent}
              label="Loading highlights..."
              onReady={handleSectionReady}
            >
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                {(profile.quickStats || []).map((st) => (
                  <button
                    key={st.id}
                    onClick={() => navigateTo(st.targetTab || 'home')}
                    style={{
                      backgroundColor: daylightState.isDaytime
                        ? '#ffffffd9'
                        : `${theme.cardBg}d9`,
                      borderColor: theme.borderColor,
                    }}
                    className="p-3.5 rounded-2xl border backdrop-blur-md text-left transition-all duration-200 hover:-translate-y-1 hover:shadow-md"
                  >
                    <div
                      style={{ color: activeAccent }}
                      className="text-lg sm:text-xl font-extrabold"
                    >
                      {st.value}
                    </div>
                    <div
                      style={{ color: theme.mutedTextColor }}
                      className="text-[11px] font-medium mt-0.5"
                    >
                      {st.label}
                    </div>
                  </button>
                ))}
              </div>
            </ProgressiveSection>

            <ProgressiveSection
              key={`home-pillars-${streamGeneration}`}
              delayMs={240}
              skeletonHeight="h-40"
              cardBg={theme.cardBg}
              borderColor={theme.borderColor}
              accentColor={activeAccent}
              label="Loading focus areas..."
              onReady={handleSectionReady}
            >
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                {(profile.roles || []).map((role) => (
                  <div
                    key={role.id}
                    style={{
                      backgroundColor: daylightState.isDaytime
                        ? '#ffffffd9'
                        : `${theme.cardBg}d9`,
                      borderColor: theme.borderColor,
                    }}
                    className="rounded-2xl border p-4 backdrop-blur-md flex flex-col justify-between gap-3 transition-all duration-200 hover:-translate-y-1 hover:shadow-md"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span
                          style={{ color: activeAccent }}
                          className="text-[11px] font-bold uppercase tracking-wider"
                        >
                          {role.subtitle}
                        </span>
                        <Briefcase className="w-3.5 h-3.5 opacity-60" />
                      </div>
                      <h2 className="text-base font-bold">{role.title}</h2>
                      <p
                        style={{ color: theme.mutedTextColor }}
                        className="text-xs leading-relaxed"
                      >
                        {role.summary}
                      </p>
                      <ul className="space-y-1 pt-0.5">
                        {(role.highlights || []).map((h, idx) => (
                          <li
                            key={idx}
                            className="text-[11px] flex items-center gap-1.5 opacity-90"
                          >
                            <CheckCircle2
                              className="w-3 h-3 shrink-0"
                              style={{ color: activeAccent }}
                            />
                            <span>{h}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <button
                      onClick={() => navigateTo(role.ctaPage || 'stories')}
                      style={{ color: activeAccent }}
                      className="text-xs font-bold flex items-center gap-1 pt-1 hover:underline"
                    >
                      <span>Explore section</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </ProgressiveSection>
          </>
        )}

        {activePage === 'stories' && (
          <>
            <ProgressiveSection
              key={`stories-header-${streamGeneration}`}
              delayMs={0}
              skeletonHeight="h-36"
              cardBg={theme.cardBg}
              borderColor={theme.borderColor}
              accentColor={activeAccent}
              onReady={handleSectionReady}
            >
              <section
                style={{
                  backgroundColor: theme.cardBg,
                  borderColor: theme.borderColor,
                }}
                className="rounded-3xl border p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div>
                  <div
                    style={{ color: activeAccent }}
                    className="text-xs font-bold uppercase tracking-wider"
                  >
                    Editorial Journal
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-extrabold mt-1">
                    Blogs &amp; Vlogs
                  </h1>
                  <p
                    style={{ color: theme.mutedTextColor }}
                    className="text-sm mt-1"
                  >
                    Engineering essays, test-range notes, and video dispatches.
                  </p>
                </div>
                {isAdmin && (
                  <button
                    onClick={() => {
                      setEditingPost({
                        id: 'post-' + Date.now(),
                        title: '',
                        type: 'Blog',
                        category: 'Engineering',
                        date: 'Dec 2026',
                        readTime: '5 min read',
                        summary: '',
                        body: '',
                        likes: 0,
                      });
                      setPostModalOpen(true);
                    }}
                    style={{ backgroundColor: activeAccent, color: '#ffffff' }}
                    className="px-4 py-2.5 rounded-xl text-sm font-bold flex items-center gap-2 self-start md:self-auto"
                  >
                    <Plus className="w-4 h-4" />
                    <span>New Post</span>
                  </button>
                )}
              </section>
            </ProgressiveSection>

            <ProgressiveSection
              key={`stories-grid-${streamGeneration}`}
              delayMs={140}
              skeletonHeight="h-72"
              cardBg={theme.cardBg}
              borderColor={theme.borderColor}
              accentColor={activeAccent}
              label="Loading stories..."
              onReady={handleSectionReady}
            >
              <div className="space-y-5">
                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 opacity-50" />
                    <input
                      value={postSearch}
                      onChange={(e) => setPostSearch(e.target.value)}
                      placeholder="Search blogs & vlogs..."
                      style={{
                        backgroundColor: theme.cardBg,
                        borderColor: theme.borderColor,
                      }}
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm outline-none"
                    />
                  </div>
                  <div className="flex gap-2">
                    {['All', 'Blog', 'Vlog'].map((t) => (
                      <button
                        key={t}
                        onClick={() => setPostTypeFilter(t)}
                        style={
                          postTypeFilter === t
                            ? {
                                backgroundColor: activeAccent,
                                color: '#ffffff',
                              }
                            : {
                                backgroundColor: theme.cardBg,
                                borderColor: theme.borderColor,
                              }
                        }
                        className="px-3.5 py-2 rounded-xl border text-xs font-bold transition-all duration-200 hover:-translate-y-0.5"
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filteredPosts.map((post) => {
                    const isSaved = bookmarkedIds.includes(post.id);
                    return (
                      <article
                        key={post.id}
                        style={{
                          backgroundColor: theme.cardBg,
                          borderColor: theme.borderColor,
                        }}
                        className="rounded-2xl border p-4 flex flex-col justify-between gap-3 transition-all duration-200 hover:-translate-y-1 hover:shadow-md"
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-xs">
                            <span
                              style={{
                                backgroundColor: `${activeAccent}18`,
                                color: activeAccent,
                              }}
                              className="px-2.5 py-0.5 rounded-full font-bold"
                            >
                              {post.type} • {post.category}
                            </span>
                            <span style={{ color: theme.mutedTextColor }}>
                              {post.date} • {post.readTime}
                            </span>
                          </div>
                          <h2 className="text-xl font-bold">{post.title}</h2>
                          <p
                            style={{ color: theme.mutedTextColor }}
                            className="text-sm leading-relaxed"
                          >
                            {post.summary}
                          </p>
                        </div>

                        <div
                          className="flex items-center justify-between pt-3 border-t"
                          style={{ borderColor: theme.borderColor }}
                        >
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => toggleLikePost(post.id)}
                              className="px-3 py-1.5 rounded-lg text-xs font-semibold border flex items-center gap-1.5"
                              style={{ borderColor: theme.borderColor }}
                            >
                              <ThumbsUp className="w-3.5 h-3.5" />
                              <span>{post.likes || 0}</span>
                            </button>
                            <button
                              onClick={() => toggleBookmark(post.id)}
                              className="p-1.5 rounded-lg border"
                              style={{
                                borderColor: theme.borderColor,
                                color: isSaved ? activeAccent : undefined,
                              }}
                              title="Bookmark"
                            >
                              <Bookmark className="w-4 h-4" />
                            </button>
                            {isAdmin && (
                              <>
                                <button
                                  onClick={() => {
                                    setEditingPost(post);
                                    setPostModalOpen(true);
                                  }}
                                  className="p-1.5 rounded-lg border"
                                  style={{ borderColor: theme.borderColor }}
                                >
                                  <Edit3 className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => deletePost(post.id)}
                                  className="p-1.5 rounded-lg border text-rose-600"
                                  style={{ borderColor: theme.borderColor }}
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </>
                            )}
                          </div>
                          <button
                            onClick={() => setActivePostReader(post)}
                            style={{ color: activeAccent }}
                            className="text-xs font-bold hover:underline"
                          >
                            Read full →
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            </ProgressiveSection>
          </>
        )}

        {activePage === 'youtube' && (
          <>
            <ProgressiveSection
              key={`yt-top-${streamGeneration}`}
              delayMs={0}
              skeletonHeight="h-80"
              cardBg={theme.cardBg}
              borderColor={theme.borderColor}
              accentColor={activeAccent}
              onReady={handleSectionReady}
            >
              <section
                style={{
                  backgroundColor: theme.cardBg,
                  borderColor: theme.borderColor,
                }}
                className="rounded-3xl border p-6 sm:p-8 space-y-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="px-2.5 py-1 rounded-md bg-[#ff0033] text-white text-xs font-extrabold uppercase">
                      Latest Upload
                    </span>
                    <span className="text-sm font-semibold opacity-80">
                      Channel: {youtube?.channelHandle || '@viswanaths'}
                    </span>
                  </div>
                  <span className="text-xs opacity-70">
                    Auto-refresh: every {youtube?.refreshIntervalSec || 300}s
                  </span>
                </div>

                {sortedVideos[0] && (
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-center">
                    <div className="lg:col-span-2 aspect-video rounded-2xl bg-black border border-white/10 flex flex-col items-center justify-center p-6 text-center gap-3">
                      <div className="w-16 h-16 rounded-full bg-[#ff0033] text-white flex items-center justify-center shadow-lg">
                        <Play className="w-7 h-7 ml-1" />
                      </div>
                      <div className="text-lg sm:text-xl font-bold">
                        {sortedVideos[0].title}
                      </div>
                      <div className="text-xs text-neutral-400">
                        {sortedVideos[0].views} views •{' '}
                        {sortedVideos[0].duration}
                      </div>
                    </div>
                    <div className="space-y-3">
                      <div className="text-xs uppercase tracking-wider text-[#ff4d6d] font-bold">
                        Pinned Newest Video
                      </div>
                      <h2 className="text-xl font-bold">
                        {sortedVideos[0].title}
                      </h2>
                      <p className="text-sm text-neutral-300 leading-relaxed">
                        {sortedVideos[0].description}
                      </p>
                      {!youtube?.channelId && isAdmin && (
                        <button
                          onClick={() => {
                            setProfileDraft(portfolio.profile);
                            setYtDraft(portfolio.youtube);
                            setStudioTab('youtube');
                            setStudioModalOpen(true);
                          }}
                          className="px-4 py-2 rounded-xl bg-[#ff0033] text-white text-xs font-bold"
                        >
                          Connect YouTube Channel ID
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </section>
            </ProgressiveSection>

            <ProgressiveSection
              key={`yt-list-${streamGeneration}`}
              delayMs={150}
              skeletonHeight="h-44"
              cardBg={theme.cardBg}
              borderColor={theme.borderColor}
              accentColor={activeAccent}
              label="Loading uploads..."
              onReady={handleSectionReady}
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {sortedVideos.slice(1).map((vid) => (
                  <div
                    key={vid.id}
                    style={{
                      backgroundColor: theme.cardBg,
                      borderColor: theme.borderColor,
                    }}
                    className="rounded-2xl border p-5 space-y-2"
                  >
                    <div className="text-xs text-neutral-400">
                      {vid.views} views • {vid.duration}
                    </div>
                    <h3 className="font-bold text-base">{vid.title}</h3>
                    <p className="text-sm text-neutral-300">
                      {vid.description}
                    </p>
                  </div>
                ))}
              </div>
            </ProgressiveSection>
          </>
        )}

        {activePage === 'impact' && (
          <>
            <ProgressiveSection
              key={`impact-banner-${streamGeneration}`}
              delayMs={0}
              skeletonHeight="h-36"
              cardBg={theme.cardBg}
              borderColor={theme.borderColor}
              accentColor={activeAccent}
              onReady={handleSectionReady}
            >
              <section
                style={{
                  backgroundColor: theme.cardBg,
                  borderColor: theme.borderColor,
                }}
                className="rounded-3xl border p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div>
                  <div
                    style={{ color: activeAccent }}
                    className="text-xs font-bold uppercase tracking-wider"
                  >
                    Community &amp; Volunteering
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-extrabold mt-1">
                    Social Works
                  </h1>
                  <p
                    style={{ color: theme.mutedTextColor }}
                    className="text-sm mt-1"
                  >
                    {totalVolunteerHours} total logged volunteer hours across{' '}
                    {initiatives.length} initiatives.
                  </p>
                </div>
                {isAdmin && (
                  <button
                    onClick={() => {
                      setEditingImpact({
                        id: 'imp-' + Date.now(),
                        title: '',
                        cause: 'Mentorship',
                        location: 'Bengaluru',
                        hours: 10,
                        volunteers: 5,
                        status: 'Active',
                        summary: '',
                        impact: '',
                      });
                      setImpactModalOpen(true);
                    }}
                    style={{ backgroundColor: activeAccent, color: '#ffffff' }}
                    className="px-4 py-2.5 rounded-xl text-sm font-bold flex items-center gap-2 self-start md:self-auto"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Initiative</span>
                  </button>
                )}
              </section>
            </ProgressiveSection>

            <ProgressiveSection
              key={`impact-cards-${streamGeneration}`}
              delayMs={140}
              skeletonHeight="h-60"
              cardBg={theme.cardBg}
              borderColor={theme.borderColor}
              accentColor={activeAccent}
              label="Loading initiatives..."
              onReady={handleSectionReady}
            >
              <div className="space-y-4">
                <div className="flex flex-wrap gap-2">
                  {causes.map((cause) => (
                    <button
                      key={cause}
                      onClick={() => setImpactCauseFilter(cause)}
                      style={
                        impactCauseFilter === cause
                          ? { backgroundColor: activeAccent, color: '#ffffff' }
                          : {
                              backgroundColor: theme.cardBg,
                              borderColor: theme.borderColor,
                            }
                      }
                      className="px-3.5 py-1.5 rounded-xl border text-xs font-bold"
                    >
                      {cause}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {filteredInitiatives.map((item) => (
                    <div
                      key={item.id}
                      style={{
                        backgroundColor: theme.cardBg,
                        borderColor: theme.borderColor,
                      }}
                      className="rounded-3xl border p-6 space-y-3"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span
                          style={{
                            backgroundColor: `${activeAccent}18`,
                            color: activeAccent,
                          }}
                          className="px-2.5 py-1 rounded-full font-bold"
                        >
                          {item.cause} • {item.status}
                        </span>
                        <span style={{ color: theme.mutedTextColor }}>
                          {item.hours} hrs • {item.volunteers} volunteers
                        </span>
                      </div>
                      <h2 className="text-xl font-bold">{item.title}</h2>
                      <p
                        style={{ color: theme.mutedTextColor }}
                        className="text-sm"
                      >
                        {item.summary}
                      </p>
                      <div className="text-xs font-semibold pt-1">
                        Impact: {item.impact}
                      </div>
                      {isAdmin && (
                        <div className="flex items-center gap-2 pt-2">
                          <button
                            onClick={() => {
                              setEditingImpact(item);
                              setImpactModalOpen(true);
                            }}
                            className="px-3 py-1 rounded-lg border text-xs font-semibold"
                            style={{ borderColor: theme.borderColor }}
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => deleteImpact(item.id)}
                            className="px-3 py-1 rounded-lg border text-xs font-semibold text-rose-600"
                            style={{ borderColor: theme.borderColor }}
                          >
                            Delete
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </ProgressiveSection>
          </>
        )}
      </main>

      <footer
        style={{
          backgroundColor: theme.navBg,
          borderColor: theme.borderColor,
          color: theme.mutedTextColor,
        }}
        className="relative z-10 border-t mt-12"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-semibold" style={{ color: theme.textColor }}>
              {profile.name}
            </span>
            <span>•</span>
            <a
              href={CUSTOM_DOMAIN_URL}
              target="_blank"
              rel="noreferrer"
              className="hover:underline"
            >
              www.viswanaths.in
            </a>
            <span>•</span>
            <span>{syncMessage || 'Google Drive Ready'}</span>
            {lastSyncedAt && <span>({lastSyncedAt})</span>}
          </div>

          <div className="flex items-center gap-2">
            {isAdmin ? (
              <button
                onClick={handleLogout}
                className="px-3 py-1.5 rounded-xl border flex items-center gap-1.5 font-semibold"
                style={{
                  borderColor: theme.borderColor,
                  color: theme.textColor,
                }}
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Lock Owner</span>
              </button>
            ) : (
              <button
                onClick={() => {
                  setAuthError('');
                  setAuthNotice('');
                  setAuthModalOpen(true);
                }}
                className="px-3 py-1.5 rounded-xl border flex items-center gap-1.5 font-semibold hover:opacity-90"
                style={{
                  borderColor: theme.borderColor,
                  color: theme.textColor,
                }}
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Owner</span>
              </button>
            )}
          </div>
        </div>
      </footer>

      {authModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl bg-white text-slate-900 p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-lg">
                <ShieldCheck className="w-5 h-5 text-sky-600" />
                <span>Owner Sign-In</span>
              </div>
              <button
                onClick={() => setAuthModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-600">
                Apps Script Web App URL
              </label>
              <div className="flex gap-2">
                <input
                  value={scriptUrl}
                  onChange={(e) =>
                    setScriptUrl(normalizeAppsScriptUrl(e.target.value))
                  }
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
                <button
                  onClick={handleTestEndpoint}
                  disabled={authLoading}
                  className="px-3 py-2 rounded-xl bg-slate-100 text-xs font-bold hover:bg-slate-200"
                >
                  Test
                </button>
              </div>
            </div>

            <div className="flex gap-2 bg-slate-100 p-1 rounded-xl text-xs font-bold">
              <button
                onClick={() => setAuthMethodTab('otp')}
                className={`flex-1 py-2 rounded-lg ${
                  authMethodTab === 'otp' ? 'bg-white shadow-sm' : ''
                }`}
              >
                6-Digit Gmail Code
              </button>
              <button
                onClick={() => setAuthMethodTab('password')}
                className={`flex-1 py-2 rounded-lg ${
                  authMethodTab === 'password' ? 'bg-white shadow-sm' : ''
                }`}
              >
                Admin Password
              </button>
            </div>

            {authNotice && (
              <div className="p-3 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-medium flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{authNotice}</span>
              </div>
            )}
            {authError && (
              <div className="p-3 rounded-xl bg-rose-50 text-rose-700 text-xs font-medium flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{authError}</span>
              </div>
            )}

            {authMethodTab === 'otp' ? (
              <form onSubmit={handleVerifyOtp} className="space-y-3">
                <button
                  type="button"
                  onClick={handleSendOtp}
                  disabled={authLoading}
                  className="w-full py-2.5 rounded-xl bg-sky-600 text-white text-sm font-bold hover:bg-sky-700 disabled:opacity-50"
                >
                  {authLoading
                    ? 'Sending...'
                    : otpSent
                    ? 'Resend 6-Digit Code'
                    : 'Send 6-Digit Login Code'}
                </button>
                <input
                  value={otpCodeInput}
                  onChange={(e) => setOtpCodeInput(e.target.value)}
                  placeholder="Enter 6-digit code"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm tracking-widest text-center font-bold"
                />
                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full py-2.5 rounded-xl bg-slate-900 text-white text-sm font-bold"
                >
                  Verify &amp; Unlock
                </button>
              </form>
            ) : (
              <form onSubmit={handlePasswordLogin} className="space-y-3">
                <input
                  type="password"
                  value={adminPasswordInput}
                  onChange={(e) => setAdminPasswordInput(e.target.value)}
                  placeholder="Enter server-side admin password"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full py-2.5 rounded-xl bg-slate-900 text-white text-sm font-bold"
                >
                  Unlock with Password
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {studioModalOpen && isAdmin && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-2xl rounded-3xl bg-white text-slate-900 p-6 space-y-5 max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold">Portfolio Studio</h2>
              <button
                onClick={() => setStudioModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex gap-2 border-b pb-3 text-xs font-bold">
              {[
                { id: 'profile', label: 'Profile' },
                { id: 'colors', label: 'Tab Accents' },
                { id: 'youtube', label: 'YouTube Sync' },
                { id: 'drive', label: 'Drive Status' },
              ].map((t) => (
                <button
                  key={t.id}
                  onClick={() => setStudioTab(t.id)}
                  className={`px-3 py-1.5 rounded-lg ${
                    studioTab === t.id
                      ? 'bg-sky-600 text-white'
                      : 'bg-slate-100'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {studioTab === 'profile' && (
              <div className="space-y-3">
                <input
                  value={profileDraft.name || ''}
                  onChange={(e) =>
                    setProfileDraft({ ...profileDraft, name: e.target.value })
                  }
                  placeholder="Name"
                  className="w-full px-3 py-2 rounded-xl border text-sm"
                />
                <input
                  value={profileDraft.tagline || ''}
                  onChange={(e) =>
                    setProfileDraft({
                      ...profileDraft,
                      tagline: e.target.value,
                    })
                  }
                  placeholder="Tagline"
                  className="w-full px-3 py-2 rounded-xl border text-sm"
                />
                <textarea
                  rows={3}
                  value={profileDraft.bio || ''}
                  onChange={(e) =>
                    setProfileDraft({ ...profileDraft, bio: e.target.value })
                  }
                  placeholder="Short bio"
                  className="w-full px-3 py-2 rounded-xl border text-sm"
                />
                <input
                  value={profileDraft.linkedinUrl || ''}
                  onChange={(e) =>
                    setProfileDraft({
                      ...profileDraft,
                      linkedinUrl: e.target.value,
                    })
                  }
                  placeholder="LinkedIn URL"
                  className="w-full px-3 py-2 rounded-xl border text-sm"
                />
                <button
                  onClick={saveProfileAndTheme}
                  className="px-5 py-2.5 rounded-xl bg-sky-600 text-white text-sm font-bold"
                >
                  Save &amp; Push to Drive
                </button>
              </div>
            )}

            {studioTab === 'colors' && (
              <div className="grid grid-cols-2 gap-4">
                {['home', 'stories', 'youtube', 'impact'].map((tabKey) => (
                  <label
                    key={tabKey}
                    className="flex items-center justify-between p-3 rounded-xl border text-sm font-semibold"
                  >
                    <span className="capitalize">{tabKey} Accent</span>
                    <input
                      type="color"
                      value={
                        baseTheme.tabs?.[tabKey]?.accent ||
                        PAGE_THEME_STYLES[tabKey].accent
                      }
                      onChange={(e) => updateTabAccent(tabKey, e.target.value)}
                    />
                  </label>
                ))}
                <button
                  onClick={() => pushToDrive(portfolio)}
                  className="col-span-2 px-5 py-2.5 rounded-xl bg-sky-600 text-white text-sm font-bold"
                >
                  Save Colors to Drive
                </button>
              </div>
            )}

            {studioTab === 'youtube' && (
              <div className="space-y-3">
                <input
                  value={ytDraft.channelId || ''}
                  onChange={(e) =>
                    setYtDraft({ ...ytDraft, channelId: e.target.value })
                  }
                  placeholder="YouTube Channel ID (UC...)"
                  className="w-full px-3 py-2 rounded-xl border text-sm"
                />
                <input
                  value={ytDraft.channelHandle || ''}
                  onChange={(e) =>
                    setYtDraft({ ...ytDraft, channelHandle: e.target.value })
                  }
                  placeholder="Channel Handle (@...)"
                  className="w-full px-3 py-2 rounded-xl border text-sm"
                />
                <button
                  onClick={saveProfileAndTheme}
                  className="px-5 py-2.5 rounded-xl bg-[#ff0033] text-white text-sm font-bold"
                >
                  Save YouTube Settings
                </button>
              </div>
            )}

            {studioTab === 'drive' && (
              <div className="space-y-3 text-sm">
                <div className="p-3 rounded-xl bg-slate-50 border break-all text-xs">
                  {scriptUrl}
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() =>
                      copyTextSafely(scriptUrl).then((ok) =>
                        setCopyFeedback(ok ? 'Copied!' : 'Copy failed')
                      )
                    }
                    className="px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold flex items-center gap-1.5"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>{copyFeedback || 'Copy URL'}</span>
                  </button>
                  <button
                    onClick={() => pushToDrive(portfolio)}
                    className="px-3 py-2 rounded-xl bg-sky-600 text-white text-xs font-bold flex items-center gap-1.5"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Push JSON to Drive</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {postModalOpen && editingPost && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form
            onSubmit={savePostForm}
            className="w-full max-w-lg rounded-3xl bg-white text-slate-900 p-6 space-y-3 shadow-2xl"
          >
            <h3 className="font-bold text-lg">Edit Blog / Vlog</h3>
            <input
              required
              value={editingPost.title}
              onChange={(e) =>
                setEditingPost({ ...editingPost, title: e.target.value })
              }
              placeholder="Title"
              className="w-full px-3 py-2 rounded-xl border text-sm"
            />
            <div className="flex gap-2">
              <select
                value={editingPost.type}
                onChange={(e) =>
                  setEditingPost({ ...editingPost, type: e.target.value })
                }
                className="px-3 py-2 rounded-xl border text-sm"
              >
                <option value="Blog">Blog</option>
                <option value="Vlog">Vlog</option>
              </select>
              <input
                value={editingPost.category}
                onChange={(e) =>
                  setEditingPost({ ...editingPost, category: e.target.value })
                }
                placeholder="Category"
                className="flex-1 px-3 py-2 rounded-xl border text-sm"
              />
            </div>
            <textarea
              rows={2}
              value={editingPost.summary}
              onChange={(e) =>
                setEditingPost({ ...editingPost, summary: e.target.value })
              }
              placeholder="Summary"
              className="w-full px-3 py-2 rounded-xl border text-sm"
            />
            <textarea
              rows={4}
              value={editingPost.body}
              onChange={(e) =>
                setEditingPost({ ...editingPost, body: e.target.value })
              }
              placeholder="Full content"
              className="w-full px-3 py-2 rounded-xl border text-sm"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPostModalOpen(false)}
                className="px-4 py-2 rounded-xl border text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-bold"
              >
                Save
              </button>
            </div>
          </form>
        </div>
      )}

      {activePostReader && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="w-full max-w-xl rounded-3xl bg-white text-slate-900 p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-xs font-bold text-indigo-600 uppercase">
                  {activePostReader.type} • {activePostReader.date}
                </div>
                <h3 className="text-2xl font-extrabold mt-1">
                  {activePostReader.title}
                </h3>
              </div>
              <button
                onClick={() => setActivePostReader(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm leading-relaxed text-slate-700 whitespace-pre-line">
              {activePostReader.body || activePostReader.summary}
            </p>
          </div>
        </div>
      )}

      {impactModalOpen && editingImpact && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form
            onSubmit={saveImpactForm}
            className="w-full max-w-lg rounded-3xl bg-white text-slate-900 p-6 space-y-3 shadow-2xl"
          >
            <h3 className="font-bold text-lg">Edit Social Work</h3>
            <input
              required
              value={editingImpact.title}
              onChange={(e) =>
                setEditingImpact({ ...editingImpact, title: e.target.value })
              }
              placeholder="Initiative title"
              className="w-full px-3 py-2 rounded-xl border text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                value={editingImpact.cause}
                onChange={(e) =>
                  setEditingImpact({ ...editingImpact, cause: e.target.value })
                }
                placeholder="Cause"
                className="px-3 py-2 rounded-xl border text-sm"
              />
              <input
                type="number"
                value={editingImpact.hours}
                onChange={(e) =>
                  setEditingImpact({
                    ...editingImpact,
                    hours: Number(e.target.value || 0),
                  })
                }
                placeholder="Hours"
                className="px-3 py-2 rounded-xl border text-sm"
              />
            </div>
            <textarea
              rows={3}
              value={editingImpact.summary}
              onChange={(e) =>
                setEditingImpact({ ...editingImpact, summary: e.target.value })
              }
              placeholder="Summary"
              className="w-full px-3 py-2 rounded-xl border text-sm"
            />
            <input
              value={editingImpact.impact}
              onChange={(e) =>
                setEditingImpact({ ...editingImpact, impact: e.target.value })
              }
              placeholder="Outcome / Impact"
              className="w-full px-3 py-2 rounded-xl border text-sm"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setImpactModalOpen(false)}
                className="px-4 py-2 rounded-xl border text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-teal-700 text-white text-sm font-bold"
              >
                Save
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
