import { useMemo, useState, type FormEvent } from 'react';
import { Clock, MapPin, Search, X } from 'lucide-react';
import {
  AU_CAMPUS_BUILDINGS,
  AU_CAMPUS_IMAGES,
  AU_CLASSROOMS,
} from '../data/auCampusDirectory';
import { addLocalRoomCheck } from '../services/localBoardStore';
import {
  CLASSROOM_OCCUPANCY_STATUSES,
  FIELD_LIMITS,
  type ClassroomDirectoryEntry,
  type ClassroomOccupancyStatus,
  type ClassroomStatusCheck,
} from '../types/campus';
import { formatTimestamp } from '../utils/dates';
import { CampusImage } from './CampusImage';

interface ClassroomsSectionProps {
  checks: ClassroomStatusCheck[];
  initialBuildingFilter: string;
  onClearBuildingFilter: () => void;
  onRefreshChecks: () => Promise<void>;
  onJumpToBuilding: (buildingName: string) => void;
}

export function ClassroomsSection({
  checks,
  initialBuildingFilter,
  onClearBuildingFilter,
  onRefreshChecks,
  onJumpToBuilding,
}: ClassroomsSectionProps) {
  const [buildingFilter, setBuildingFilter] = useState<string>(
    initialBuildingFilter || 'All',
  );
  const [statusFilter, setStatusFilter] = useState<
    'All' | ClassroomOccupancyStatus
  >('All');
  const [roomTypeFilter, setRoomTypeFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Check-in modal state
  const [selectedRoom, setSelectedRoom] =
    useState<ClassroomDirectoryEntry | null>(null);
  const [occupancyStatus, setOccupancyStatus] =
    useState<ClassroomOccupancyStatus>('Available');
  const [note, setNote] = useState('');
  const [reporterName, setReporterName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [checkError, setCheckError] = useState<string | null>(null);

  const effectiveBuildingFilter = initialBuildingFilter || buildingFilter;

  const latestCheckByRoom = useMemo(() => {
    const map = new Map<string, ClassroomStatusCheck>();
    for (const c of checks) {
      if (!map.has(c.roomCode)) {
        map.set(c.roomCode, c);
      }
    }
    return map;
  }, [checks]);

  const enrichedRooms = useMemo(() => {
    return AU_CLASSROOMS.map((room) => {
      const live = latestCheckByRoom.get(room.roomCode);
      return {
        ...room,
        liveStatus: live ? live.occupancyStatus : room.defaultStatus,
        liveNote: live ? live.note : room.scheduleNote,
        liveReporter: live ? live.reporterName : null,
        liveTime: live
          ? live.createdAt
            ? formatTimestamp(live.createdAt)
            : 'Just now'
          : null,
      };
    });
  }, [latestCheckByRoom]);

  const filteredRooms = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enrichedRooms.filter((r) => {
      if (
        effectiveBuildingFilter !== 'All' &&
        r.buildingName !== effectiveBuildingFilter
      ) {
        return false;
      }
      if (statusFilter !== 'All' && r.liveStatus !== statusFilter) {
        return false;
      }
      if (roomTypeFilter !== 'All' && r.roomType !== roomTypeFilter) {
        return false;
      }
      if (!q) return true;
      return (
        r.roomCode.toLowerCase().includes(q) ||
        r.buildingName.toLowerCase().includes(q) ||
        r.department.toLowerCase().includes(q) ||
        r.facilities.some((f) => f.toLowerCase().includes(q))
      );
    });
  }, [
    enrichedRooms,
    effectiveBuildingFilter,
    statusFilter,
    roomTypeFilter,
    searchQuery,
  ]);

  const openCheckModal = (room: ClassroomDirectoryEntry) => {
    setSelectedRoom(room);
    setOccupancyStatus(room.defaultStatus);
    setNote('');
    setCheckError(null);
  };

  const handleSubmitCheck = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedRoom) return;
    if (note.trim().length < FIELD_LIMITS.roomCheckNote.min) {
      setCheckError('Please provide a short status note (at least 3 chars).');
      return;
    }
    setSubmitting(true);
    setCheckError(null);
    try {
      addLocalRoomCheck({
        id: `local-room-${Date.now()}`,
        roomCode: selectedRoom.roomCode,
        buildingName: selectedRoom.buildingName,
        occupancyStatus,
        note: note.trim().slice(0, FIELD_LIMITS.roomCheckNote.max),
        visibility: 'campus',
        reporterUid: 'campus-visitor',
        reporterName: reporterName.trim() || 'AU Student',
      });
      setSelectedRoom(null);
      setReporterName('');
      await onRefreshChecks();
    } finally {
      setSubmitting(false);
    }
  };

  const statusTextColor = (status: ClassroomOccupancyStatus) => {
    switch (status) {
      case 'Available':
        return 'text-emerald-700';
      case 'In Session':
        return 'text-[#7A1C24]';
      case 'Lab Reserved':
        return 'text-[#1B4965]';
      case 'Maintenance':
        return 'text-amber-700';
    }
  };

  return (
    <div className="space-y-8">
      {/* Header with Architectural Hall Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch border-b border-[#E6E0D6] pb-8">
        <div className="lg:col-span-7 flex flex-col justify-between">
          <div>
            <p className="text-xs font-mono text-[#7A1C24] mb-1.5">
              Academic Spaces &amp; Live Occupancy
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#161614]">
              Classroom &amp; Lab Directory
            </h1>
            <p className="text-sm text-[#5C5953] mt-2 max-w-xl leading-relaxed">
              Locate lecture halls, computing labs, seminar spaces, and quiet
              reading rooms across Andhra University blocks and check current
              availability.
            </p>
          </div>

          <div className="mt-6 grid grid-cols-3 gap-4 pt-5 border-t border-[#ECE7DE]">
            <div>
              <p className="text-xs text-[#6B675F]">Available Now</p>
              <p className="font-mono tabular-nums text-2xl font-semibold text-emerald-700 mt-0.5">
                {
                  enrichedRooms.filter((r) => r.liveStatus === 'Available')
                    .length
                }
              </p>
            </div>
            <div>
              <p className="text-xs text-[#6B675F]">In Session / Lab</p>
              <p className="font-mono tabular-nums text-2xl font-semibold text-[#161614] mt-0.5">
                {
                  enrichedRooms.filter(
                    (r) =>
                      r.liveStatus === 'In Session' ||
                      r.liveStatus === 'Lab Reserved',
                  ).length
                }
              </p>
            </div>
            <div>
              <p className="text-xs text-[#6B675F]">Total Indexed</p>
              <p className="font-mono tabular-nums text-2xl font-semibold text-[#1B4965] mt-0.5">
                {enrichedRooms.length}
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="h-48 lg:h-full rounded-xl overflow-hidden border border-[#E6E0D6] bg-[#EFECE5]">
            <CampusImage
              src={AU_CAMPUS_IMAGES.convocation}
              alt="Tiered wooden lecture hall inside Andhra University"
              fallbackTitle="AU Lecture Halls & Seminar Rooms"
              className="w-full h-full lg:h-full object-cover"
            />
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div
            className="flex items-center gap-1 p-1 bg-[#EFECE5] rounded-lg overflow-x-auto"
            role="tablist"
            aria-label="Filter classrooms by status"
          >
            {(['All', ...CLASSROOM_OCCUPANCY_STATUSES] as const).map((st) => {
              const active = statusFilter === st;
              return (
                <button
                  key={st}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white text-[#161614] shadow-xs'
                      : 'text-[#5C5953] hover:text-[#161614]'
                  }`}
                >
                  {st}
                </button>
              );
            })}
          </div>

          <select
            aria-label="Filter classrooms by building"
            value={effectiveBuildingFilter}
            onChange={(e) => {
              onClearBuildingFilter();
              setBuildingFilter(e.target.value);
            }}
            className="px-3 py-2 text-xs font-medium bg-white border border-[#D9D2C5] rounded-lg text-[#161614] focus:outline-none focus:border-[#7A1C24]"
          >
            <option value="All">All Buildings</option>
            {AU_CAMPUS_BUILDINGS.map((b) => (
              <option key={b.id} value={b.name}>
                {b.shortName}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter classrooms by room type"
            value={roomTypeFilter}
            onChange={(e) => setRoomTypeFilter(e.target.value)}
            className="px-3 py-2 text-xs font-medium bg-white border border-[#D9D2C5] rounded-lg text-[#161614] focus:outline-none focus:border-[#7A1C24]"
          >
            <option value="All">All Types</option>
            <option value="Lecture Hall">Lecture Hall</option>
            <option value="Computer Lab">Computer Lab</option>
            <option value="Seminar Room">Seminar Room</option>
            <option value="Auditorium">Auditorium</option>
          </select>
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="w-4 h-4 text-[#6B675F] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search room code, projector, AC..."
            aria-label="Search classrooms"
            className="w-full pl-10 pr-4 py-2 text-sm bg-white border border-[#D9D2C5] rounded-lg focus:outline-none focus:border-[#7A1C24]"
          />
        </div>
      </div>

      {/* Classroom List */}
      {filteredRooms.length === 0 ? (
        <div className="bg-white border border-[#E6E0D6] rounded-xl p-10 text-center">
          <h2 className="font-serif text-xl font-semibold text-[#161614]">
            No rooms match your filter
          </h2>
          <p className="text-sm text-[#5C5953] mt-1.5">
            Reset building or status filters to inspect all AU classrooms.
          </p>
        </div>
      ) : (
        <div className="bg-white border border-[#E6E0D6] rounded-xl divide-y divide-[#ECE7DE] overflow-hidden">
          {filteredRooms.map((room) => (
            <div
              key={room.id}
              className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#FAF8F5] transition-colors"
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#5C5953]">
                  <span className="font-mono tabular-nums font-semibold text-[#161614]">
                    {room.roomCode}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span
                    className={`font-semibold ${statusTextColor(room.liveStatus)}`}
                  >
                    {room.liveStatus}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{room.roomType}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {room.capacity} seats
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{room.floor}</span>
                </div>

                <h2 className="font-serif text-lg font-semibold text-[#161614]">
                  {room.buildingName}
                </h2>

                <p className="text-xs text-[#5C5953]">
                  {room.liveNote}
                  {room.liveReporter && (
                    <span className="text-[#6B675F]">
                      {' '}
                      · Updated by {room.liveReporter} ({room.liveTime})
                    </span>
                  )}
                </p>

                <p className="text-xs text-[#6B675F] pt-0.5">
                  Equipment: {room.facilities.join(' · ')}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onJumpToBuilding(room.buildingName)}
                  className="px-3.5 py-2 text-xs font-medium text-[#1B4965] border border-[#D9D2C5] rounded-lg hover:bg-white transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <MapPin className="w-3.5 h-3.5" />
                  <span>Locate on Map</span>
                </button>
                <button
                  type="button"
                  onClick={() => openCheckModal(room)}
                  className="px-3.5 py-2 text-xs font-medium bg-[#F2EFE9] text-[#161614] rounded-lg hover:bg-[#EAE5DC] transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>Update Status</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Room Check-In Modal */}
      {selectedRoom && (
        <div
          className="fixed inset-0 z-50 bg-[#161614]/45 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="room-checkin-heading"
        >
          <div className="bg-white border border-[#E6E0D6] rounded-xl max-w-md w-full p-6 sm:p-8">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#ECE7DE]">
              <div>
                <p className="text-xs font-mono text-[#1B4965]">
                  {selectedRoom.roomCode} · {selectedRoom.buildingName}
                </p>
                <h2
                  id="room-checkin-heading"
                  className="font-serif text-xl font-semibold text-[#161614] mt-1"
                >
                  Update Room Occupancy
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRoom(null)}
                aria-label="Close room status dialog"
                className="p-2 text-[#5C5953] hover:text-[#161614] rounded-lg hover:bg-[#F2EFE9] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitCheck} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="room-reporter"
                  className="block text-xs font-medium text-[#161614] mb-1.5"
                >
                  Your Name (Optional)
                </label>
                <input
                  id="room-reporter"
                  type="text"
                  value={reporterName}
                  onChange={(e) => setReporterName(e.target.value)}
                  placeholder="AU Student"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D9D2C5] rounded-lg focus:outline-none focus:border-[#7A1C24]"
                />
              </div>

              <div>
                <label
                  htmlFor="room-status-select"
                  className="block text-xs font-medium text-[#161614] mb-1.5"
                >
                  Current Occupancy
                </label>
                <select
                  id="room-status-select"
                  value={occupancyStatus}
                  onChange={(e) =>
                    setOccupancyStatus(
                      e.target.value as ClassroomOccupancyStatus,
                    )
                  }
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D9D2C5] rounded-lg focus:outline-none focus:border-[#7A1C24]"
                >
                  {CLASSROOM_OCCUPANCY_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="room-status-note"
                  className="block text-xs font-medium text-[#161614] mb-1.5"
                >
                  Quick Note for Students
                </label>
                <input
                  id="room-status-note"
                  type="text"
                  required
                  minLength={FIELD_LIMITS.roomCheckNote.min}
                  maxLength={FIELD_LIMITS.roomCheckNote.max}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="e.g., Morning lecture ended early, room open until 14:00"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D9D2C5] rounded-lg focus:outline-none focus:border-[#7A1C24]"
                />
              </div>

              {checkError && (
                <p className="text-xs font-medium text-[#7A1C24]">
                  {checkError}
                </p>
              )}

              <div className="pt-3 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedRoom(null)}
                  className="px-4 py-2 text-sm font-medium text-[#5C5953] hover:text-[#161614] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 text-sm font-medium bg-[#7A1C24] text-white rounded-lg hover:bg-[#61151C] transition-colors cursor-pointer disabled:opacity-60"
                >
                  {submitting ? 'Updating...' : 'Publish Status'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
