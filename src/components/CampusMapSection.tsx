import { useMemo, useState } from 'react';
import { Clock, DoorOpen, Footprints, Search } from 'lucide-react';
import { AU_CAMPUS_BUILDINGS, AU_CLASSROOMS } from '../data/auCampusDirectory';
import type { CampusBuilding, LostFoundItem } from '../types/campus';

interface CampusMapSectionProps {
  selectedBuildingName: string | null;
  lostFoundItems: LostFoundItem[];
  onSelectBuilding: (buildingName: string) => void;
  onOpenClassroomsForBuilding: (buildingName: string) => void;
  onOpenLostFound: () => void;
}

export function CampusMapSection({
  selectedBuildingName,
  lostFoundItems,
  onSelectBuilding,
  onOpenClassroomsForBuilding,
  onOpenLostFound,
}: CampusMapSectionProps) {
  const [zoneFilter, setZoneFilter] = useState<
    'All' | CampusBuilding['campusZone']
  >('All');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredBuildings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return AU_CAMPUS_BUILDINGS.filter((b) => {
      if (zoneFilter !== 'All' && b.campusZone !== zoneFilter) return false;
      if (!q) return true;
      return (
        b.name.toLowerCase().includes(q) ||
        b.shortName.toLowerCase().includes(q) ||
        b.landmarkTag.toLowerCase().includes(q) ||
        b.facilities.some((f) => f.toLowerCase().includes(q))
      );
    });
  }, [zoneFilter, searchQuery]);

  const activeBuilding = useMemo(() => {
    return (
      AU_CAMPUS_BUILDINGS.find((b) => b.name === selectedBuildingName) ||
      filteredBuildings[0] ||
      AU_CAMPUS_BUILDINGS[0]
    );
  }, [selectedBuildingName, filteredBuildings]);

  const buildingRooms = useMemo(() => {
    return AU_CLASSROOMS.filter((r) => r.buildingId === activeBuilding.id);
  }, [activeBuilding]);

  const buildingAlerts = useMemo(() => {
    return lostFoundItems.filter(
      (i) => i.status === 'open' && i.buildingName === activeBuilding.name,
    );
  }, [lostFoundItems, activeBuilding]);

  const zoneAccent = (zone: CampusBuilding['campusZone']) => {
    switch (zone) {
      case 'Engineering Campus (South)':
        return '#7A1C24';
      case 'Arts & Science (North)':
        return '#1B4965';
      case 'Student Life & Sports':
        return '#2D5A27';
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E6E0D6] pb-6">
        <div>
          <p className="text-xs font-mono text-[#1B4965] mb-1.5">
            Waltair Campus · Visakhapatnam
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#161614]">
            Interactive College Map
          </h1>
          <p className="text-sm text-[#5C5953] mt-2 max-w-2xl">
            Explore academic blocks, libraries, makerspaces, and hostels across
            South Engineering Campus and North Heritage Campus. Select any
            building pin to check hours, walking distance, and rooms inside.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-[#6B675F] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Find building, lab, gate..."
            aria-label="Search campus map buildings"
            className="w-full pl-10 pr-4 py-2 text-sm bg-white border border-[#D9D2C5] rounded-lg focus:outline-none focus:border-[#1B4965]"
          />
        </div>
      </div>

      {/* Zone Filters */}
      <div
        className="flex items-center gap-1 p-1 bg-[#EFECE5] rounded-lg w-fit max-w-full overflow-x-auto"
        role="tablist"
        aria-label="Filter campus map by zone"
      >
        {(
          [
            'All',
            'Engineering Campus (South)',
            'Arts & Science (North)',
            'Student Life & Sports',
          ] as const
        ).map((z) => {
          const active = zoneFilter === z;
          return (
            <button
              key={z}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setZoneFilter(z)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-white text-[#161614] shadow-xs'
                  : 'text-[#5C5953] hover:text-[#161614]'
              }`}
            >
              {z === 'All' ? 'Full Campus' : z}
            </button>
          );
        })}
      </div>

      {/* Map Viewport + Dossier Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Interactive Architectural Map */}
        <div className="lg:col-span-7 bg-white border border-[#E6E0D6] rounded-xl p-4 sm:p-6 flex flex-col justify-between">
          <div className="relative w-full aspect-16/11 bg-[#F5F2EB] border border-[#E2DDD3] rounded-lg overflow-hidden">
            {/* Architectural SVG Geography of AU Waltair */}
            <svg
              viewBox="0 0 100 78"
              className="w-full h-full select-none"
              aria-label="Architectural map of Andhra University Waltair campus"
            >
              {/* Bay of Bengal Coastline to East */}
              <path
                d="M 86 0 C 89 22, 92 48, 88 78 L 100 78 L 100 0 Z"
                fill="#D7E6EE"
              />
              <path
                d="M 86 0 C 89 22, 92 48, 88 78"
                fill="none"
                stroke="#8FB6CB"
                strokeWidth="0.6"
              />
              <text
                x="93.5"
                y="40"
                transform="rotate(90 93.5 40)"
                textAnchor="middle"
                fill="#1B4965"
                fontSize="2.3"
                fontFamily="IBM Plex Mono, monospace"
                letterSpacing="0.2"
              >
                BAY OF BENGAL · BEACH ROAD
              </text>

              {/* Campus Green Lawns */}
              <rect
                x="23"
                y="18"
                width="56"
                height="16"
                rx="3"
                fill="#E8EFE2"
                stroke="#D4E0CB"
                strokeWidth="0.4"
              />
              <rect
                x="24"
                y="50"
                width="42"
                height="21"
                rx="3"
                fill="#E8EFE2"
                stroke="#D4E0CB"
                strokeWidth="0.4"
              />

              {/* Primary Campus Roads */}
              <path
                d="M 10 72 L 10 10 M 10 38 L 85 38 M 25 72 L 25 18 M 52 72 L 52 16 M 25 56 L 74 56"
                fill="none"
                stroke="#DFD7C8"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
              <path
                d="M 10 72 L 10 10 M 10 38 L 85 38 M 25 72 L 25 18 M 52 72 L 52 16 M 25 56 L 74 56"
                fill="none"
                stroke="#FAF8F5"
                strokeWidth="0.8"
                strokeLinecap="round"
              />

              {/* Road & Gate Labels */}
              <text
                x="6"
                y="42"
                transform="rotate(-90 6 42)"
                textAnchor="middle"
                fill="#7D786F"
                fontSize="2.0"
                fontFamily="IBM Plex Mono, monospace"
              >
                WALTAIR MAIN ROAD
              </text>
              <text
                x="24"
                y="75.5"
                textAnchor="middle"
                fill="#7A1C24"
                fontSize="2.1"
                fontWeight="600"
                fontFamily="IBM Plex Mono, monospace"
              >
                MADDILAPALEM SOUTH GATE
              </text>
              <text
                x="56"
                y="13"
                textAnchor="middle"
                fill="#1B4965"
                fontSize="2.1"
                fontWeight="600"
                fontFamily="IBM Plex Mono, monospace"
              >
                NORTH HERITAGE QUADRANGLE
              </text>

              {/* Building Footprints */}
              {AU_CAMPUS_BUILDINGS.map((b) => {
                const isVisible = filteredBuildings.some((fb) => fb.id === b.id);
                const isSelected = activeBuilding.id === b.id;
                const color = zoneAccent(b.campusZone);

                return (
                  <g
                    key={b.id}
                    opacity={isVisible ? 1 : 0.25}
                    className="cursor-pointer"
                    onClick={() => onSelectBuilding(b.name)}
                  >
                    {isSelected && (
                      <circle
                        cx={b.mapCoords.x}
                        cy={b.mapCoords.y}
                        r="4.8"
                        fill="none"
                        stroke={color}
                        strokeWidth="0.6"
                        strokeDasharray="1.2 0.8"
                      />
                    )}
                    <rect
                      x={b.mapCoords.x - 2.3}
                      y={b.mapCoords.y - 2.3}
                      width="4.6"
                      height="4.6"
                      rx="1.1"
                      fill={isSelected ? color : '#FFFFFF'}
                      stroke={color}
                      strokeWidth="0.7"
                    />
                    <text
                      x={b.mapCoords.x}
                      y={b.mapCoords.y + 4.8}
                      textAnchor="middle"
                      fill="#161614"
                      fontSize="2.2"
                      fontWeight={isSelected ? '700' : '500'}
                      fontFamily="Plus Jakarta Sans, sans-serif"
                    >
                      {b.shortName}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Interactive Building Selector Pills/Buttons Strip */}
          <div className="mt-4 pt-4 border-t border-[#ECE7DE] flex flex-wrap items-center justify-between gap-3 text-xs text-[#5C5953]">
            <div className="flex flex-wrap items-center gap-4">
              <span className="font-medium text-[#7A1C24]">
                Engineering South
              </span>
              <span className="font-medium text-[#1B4965]">
                Arts &amp; Science North
              </span>
              <span className="font-medium text-[#2D5A27]">
                Student Life &amp; Sports
              </span>
            </div>
            <span className="font-mono tabular-nums">
              {filteredBuildings.length} blocks shown
            </span>
          </div>
        </div>

        {/* Selected Building Dossier */}
        <aside className="lg:col-span-5 bg-white border border-[#E6E0D6] rounded-xl p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-5">
            <div>
              <p
                className="text-xs font-mono font-medium"
                style={{ color: zoneAccent(activeBuilding.campusZone) }}
              >
                {activeBuilding.campusZone} · Est. {activeBuilding.established}
              </p>
              <h2 className="font-serif text-2xl font-semibold text-[#161614] mt-1.5">
                {activeBuilding.name}
              </h2>
              <p className="text-xs text-[#6B675F] mt-1">
                Landmark: {activeBuilding.landmarkTag}
              </p>
            </div>

            <p className="text-sm text-[#5C5953] leading-relaxed">
              {activeBuilding.description}
            </p>

            <dl className="grid grid-cols-2 gap-4 py-4 border-y border-[#ECE7DE] text-xs">
              <div>
                <dt className="text-[#6B675F] flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" />
                  <span>Open Hours</span>
                </dt>
                <dd className="font-mono tabular-nums font-medium text-[#161614] mt-1">
                  {activeBuilding.hours}
                </dd>
              </div>
              <div>
                <dt className="text-[#6B675F] flex items-center gap-1.5">
                  <Footprints className="w-3.5 h-3.5" />
                  <span>Walk from Gate</span>
                </dt>
                <dd className="font-mono tabular-nums font-medium text-[#161614] mt-1">
                  {activeBuilding.walkMinutesFromGate} min
                </dd>
              </div>
              <div className="col-span-2">
                <dt className="text-[#6B675F]">Key Facilities</dt>
                <dd className="font-medium text-[#161614] mt-1">
                  {activeBuilding.facilities.join(' · ')}
                </dd>
              </div>
            </dl>

            {/* Rooms in this Building */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#5C5953]">
                  Indexed Rooms ({buildingRooms.length})
                </h3>
                {buildingRooms.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      onOpenClassroomsForBuilding(activeBuilding.name)
                    }
                    className="text-xs font-medium text-[#7A1C24] hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <DoorOpen className="w-3.5 h-3.5" />
                    <span>Inspect Classrooms</span>
                  </button>
                )}
              </div>
              {buildingRooms.length === 0 ? (
                <p className="text-xs text-[#6B675F]">
                  General campus facility — no lecture room bookings indexed.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {buildingRooms.map((r) => (
                    <div
                      key={r.id}
                      className="flex items-center justify-between text-xs py-1.5 border-b border-[#F2EFE9] last:border-b-0"
                    >
                      <span className="font-mono tabular-nums font-medium text-[#161614]">
                        {r.roomCode} · {r.roomType}
                      </span>
                      <span className="text-[#5C5953] font-mono tabular-nums">
                        {r.capacity} seats
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {buildingAlerts.length > 0 && (
              <div className="pt-2">
                <div className="flex items-center justify-between mb-1.5">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#7A1C24]">
                    Lost &amp; Found Alerts ({buildingAlerts.length})
                  </h3>
                  <button
                    type="button"
                    onClick={onOpenLostFound}
                    className="text-xs font-medium text-[#7A1C24] hover:underline cursor-pointer"
                  >
                    View Board
                  </button>
                </div>
                {buildingAlerts.slice(0, 2).map((alert) => (
                  <p key={alert.id} className="text-xs text-[#5C5953] truncate">
                    {alert.itemType === 'lost' ? 'Lost: ' : 'Found: '}
                    {alert.title}
                  </p>
                ))}
              </div>
            )}
          </div>

          {/* Quick Building Directory Switcher */}
          <div className="pt-4 border-t border-[#ECE7DE]">
            <label
              htmlFor="map-building-select"
              className="block text-xs font-medium text-[#5C5953] mb-1.5"
            >
              Jump directly to building
            </label>
            <select
              id="map-building-select"
              value={activeBuilding.name}
              onChange={(e) => onSelectBuilding(e.target.value)}
              className="w-full px-3.5 py-2 text-sm bg-[#FAF8F5] border border-[#D9D2C5] rounded-lg focus:outline-none focus:border-[#1B4965]"
            >
              {AU_CAMPUS_BUILDINGS.map((b) => (
                <option key={b.id} value={b.name}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>
        </aside>
      </div>
    </div>
  );
}
