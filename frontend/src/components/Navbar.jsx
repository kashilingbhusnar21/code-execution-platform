import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../services/api';

export default function Navbar() {
  const location = useLocation();
  const navigate = useNavigate();
  const isAuth = api.isAuthenticated();
  const user = api.getUser();

  const handleLogout = () => {
    api.logout();
    navigate('/login');
  };

  const navLinks = [
    {
      name: 'DSA Library',
      path: '/problems',
      active: location.pathname.startsWith('/problems'),
      icon: (
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <polyline points="16 18 22 12 16 6" />
          <polyline points="8 6 2 12 8 18" />
        </svg>
      ),
    },
    {
      name: 'Code Editor',
      path: '/editor',
      active: location.pathname === '/editor',
      icon: (
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
          <line x1="8" y1="21" x2="16" y2="21" />
          <line x1="12" y1="17" x2="12" y2="21" />
        </svg>
      ),
    },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[#30363D] bg-[#0D1117]/90 backdrop-blur-md">
      <div className="mx-auto flex h-14 w-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand / Logo + Navigation */}
        <div className="flex items-center gap-6">
          <Link to="/problems" className="flex items-center gap-2.5 group">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#30363D] bg-[#161B22] text-[#58A6FF] shadow-sm transition-colors group-hover:border-[#58A6FF]/60 group-hover:bg-[#1C2128]">
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M16 18l6-6-6-6" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M8 6l-6 6 6 6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-semibold tracking-tight text-[#E6EDF3] group-hover:text-white transition-colors">
                  CodeArena
                </span>
                <span className="rounded-md border border-[#30363D] bg-[#161B22] px-1.5 py-0.5 text-[10px] font-medium tracking-wide text-[#8B949E]">
                  DSA
                </span>
              </div>
              <p className="text-[10px] text-[#8B949E] tracking-tight -mt-0.5 hidden sm:block">
                Built by Kashiling Bhusnar
              </p>
            </div>
          </Link>

          {/* Nav Links */}
          <nav className="flex items-center gap-1 border-l border-[#30363D] pl-4 sm:pl-6">
            {navLinks.map((link) => (
              <Link
                key={link.name}
                to={link.path}
                className={`flex items-center gap-2 rounded-md px-3 py-1.5 text-xs font-medium transition-all ${
                  link.active
                    ? 'border border-[#30363D] bg-[#161B22] text-[#E6EDF3] shadow-sm'
                    : 'text-[#8B949E] hover:bg-[#161B22]/60 hover:text-[#E6EDF3]'
                }`}
              >
                <span className={link.active ? 'text-[#58A6FF]' : 'text-[#8B949E]'}>{link.icon}</span>
                <span>{link.name}</span>
              </Link>
            ))}
          </nav>
        </div>

        {/* User Auth Info & Logout / Login */}
        <div className="flex items-center gap-3">
          {isAuth ? (
            <div className="flex items-center gap-3">
              <div className="hidden sm:flex flex-col text-right">
                <span className="text-xs font-medium text-[#E6EDF3] leading-none">{user?.username || 'Developer'}</span>
                <span className="text-[10px] text-[#8B949E] truncate max-w-[140px] mt-0.5 leading-none">{user?.email}</span>
              </div>
              <button
                onClick={handleLogout}
                className="rounded-md border border-[#30363D] bg-[#161B22] px-2.5 py-1.5 text-xs font-medium text-[#8B949E] hover:border-[#F85149]/40 hover:bg-[#F85149]/10 hover:text-[#F85149] transition-all"
              >
                Sign Out
              </button>
            </div>
          ) : (
            <Link
              to="/login"
              className="rounded-md border border-[#30363D] bg-[#161B22] px-3 py-1.5 text-xs font-medium text-[#58A6FF] hover:border-[#58A6FF]/50 hover:bg-[#1C2128] transition-all"
            >
              Sign In
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
