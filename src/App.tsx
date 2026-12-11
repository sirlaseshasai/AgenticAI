import { useCallback, useEffect, useState } from 'react';
import { CampusChatbot } from './components/CampusChatbot';
import { CampusMapSection } from './components/CampusMapSection';
import { ClassroomsSection } from './components/ClassroomsSection';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HackathonsSection } from './components/HackathonsSection';
import { LostFoundSection } from './components/LostFoundSection';
import { NoticesSection } from './components/NoticesSection';
import { OverviewSection } from './components/OverviewSection';
import { TopBar } from './components/TopBar';
import {
  STARTER_HACKATHON_POSTS,
  STARTER_LOST_FOUND,
  STARTER_NOTICES,
} from './data/auStarterBoard';
import {
  fetchCampusNotices,
  fetchClassroomChecks,
  fetchHackathonPosts,
  fetchLostFoundItems,
} from './services/campusFirestore';
import {
  getHackathonStatusOverrides,
  getLocalHackathons,
  getLocalLostFound,
  getLocalNotices,
  getLocalRoomChecks,
  getResolvedIds,
} from './services/localBoardStore';
import type {
  CampusNotice,
  ClassroomStatusCheck,
  HackathonPost,
  LostFoundItem,
  PortalTab,
} from './types/campus';

function CampusPortalShell() {
  const [activeTab, setActiveTab] = useState<PortalTab>('overview');
  const [chatOpen, setChatOpen] = useState(false);

  const [notices, setNotices] = useState<CampusNotice[]>(STARTER_NOTICES);
  const [lostFoundItems, setLostFoundItems] =
    useState<LostFoundItem[]>(STARTER_LOST_FOUND);
  const [hackathonPosts, setHackathonPosts] = useState<HackathonPost[]>(
    STARTER_HACKATHON_POSTS,
  );
  const [classroomChecks, setClassroomChecks] = useState<
    ClassroomStatusCheck[]
  >([]);
  const [loading, setLoading] = useState(true);

  const [selectedNotice, setSelectedNotice] = useState<CampusNotice | null>(
    null,
  );
  const [mapBuildingName, setMapBuildingName] = useState<string | null>(null);
  const [classroomBuildingFilter, setClassroomBuildingFilter] =
    useState<string>('');

  const loadAllCampusData = useCallback(async () => {
    const localNotices = getLocalNotices();
    const localLost = getLocalLostFound();
    const localHack = getLocalHackathons();
    const localChecks = getLocalRoomChecks();
    const resolvedIds = getResolvedIds();
    const hackOverrides = getHackathonStatusOverrides();

    try {
      const [remoteNotices, remoteLost, remoteHack, remoteChecks] =
        await Promise.all([
          fetchCampusNotices().catch(() => []),
          fetchLostFoundItems().catch(() => []),
          fetchHackathonPosts().catch(() => []),
          fetchClassroomChecks().catch(() => []),
        ]);

      const mergedNotices = [
        ...localNotices,
        ...(remoteNotices.length > 0 ? remoteNotices : STARTER_NOTICES),
      ];
      const mergedLost = [
        ...localLost,
        ...(remoteLost.length > 0 ? remoteLost : STARTER_LOST_FOUND),
      ].map((item) =>
        resolvedIds.includes(item.id) ? { ...item, status: 'resolved' as const } : item,
      );
      const mergedHack = [
        ...localHack,
        ...(remoteHack.length > 0 ? remoteHack : STARTER_HACKATHON_POSTS),
      ].map((post) =>
        hackOverrides[post.id] ? { ...post, ...hackOverrides[post.id] } : post,
      );
      const mergedChecks = [...localChecks, ...remoteChecks];

      setNotices(mergedNotices);
      setLostFoundItems(mergedLost);
      setHackathonPosts(mergedHack);
      setClassroomChecks(mergedChecks);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAllCampusData();
  }, [loadAllCampusData]);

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
        chatOpen={chatOpen}
        onNavigate={handleNavigate}
        onToggleChat={() => setChatOpen((prev) => !prev)}
      />

      <CampusChatbot open={chatOpen} onClose={() => setChatOpen(false)} />

      <main className="flex-1 max-w-[1200px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        {activeTab === 'overview' && (
          <OverviewSection
            notices={notices}
            lostFoundItems={lostFoundItems}
            hackathonPosts={hackathonPosts}
            loading={loading}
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
            onRefresh={loadAllCampusData}
          />
        )}

        {activeTab === 'lost-found' && (
          <LostFoundSection
            items={lostFoundItems}
            loading={loading}
            onRefresh={loadAllCampusData}
            onJumpToBuilding={handleJumpToBuildingOnMap}
          />
        )}

        {activeTab === 'classrooms' && (
          <ClassroomsSection
            checks={classroomChecks}
            initialBuildingFilter={classroomBuildingFilter}
            onClearBuildingFilter={() => setClassroomBuildingFilter('')}
            onRefreshChecks={loadAllCampusData}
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
            onRefresh={loadAllCampusData}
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
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <CampusPortalShell />
    </ErrorBoundary>
  );
}
