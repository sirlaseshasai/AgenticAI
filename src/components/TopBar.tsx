import { useAuth } from '../contexts/AuthContext';
import type { PortalTab } from '../types/campus';

interface TopBarProps {
  activeTab: PortalTab;
  onNavigate: (tab: PortalTab) => void;
  onOpenProfile: () => void;
}

const NAV_ITEMS: { id: PortalTab; label: string }[] = [
  { id: 'notices', label: 'Notices' },
  { id: 'lost-found', label: 'Lost & Found' },
  { id: 'classrooms', label: 'Classrooms' },
  { id: 'campus-map', label: 'Campus Map' },
  { id: 'hackathons', label: 'Hackathons' },
];

export function TopBar({ activeTab, onNavigate, onOpenProfile }: TopBarProps) {
  const { user, profile, authReady, authBusy, signIn } = useAuth();

  const handlePrimaryAction = () => {
    if (user) {
      onOpenProfile();
    } else {
      void signIn();
    }
  };

  const firstName =
    profile?.displayName?.split(' ')[0] ||
    user?.displayName?.split(' ')[0] ||
    'Profile';

  return (
    <header className="sticky top-0 z-40 bg-[#FAF8F5]/95 backdrop-blur-sm border-b border-[#E6E0D6]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('overview')}
          className="font-serif text-lg sm:text-xl font-semibold tracking-tight text-[#161614] hover:text-[#7A1C24] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#7A1C24]"
        >
          Andhra University
        </button>

        {/* Zone 2: 5 Single-line Navigation Links */}
        <nav
          aria-label="Primary campus navigation"
          className="hidden md:flex items-center gap-6"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 border-b-2 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#7A1C24] ${
                  isActive
                    ? 'text-[#7A1C24] border-[#7A1C24]'
                    : 'text-[#5C5953] border-transparent hover:text-[#161614] hover:border-[#D6CEBE]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 Primary Action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            disabled={!authReady || authBusy}
            onClick={handlePrimaryAction}
            className={`px-4 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7A1C24] disabled:opacity-60 ${
              user
                ? 'bg-[#F2EFE9] text-[#161614] border border-[#D9D2C5] hover:bg-[#EAE5DC]'
                : 'bg-[#7A1C24] text-white hover:bg-[#61151C]'
            }`}
          >
            {user ? firstName : authBusy ? 'Signing in...' : 'Student Sign In'}
          </button>
        </div>
      </div>

      {/* Compact Mobile Navigation Row */}
      <nav
        aria-label="Mobile campus navigation"
        className="md:hidden border-t border-[#ECE7DE] px-4 py-2 flex items-center gap-5 overflow-x-auto"
      >
        <button
          type="button"
          onClick={() => onNavigate('overview')}
          className={`text-xs font-medium whitespace-nowrap shrink-0 py-1 border-b-2 ${
            activeTab === 'overview'
              ? 'text-[#7A1C24] border-[#7A1C24]'
              : 'text-[#5C5953] border-transparent'
          }`}
        >
          Overview
        </button>
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`text-xs font-medium whitespace-nowrap shrink-0 py-1 border-b-2 ${
                isActive
                  ? 'text-[#7A1C24] border-[#7A1C24]'
                  : 'text-[#5C5953] border-transparent'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
