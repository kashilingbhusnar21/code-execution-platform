import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import FeedbackModal from './FeedbackModal';

export default function Navbar() {
  const location = useLocation();
  const navigate = useNavigate();
  const isAuth = api.isAuthenticated();
  const [user, setUser] = useState(() => api.getUser());
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    if (!isAuth || user?.role) return;
    let active = true;
    api.getUserInfo()
      .then((info) => {
        if (!active || !info) return;
        const updated = {
          userId: info.userId,
          username: info.username,
          email: info.email,
          role: info.role || 'USER',
        };
        localStorage.setItem('user', JSON.stringify(updated));
        setUser(updated);
      })
      .catch(() => {});
    return () => { active = false; };
  }, [isAuth, user?.role]);

  const handleLogout = () => {
    setMenuOpen(false);
    setMobileOpen(false);
    api.logout();
    navigate('/login');
  };

  useEffect(() => {
    setMenuOpen(false);
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        setMobileOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onClickOutside);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const navLinks = [
    {
      name: 'Dashboard',
      path: '/home',
      active: location.pathname === '/' || location.pathname === '/home',
      icon: (
        <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
          <polyline points="9 22 9 12 15 12 15 22" />
        </svg>
      ),
    },
    {
      name: 'Problems',
      path: '/problems',
      active: location.pathname.startsWith('/problems'),
      icon: (
        <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <polyline points="16 18 22 12 16 6" />
          <polyline points="8 6 2 12 8 18" />
        </svg>
      ),
    },
    {
      name: 'Patterns',
      path: '/patterns',
      active: location.pathname.startsWith('/patterns'),
      icon: (
        <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="3" y="3" width="7" height="7" rx="1" />
          <rect x="14" y="3" width="7" height="7" rx="1" />
          <rect x="3" y="14" width="7" height="7" rx="1" />
          <rect x="14" y="14" width="7" height="7" rx="1" />
        </svg>
      ),
    },
    {
      name: 'Companies',
      path: '/companies',
      active: location.pathname.startsWith('/companies'),
      icon: (
        <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="3" y="7" width="18" height="14" rx="2" />
          <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
        </svg>
      ),
    },
    {
      name: 'Mocks',
      path: '/mock-tests',
      active: location.pathname.startsWith('/mock-tests'),
      icon: (
        <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="13" r="8" />
          <path d="M12 9v4l2.5 1.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M9 2h6" strokeLinecap="round" />
        </svg>
      ),
    },
    {
      name: 'Rankings',
      path: '/leaderboard',
      active: location.pathname.startsWith('/leaderboard'),
      icon: (
        <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4z" />
          <path d="M7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3" />
        </svg>
      ),
    },
    {
      name: 'Editor',
      path: '/editor',
      active: location.pathname === '/editor',
      icon: (
        <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
          <line x1="8" y1="21" x2="16" y2="21" />
          <line x1="12" y1="17" x2="12" y2="21" />
        </svg>
      ),
    },
  ];

  const displayName = user?.username || 'Developer';
  const initial = displayName.charAt(0).toUpperCase();

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-xl">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Left: Brand */}
        <Link to="/home" className="flex items-center gap-2.5 shrink-0 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-sky-500/30 bg-sky-500/10 text-sky-400 shadow-lg shadow-sky-500/10 transition-all group-hover:border-sky-400/60 group-hover:bg-sky-500/20">
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M16 18l6-6-6-6" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M8 6l-6 6 6 6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <div className="flex flex-col leading-tight">
            <div className="flex items-center gap-2">
              <span className="text-lg font-bold tracking-tight text-white group-hover:text-sky-300 transition-colors leading-none">
                CodeArena
              </span>
              <span className="hidden lg:inline-flex rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-cyan-300 leading-none">
                Placement Prep
              </span>
            </div>
          </div>
        </Link>

        {/* Center: Primary Navigation */}
        <nav className="hidden md:flex items-center gap-1 rounded-xl border border-slate-800/80 bg-slate-900/60 p-1">
          {navLinks.map((link) => (
            <Link
              key={link.name}
              to={link.path}
              className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-all ${
                link.active
                  ? 'bg-sky-500/20 text-white ring-1 ring-sky-400/40 shadow-sm shadow-sky-500/15'
                  : 'text-slate-100/90 hover:bg-slate-800/80 hover:text-white'
              }`}
            >
              <span className={link.active ? 'text-sky-300' : 'text-slate-200'}>{link.icon}</span>
              <span>{link.name}</span>
            </Link>
          ))}
        </nav>

        {/* Right: User Menu (Desktop) + Hamburger (Mobile) */}
        <div className="flex items-center gap-2 shrink-0">
          {isAuth ? (
            <div className="relative hidden md:block" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/70 pl-1.5 pr-2.5 py-1 text-left transition-all hover:border-slate-700 hover:bg-slate-800/80"
                aria-expanded={menuOpen}
                aria-haspopup="menu"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-sky-500 to-cyan-400 text-xs font-bold text-slate-950">
                  {initial}
                </span>
                <span className="max-w-[110px] truncate text-xs font-semibold leading-normal text-slate-100">
                  {displayName}
                </span>
                <svg
                  className={`h-3.5 w-3.5 text-slate-400 transition-transform ${menuOpen ? 'rotate-180' : ''}`}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-60 overflow-hidden rounded-xl border border-slate-800 bg-slate-900/95 p-1.5 shadow-2xl shadow-black/50 backdrop-blur-xl"
                >
                  <div className="border-b border-slate-800 px-3 py-2.5 mb-1">
                    <p className="text-xs font-semibold leading-normal text-white truncate">{displayName}</p>
                    <p className="text-[11px] leading-normal text-slate-400 break-all">{user?.email}</p>
                  </div>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      setFeedbackOpen(true);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-cyan-300 transition-colors hover:bg-cyan-500/10 hover:text-cyan-200"
                  >
                    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    <span>Send Feedback</span>
                  </button>
                  {user?.role === 'ADMIN' && (
                    <Link
                      to="/admin"
                      role="menuitem"
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-violet-300 transition-colors hover:bg-violet-500/10 hover:text-violet-200"
                    >
                      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M12 2l7 4v6c0 5-3.5 9.5-7 10-3.5-.5-7-5-7-10V6l7-4z" />
                      </svg>
                      <span>Admin Control</span>
                    </Link>
                  )}
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-rose-300 transition-colors hover:bg-rose-500/10 hover:text-rose-200"
                  >
                    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                      <polyline points="16 17 21 12 16 7" />
                      <line x1="21" y1="12" x2="9" y2="12" />
                    </svg>
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link
              to="/login"
              className="hidden md:inline-flex rounded-xl border border-sky-500/30 bg-sky-500/15 px-3.5 py-1.5 text-xs font-semibold text-sky-200 transition-all hover:border-sky-400/50 hover:bg-sky-500/25 hover:text-white"
            >
              Sign In
            </Link>
          )}

          {/* Mobile Hamburger Button */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex md:hidden items-center justify-center rounded-xl border border-slate-800 bg-slate-900/70 p-2 text-slate-300 hover:border-slate-700 hover:text-white transition-all"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? (
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            ) : (
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-slate-800/80 bg-slate-950/95 px-4 py-3 backdrop-blur-xl">
          <nav className="space-y-1">
            {navLinks.map((link) => (
              <Link
                key={link.name}
                to={link.path}
                className={`flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all ${
                  link.active
                    ? 'border border-sky-500/40 bg-sky-500/15 text-white'
                    : 'text-slate-100/90 hover:bg-slate-900 hover:text-white'
                }`}
              >
                <span className={link.active ? 'text-sky-300' : 'text-slate-200'}>{link.icon}</span>
                <span>{link.name}</span>
              </Link>
            ))}
            {isAuth && (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  setFeedbackOpen(true);
                }}
                className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-cyan-300 hover:bg-cyan-500/10"
              >
                <span>Send Feedback</span>
              </button>
            )}
            {isAuth && user?.role === 'ADMIN' && (
              <Link
                to="/admin"
                className="flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-violet-300 hover:bg-violet-500/10"
              >
                <span>Admin Control</span>
              </Link>
            )}
          </nav>

          <div className="mt-3 border-t border-slate-800/80 pt-3">
            {isAuth ? (
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-sky-500 to-cyan-400 text-xs font-bold text-slate-950">
                    {initial}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold leading-normal text-white truncate">{displayName}</p>
                    <p className="text-[11px] leading-normal text-slate-400 truncate">{user?.email}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="shrink-0 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className="block w-full rounded-xl border border-sky-500/30 bg-sky-500/15 py-2.5 text-center text-sm font-semibold text-sky-200 hover:bg-sky-500/25"
              >
                Sign In
              </Link>
            )}
          </div>
        </div>
      )}
      <FeedbackModal isOpen={feedbackOpen} onClose={() => setFeedbackOpen(false)} />
    </header>
  );
}
