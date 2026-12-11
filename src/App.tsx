import { useCallback, useEffect, useState } from 'react';
import { CampusMapSection } from './components/CampusMapSection';
import { ClassroomsSection } from './components/ClassroomsSection';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HackathonsSection } from './components/HackathonsSection';
import { LostFoundSection } from './components/LostFoundSection';
import { NoticesSection } from './components/NoticesSection';
import { OverviewSection } from './components/OverviewSection';
import { StudentProfileModal } from './components/StudentProfileModal';
import { TopBar } from './components/TopBar';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import {
  fetchCampusNotices,
  fetchClassroomChecks,
  fetchHackathonPosts,
  fetchLostFoundItems,
  seedStarterCampusBoard,
} from './services/campusFirestore';
import type {
  CampusNotice,
  ClassroomStatusCheck,
  HackathonPost,
  LostFoundItem,
  PortalTab,
} from './types/campus';

function CampusPortalShell() {
  const { user, profile, isAdmin, authError } = useAuth();
  const [activeTab, setActiveTab] = useState<PortalTab>('overview');
  const [profileOpen, setProfileOpen] = useState(false);

  // Live Firestore collections
  const [notices, setNotices] = useState<CampusNotice[]>([]);
  const [lostFoundItems, setLostFoundItems] = useState<LostFoundItem[]>([]);
  const [hackathonPosts, setHackathonPosts] = useState<HackathonPost[]>([]);
  const [classroomChecks, setClassroomChecks] = useState<
    ClassroomStatusCheck[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);

  // Cross-section navigation state
  const [selectedNotice, setSelectedNotice] = useState<CampusNotice | null>(
    null,
  );
  const [mapBuildingName, setMapBuildingName] = useState<string | null>(null);
  const [classroomBuildingFilter, setClassroomBuildingFilter] =
    useState<string>('');

  const loadAllCampusData = useCallback(async () => {
    setLoadError(null);
    try {
      const [n, lf, hp, cc] = await Promise.all([
        fetchCampusNotices(),
        fetchLostFoundItems(),
        fetchHackathonPosts(),
        fetchClassroomChecks(),
      ]);
      setNotices(n);
      setLostFoundItems(lf);
      setHackathonPosts(hp);
      setClassroomChecks(cc);
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : 'Unable to load campus board data.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAllCampusData();
  }, [loadAllCampusData]);

  const handleSeedBoard = async () => {
    if (!user || !isAdmin) return;
    setSeeding(true);
    try {
      await seedStarterCampusBoard(
        user.uid,
        profile?.displayName || user.displayName || 'AU Campus Coordinator',
      );
      await loadAllCampusData();
    } finally {
      setSeeding(false);
    }
  };

  const handleNavigate = (tab: PortalTab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleJumpToBuildingOnMap = (buildingName: string) => {
    setMapBuildingName(buildingName);
    setActiveTab('campus-map');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenClassroomsForBuilding = (buildingName: string) => {
    setClassroomBuildingFilter(buildingName);
    setActiveTab('classrooms');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenNoticeFromOverview = (notice: CampusNotice) => {
    setSelectedNotice(notice);
    setActiveTab('notices');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5] text-[#161614]">
      <TopBar
        activeTab={activeTab}
        onNavigate={handleNavigate}
        onOpenProfile={() => setProfileOpen(true)}
      />

      <main className="flex-1 max-w-[1200px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        {(authError || loadError) && (
          <div className="mb-6 bg-[#FAF1F2] border border-[#E6D4D6] rounded-xl px-5 py-3.5 text-xs text-[#7A1C24] flex items-center justify-between gap-4">
            <span>{authError || loadError}</span>
            <button
              type="button"
              onClick={() => void loadAllCampusData()}
              className="font-medium underline cursor-pointer shrink-0"
            >
              Retry
            </button>
          </div>
        )}

        {activeTab === 'overview' && (
          <OverviewSection
            notices={notices}
            lostFoundItems={lostFoundItems}
            hackathonPosts={hackathonPosts}
            loading={loading}
            isAdmin={isAdmin}
            seeding={seeding}
            onSeedBoard={handleSeedBoard}
            onNavigate={handleNavigate}
            onOpenNotice={handleOpenNoticeFromOverview}
          />
        )}

        {activeTab === 'notices' && (
          <NoticesSection
            notices={notices}
            loading={loading}
            selectedNotice={selectedNotice}
            onSelectNotice={setSelectedNotice}
            onRefresh={async () => {
              const next = await fetchCampusNotices();
              setNotices(next);
            }}
          />
        )}

        {activeTab === 'lost-found' && (
          <LostFoundSection
            items={lostFoundItems}
            loading={loading}
            onRefresh={async () => {
              const next = await fetchLostFoundItems();
              setLostFoundItems(next);
            }}
            onJumpToBuilding={handleJumpToBuildingOnMap}
          />
        )}

        {activeTab === 'classrooms' && (
          <ClassroomsSection
            checks={classroomChecks}
            initialBuildingFilter={classroomBuildingFilter}
            onClearBuildingFilter={() => setClassroomBuildingFilter('')}
            onRefreshChecks={async () => {
              const next = await fetchClassroomChecks();
              setClassroomChecks(next);
            }}
            onJumpToBuilding={handleJumpToBuildingOnMap}
          />
        )}

        {activeTab === 'campus-map' && (
          <CampusMapSection
            selectedBuildingName={mapBuildingName}
            lostFoundItems={lostFoundItems}
            onSelectBuilding={setMapBuildingName}
            onOpenClassroomsForBuilding={handleOpenClassroomsForBuilding}
            onOpenLostFound={() => handleNavigate('lost-found')}
          />
        )}

        {activeTab === 'hackathons' && (
          <HackathonsSection
            posts={hackathonPosts}
            loading={loading}
            onRefresh={async () => {
              const next = await fetchHackathonPosts();
              setHackathonPosts(next);
            }}
          />
        )}
      </main>

      <footer className="border-t border-[#E6E0D6] bg-white mt-16">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#5C5953]">
          <div>
            <p className="font-serif text-sm font-semibold text-[#161614]">
              Andhra University Campus Portal
            </p>
            <p className="mt-1">
              Waltair Uplands, Visakhapatnam, Andhra Pradesh 530003
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => handleNavigate('notices')}
              className="hover:text-[#161614] cursor-pointer"
            >
              Notices
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('lost-found')}
              className="hover:text-[#161614] cursor-pointer"
            >
              Lost &amp; Found
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('classrooms')}
              className="hover:text-[#161614] cursor-pointer"
            >
              Classrooms
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('campus-map')}
              className="hover:text-[#161614] cursor-pointer"
            >
              Campus Map
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('hackathons')}
              className="hover:text-[#161614] cursor-pointer"
            >
              Hackathons
            </button>
          </div>
        </div>
      </footer>

      <StudentProfileModal
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <CampusPortalShell />
      </AuthProvider>
    </ErrorBoundary>
  );
}
