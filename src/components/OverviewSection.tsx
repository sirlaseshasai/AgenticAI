import { ArrowRight, BookOpen, Compass, MapPin, Search, Users } from 'lucide-react';
import { AU_CAMPUS_IMAGES } from '../data/auCampusDirectory';
import { formatTimestamp } from '../utils/dates';
import type {
  CampusNotice,
  HackathonPost,
  LostFoundItem,
  PortalTab,
} from '../types/campus';
import { CampusImage } from './CampusImage';

interface OverviewSectionProps {
  notices: CampusNotice[];
  lostFoundItems: LostFoundItem[];
  hackathonPosts: HackathonPost[];
  loading: boolean;
  isAdmin: boolean;
  seeding: boolean;
  onSeedBoard: () => Promise<void>;
  onNavigate: (tab: PortalTab) => void;
  onOpenNotice: (notice: CampusNotice) => void;
}

export function OverviewSection({
  notices,
  lostFoundItems,
  hackathonPosts,
  loading,
  isAdmin,
  seeding,
  onSeedBoard,
  onNavigate,
  onOpenNotice,
}: OverviewSectionProps) {
  const openLostCount = lostFoundItems.filter((i) => i.status === 'open').length;
  const recruitingCount = hackathonPosts.filter(
    (p) => p.status === 'recruiting',
  ).length;

  const pinnedNotices = notices.filter((n) => n.isPinned).slice(0, 2);
  const recentNotices = notices.slice(0, 4);
  const isBoardEmpty =
    !loading &&
    notices.length === 0 &&
    lostFoundItems.length === 0 &&
    hackathonPosts.length === 0;

  return (
    <div className="space-y-14">
      {/* Institutional Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch pt-4">
        <div className="lg:col-span-6 flex flex-col justify-between py-2">
          <div>
            <p className="text-xs font-mono uppercase tracking-widest text-[#7A1C24] mb-4">
              Waltair, Visakhapatnam · Est. 1926
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl font-semibold tracking-tight text-[#161614] leading-[1.12] max-w-xl">
              Andhra University Student Campus Hub
            </h1>
            <p className="mt-5 text-base text-[#5C5953] leading-relaxed max-w-[58ch]">
              Check university exam circulars and live student updates, track
              lost belongings across campus buildings, inspect classroom
              availability, navigate Waltair blocks, and form hackathon teams.
            </p>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => onNavigate('notices')}
              className="px-5 py-2.5 text-sm font-medium bg-[#7A1C24] text-white rounded-lg hover:bg-[#61151C] transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>Browse Notices &amp; Updates</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('campus-map')}
              className="px-5 py-2.5 text-sm font-medium text-[#161614] bg-white border border-[#D9D2C5] rounded-lg hover:bg-[#F2EFE9] transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
            >
              <MapPin className="w-4 h-4 text-[#1B4965]" />
              <span>Open Campus Map</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-6 flex flex-col">
          <div className="flex-1 min-h-[260px] lg:min-h-[360px] rounded-xl overflow-hidden border border-[#E6E0D6] bg-[#EFECE5]">
            <CampusImage
              src={AU_CAMPUS_IMAGES.hero}
              alt="Andhra University heritage main building overlooking the Bay of Bengal in Visakhapatnam"
              fallbackTitle="Andhra University Heritage Campus"
              className="w-full h-full lg:h-full object-cover"
            />
          </div>
          <p className="text-xs font-serif italic text-[#6B675F] mt-2.5">
            Fig. 1 — Main heritage quadrangle and coastal ridge, Andhra
            University Waltair Campus.
          </p>
        </div>
      </section>

      {/* Full-Width 4-Column Quick-Jump Campus Strip */}
      <section aria-label="Campus portal directory modules">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-[#E6E0D6] rounded-xl bg-white divide-y sm:divide-y-0 sm:divide-x divide-[#ECE7DE] overflow-hidden">
          <button
            type="button"
            onClick={() => onNavigate('notices')}
            className="p-6 text-left hover:bg-[#FAF8F5] transition-colors cursor-pointer group"
          >
            <div className="flex items-center justify-between text-xs font-mono text-[#5C5953] mb-2">
              <span>01. Circulars</span>
              <span className="tabular-nums text-[#7A1C24] font-medium">
                {notices.length} active
              </span>
            </div>
            <p className="font-serif text-lg font-semibold text-[#161614] group-hover:text-[#7A1C24] transition-colors">
              Notices &amp; Updates
            </p>
            <p className="text-xs text-[#5C5953] mt-1.5 leading-relaxed">
              Exam schedules, library hours, placement drives, and campus
              events.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('lost-found')}
            className="p-6 text-left hover:bg-[#FAF8F5] transition-colors cursor-pointer group"
          >
            <div className="flex items-center justify-between text-xs font-mono text-[#5C5953] mb-2">
              <span>02. Recovery</span>
              <span className="tabular-nums text-[#7A1C24] font-medium">
                {openLostCount} open
              </span>
            </div>
            <p className="font-serif text-lg font-semibold text-[#161614] group-hover:text-[#7A1C24] transition-colors">
              Lost &amp; Found
            </p>
            <p className="text-xs text-[#5C5953] mt-1.5 leading-relaxed">
              Report misplaced ID cards, electronics, and coordinate private
              handovers.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('classrooms')}
            className="p-6 text-left hover:bg-[#FAF8F5] transition-colors cursor-pointer group"
          >
            <div className="flex items-center justify-between text-xs font-mono text-[#5C5953] mb-2">
              <span>03. Spaces</span>
              <span className="tabular-nums text-[#1B4965] font-medium">
                10 rooms
              </span>
            </div>
            <p className="font-serif text-lg font-semibold text-[#161614] group-hover:text-[#7A1C24] transition-colors">
              Classrooms &amp; Labs
            </p>
            <p className="text-xs text-[#5C5953] mt-1.5 leading-relaxed">
              Find lecture halls, computing labs, capacities, and live check-in
              status.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('hackathons')}
            className="p-6 text-left hover:bg-[#FAF8F5] transition-colors cursor-pointer group"
          >
            <div className="flex items-center justify-between text-xs font-mono text-[#5C5953] mb-2">
              <span>04. Teams</span>
              <span className="tabular-nums text-[#1B4965] font-medium">
                {recruitingCount} recruiting
              </span>
            </div>
            <p className="font-serif text-lg font-semibold text-[#161614] group-hover:text-[#7A1C24] transition-colors">
              Hackathon Partners
            </p>
            <p className="text-xs text-[#5C5953] mt-1.5 leading-relaxed">
              Match with CSE, ECE, and design students for upcoming sprints.
            </p>
          </button>
        </div>
      </section>

      {/* Admin Starter Seed Prompt when Firestore Board is Empty */}
      {isBoardEmpty && isAdmin && (
        <section className="bg-white border border-[#E6E0D6] rounded-xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div>
            <p className="text-xs font-mono text-[#7A1C24] mb-1">
              Coordinator Setup
            </p>
            <h2 className="font-serif text-xl font-semibold text-[#161614]">
              Initialize the Andhra University Campus Board
            </h2>
            <p className="text-sm text-[#5C5953] mt-1 max-w-xl">
              Publish initial exam circulars, library hours, sample lost &amp;
              found items, and hackathon team listings into Firestore for all
              students.
            </p>
          </div>
          <button
            type="button"
            disabled={seeding}
            onClick={() => void onSeedBoard()}
            className="px-5 py-2.5 text-sm font-medium bg-[#7A1C24] text-white rounded-lg hover:bg-[#61151C] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
          >
            {seeding ? 'Publishing...' : 'Publish Starter Campus Board'}
          </button>
        </section>
      )}

      {/* Editorial Front Page: Lead Notices & Campus Visual Spotlights */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left 7 columns: Pinned & Latest Campus Bulletins */}
        <div className="lg:col-span-7 space-y-6">
          <div className="flex items-baseline justify-between border-b border-[#E6E0D6] pb-3">
            <h2 className="font-serif text-2xl font-semibold text-[#161614]">
              Latest Bulletins &amp; Circulars
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('notices')}
              className="text-xs font-medium text-[#7A1C24] hover:underline cursor-pointer whitespace-nowrap shrink-0"
            >
              All notices
            </button>
          </div>

          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className="h-24 bg-white border border-[#ECE7DE] rounded-xl animate-pulse"
                />
              ))}
            </div>
          ) : recentNotices.length === 0 ? (
            <div className="bg-white border border-[#E6E0D6] rounded-xl p-8 text-center">
              <BookOpen
                className="w-7 h-7 mx-auto text-[#7A1C24] mb-3"
                strokeWidth={1.5}
              />
              <h3 className="font-serif text-lg font-semibold text-[#161614]">
                No campus bulletins published yet
              </h3>
              <p className="text-sm text-[#5C5953] mt-1.5 max-w-md mx-auto">
                Sign in with your university Google account to share a campus
                update or official circular.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('notices')}
                className="mt-5 px-4 py-2 text-sm font-medium bg-[#7A1C24] text-white rounded-lg hover:bg-[#61151C] transition-colors cursor-pointer"
              >
                Open Notice Board
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#ECE7DE] bg-white border border-[#E6E0D6] rounded-xl overflow-hidden">
              {(pinnedNotices.length > 0 ? pinnedNotices : recentNotices.slice(0, 1)).map(
                (lead) => (
                  <button
                    key={lead.id}
                    type="button"
                    onClick={() => onOpenNotice(lead)}
                    className="w-full text-left p-6 hover:bg-[#FAF8F5] transition-colors cursor-pointer block"
                  >
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#5C5953] mb-2">
                      <span className="font-medium text-[#7A1C24]">
                        {lead.category}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{lead.department}</span>
                      {lead.referenceCode && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            {lead.referenceCode}
                          </span>
                        </>
                      )}
                      {lead.isPinned && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-medium text-[#161614]">
                            Pinned
                          </span>
                        </>
                      )}
                    </div>
                    <h3 className="font-serif text-xl font-semibold text-[#161614] leading-snug">
                      {lead.title}
                    </h3>
                    <p className="text-sm text-[#5C5953] mt-2 leading-relaxed line-clamp-2">
                      {lead.summary}
                    </p>
                  </button>
                ),
              )}

              {recentNotices
                .filter((n) => !pinnedNotices.some((p) => p.id === n.id))
                .slice(0, 3)
                .map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onOpenNotice(item)}
                    className="w-full text-left px-6 py-4 hover:bg-[#FAF8F5] transition-colors cursor-pointer flex items-start justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#5C5953] mb-1">
                        <span className="font-medium text-[#1B4965]">
                          {item.category}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{item.department}</span>
                      </div>
                      <h4 className="text-sm font-semibold text-[#161614] truncate">
                        {item.title}
                      </h4>
                    </div>
                    <span className="text-xs font-mono tabular-nums text-[#6B675F] shrink-0 pt-1">
                      {formatTimestamp(item.createdAt)}
                    </span>
                  </button>
                ))}
            </div>
          )}
        </div>

        {/* Right 5 columns: Campus Visual Features */}
        <div className="lg:col-span-5 space-y-6">
          <div className="flex items-baseline justify-between border-b border-[#E6E0D6] pb-3">
            <h2 className="font-serif text-2xl font-semibold text-[#161614]">
              Campus Spaces
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('campus-map')}
              className="text-xs font-medium text-[#1B4965] hover:underline cursor-pointer whitespace-nowrap shrink-0"
            >
              Interactive map
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-6">
            <article className="bg-white border border-[#E6E0D6] rounded-xl overflow-hidden">
              <div className="aspect-4/3 bg-[#EFECE5] overflow-hidden">
                <CampusImage
                  src={AU_CAMPUS_IMAGES.library}
                  alt="Dr. V.S. Krishna Memorial Library quadrangle with students"
                  fallbackTitle="Dr. V.S. Krishna Memorial Library"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-5">
                <p className="text-xs text-[#5C5953] mb-1">
                  North Campus · Open 07:30 – 22:00
                </p>
                <h3 className="font-serif text-lg font-semibold text-[#161614]">
                  Dr. V.S. Krishna Memorial Library
                </h3>
                <p className="text-xs text-[#5C5953] mt-1.5 leading-relaxed">
                  Digital journal terminals, reading halls, and competitive exam
                  preparation wings.
                </p>
                <div className="mt-4 flex items-center gap-4">
                  <button
                    type="button"
                    onClick={() => onNavigate('classrooms')}
                    className="text-xs font-medium text-[#7A1C24] hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Search className="w-3.5 h-3.5" />
                    <span>Check reading rooms</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('campus-map')}
                    className="text-xs font-medium text-[#1B4965] hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Compass className="w-3.5 h-3.5" />
                    <span>Locate building</span>
                  </button>
                </div>
              </div>
            </article>

            <article className="bg-white border border-[#E6E0D6] rounded-xl overflow-hidden">
              <div className="aspect-4/3 bg-[#EFECE5] overflow-hidden">
                <CampusImage
                  src={AU_CAMPUS_IMAGES.hackathon}
                  alt="Andhra University students collaborating in the innovation makerspace"
                  fallbackTitle="AU Innovation & Incubation Hub"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-5">
                <p className="text-xs text-[#5C5953] mb-1">
                  Engineering South · a-hub Makerspace
                </p>
                <h3 className="font-serif text-lg font-semibold text-[#161614]">
                  Hackathon &amp; Builder Collaboration
                </h3>
                <p className="text-xs text-[#5C5953] mt-1.5 leading-relaxed">
                  Find cross-departmental teammates across CSE, ECE, Mechanical,
                  and Design.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('hackathons')}
                  className="mt-4 text-xs font-medium text-[#7A1C24] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>Browse recruiting teams</span>
                </button>
              </div>
            </article>
          </div>
        </div>
      </section>
    </div>
  );
}
