import { useMemo, useState, type FormEvent } from 'react';
import { CheckCircle2, MapPin, MessageSquare, Plus, Search, X } from 'lucide-react';
import { AU_CAMPUS_BUILDINGS } from '../data/auCampusDirectory';
import {
  addLocalClaim,
  addLocalLostFound,
  getLocalClaims,
  markLocalLostFoundResolved,
} from '../services/localBoardStore';
import {
  AU_DEPARTMENTS,
  FIELD_LIMITS,
  LOST_FOUND_CATEGORIES,
  type LostFoundCategory,
  type LostFoundClaim,
  type LostFoundItem,
} from '../types/campus';
import { getTodayInputDate } from '../utils/dates';

interface LostFoundSectionProps {
  items: LostFoundItem[];
  loading: boolean;
  onRefresh: () => Promise<void>;
  onJumpToBuilding: (buildingName: string) => void;
}

export function LostFoundSection({
  items,
  loading,
  onRefresh,
  onJumpToBuilding,
}: LostFoundSectionProps) {
  const [typeFilter, setTypeFilter] = useState<'all' | 'lost' | 'found' | 'resolved'>('all');
  const [categoryFilter, setCategoryFilter] = useState<'All' | LostFoundCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Report modal state
  const [reportOpen, setReportOpen] = useState(false);
  const [itemType, setItemType] = useState<'lost' | 'found'>('lost');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<LostFoundCategory>('ID & Cards');
  const [buildingName, setBuildingName] = useState(AU_CAMPUS_BUILDINGS[0].name);
  const [locationNote, setLocationNote] = useState('');
  const [dateOccurred, setDateOccurred] = useState(getTodayInputDate());
  const [description, setDescription] = useState('');
  const [reporterName, setReporterName] = useState('');
  const [reporterDept, setReporterDept] = useState<string>(AU_DEPARTMENTS[0]);
  const [submitting, setSubmitting] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);

  // Handover / Claims modal state
  const [activeItem, setActiveItem] = useState<LostFoundItem | null>(null);
  const [claims, setClaims] = useState<LostFoundClaim[]>([]);
  const [claimantName, setClaimantName] = useState('');
  const [claimNote, setClaimNote] = useState('');
  const [contactMethod, setContactMethod] = useState('');
  const [claimError, setClaimError] = useState<string | null>(null);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (typeFilter === 'resolved' && item.status !== 'resolved') return false;
      if (typeFilter === 'lost' && (item.itemType !== 'lost' || item.status !== 'open')) return false;
      if (typeFilter === 'found' && (item.itemType !== 'found' || item.status !== 'open')) return false;
      if (categoryFilter !== 'All' && item.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.buildingName.toLowerCase().includes(q) ||
        item.locationNote.toLowerCase().includes(q)
      );
    });
  }, [items, typeFilter, categoryFilter, searchQuery]);

  const handleCreateItem = async (e: FormEvent) => {
    e.preventDefault();
    if (title.trim().length < FIELD_LIMITS.lostTitle.min) {
      setReportError('Item title must be at least 3 characters.');
      return;
    }
    if (description.trim().length < FIELD_LIMITS.lostDescription.min) {
      setReportError('Please provide at least 8 characters describing the item.');
      return;
    }

    setSubmitting(true);
    setReportError(null);
    try {
      addLocalLostFound({
        id: `local-lf-${Date.now()}`,
        title: title.trim().slice(0, FIELD_LIMITS.lostTitle.max),
        description: description
          .trim()
          .slice(0, FIELD_LIMITS.lostDescription.max),
        itemType,
        category,
        buildingName,
        locationNote: locationNote
          .trim()
          .slice(0, FIELD_LIMITS.locationNote.max),
        dateOccurred,
        status: 'open',
        visibility: 'campus',
        authorUid: 'campus-visitor',
        authorName: reporterName.trim() || 'AU Student',
        authorDepartment: reporterDept,
      });
      setTitle('');
      setLocationNote('');
      setDescription('');
      setReporterName('');
      setReportOpen(false);
      await onRefresh();
    } finally {
      setSubmitting(false);
    }
  };

  const openHandoverModal = (item: LostFoundItem) => {
    setActiveItem(item);
    setClaims(getLocalClaims(item.id));
    setClaimError(null);
    setClaimNote('');
    setContactMethod('');
  };

  const handleSubmitClaim = (e: FormEvent) => {
    e.preventDefault();
    if (!activeItem) return;
    if (claimNote.trim().length < FIELD_LIMITS.claimNote.min) {
      setClaimError('Please write at least 6 characters describing verification details.');
      return;
    }
    const newClaim: LostFoundClaim = {
      id: `local-claim-${Date.now()}`,
      itemId: activeItem.id,
      claimantUid: 'campus-visitor',
      claimantName: claimantName.trim() || 'AU Student',
      claimantDepartment: 'Andhra University',
      note: claimNote.trim().slice(0, FIELD_LIMITS.claimNote.max),
      contactMethod: contactMethod
        .trim()
        .slice(0, FIELD_LIMITS.contactMethod.max),
      status: 'pending',
    };
    addLocalClaim(activeItem.id, newClaim);
    setClaimNote('');
    setContactMethod('');
    setClaimantName('');
    setClaims(getLocalClaims(activeItem.id));
  };

  const handleResolveItem = async (item: LostFoundItem) => {
    markLocalLostFoundResolved(item.id);
    if (activeItem?.id === item.id) {
      setActiveItem({ ...item, status: 'resolved' });
    }
    await onRefresh();
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E6E0D6] pb-6">
        <div>
          <p className="text-xs font-mono text-[#7A1C24] mb-1.5">
            Student Plaza Desk &amp; Campus Recovery
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#161614]">
            Lost &amp; Found Board
          </h1>
          <p className="text-sm text-[#5C5953] mt-2 max-w-2xl">
            Browse misplaced ID cards, calculators, books, or keys across AU
            blocks and submit handover notes directly without signing in.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setReportError(null);
            setDateOccurred(getTodayInputDate());
            setReportOpen(true);
          }}
          className="px-4 py-2.5 text-sm font-medium bg-[#7A1C24] text-white rounded-lg hover:bg-[#61151C] transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Report Item</span>
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div
            className="flex items-center gap-1 p-1 bg-[#EFECE5] rounded-lg"
            role="tablist"
            aria-label="Filter by lost or found status"
          >
            {(
              [
                { id: 'all', label: 'All Open & Closed' },
                { id: 'lost', label: 'Lost' },
                { id: 'found', label: 'Found' },
                { id: 'resolved', label: 'Resolved' },
              ] as const
            ).map((tab) => {
              const active = typeFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTypeFilter(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white text-[#161614] shadow-xs'
                      : 'text-[#5C5953] hover:text-[#161614]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <select
            aria-label="Filter by item category"
            value={categoryFilter}
            onChange={(e) =>
              setCategoryFilter(e.target.value as 'All' | LostFoundCategory)
            }
            className="px-3 py-2 text-xs font-medium bg-white border border-[#D9D2C5] rounded-lg text-[#161614] focus:outline-none focus:border-[#7A1C24]"
          >
            <option value="All">All Categories</option>
            {LOST_FOUND_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="w-4 h-4 text-[#6B675F] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search item or building..."
            aria-label="Search lost and found items"
            className="w-full pl-10 pr-4 py-2 text-sm bg-white border border-[#D9D2C5] rounded-lg focus:outline-none focus:border-[#7A1C24]"
          />
        </div>
      </div>

      {/* Items List */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-48 bg-white border border-[#ECE7DE] rounded-xl animate-pulse"
            />
          ))}
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="bg-white border border-[#E6E0D6] rounded-xl p-10 text-center">
          <h2 className="font-serif text-xl font-semibold text-[#161614]">
            No items match your filter
          </h2>
          <p className="text-sm text-[#5C5953] mt-1.5">
            If you found or misplaced something on campus, submit a report so
            other students can reach out.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredItems.map((item) => (
            <article
              key={item.id}
              className="bg-white border border-[#E6E0D6] rounded-xl p-6 flex flex-col justify-between gap-5"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5C5953] mb-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`font-semibold uppercase tracking-wide ${
                        item.itemType === 'lost'
                          ? 'text-[#7A1C24]'
                          : 'text-[#1B4965]'
                      }`}
                    >
                      {item.itemType === 'lost' ? 'Lost' : 'Found'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{item.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {item.dateOccurred}
                    </span>
                  </div>
                  <span
                    className={`font-medium ${
                      item.status === 'resolved'
                        ? 'text-emerald-700'
                        : 'text-[#5C5953]'
                    }`}
                  >
                    {item.status === 'resolved' ? 'Resolved' : 'Open'}
                  </span>
                </div>

                <h2 className="font-serif text-xl font-semibold text-[#161614] leading-snug">
                  {item.title}
                </h2>
                <p className="text-sm text-[#5C5953] mt-2 leading-relaxed">
                  {item.description}
                </p>
              </div>

              <div className="pt-4 border-t border-[#ECE7DE] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5C5953]">
                  <button
                    type="button"
                    onClick={() => onJumpToBuilding(item.buildingName)}
                    className="inline-flex items-center gap-1.5 text-[#1B4965] font-medium hover:underline cursor-pointer"
                  >
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    <span>{item.buildingName}</span>
                  </button>
                  <span className="truncate max-w-[240px]">
                    {item.locationNote}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs text-[#6B675F]">
                    Posted by {item.authorName}
                  </span>

                  <div className="flex items-center gap-2">
                    {item.status === 'open' && (
                      <button
                        type="button"
                        onClick={() => openHandoverModal(item)}
                        className="px-3.5 py-2 text-xs font-medium bg-[#F2EFE9] text-[#161614] rounded-lg hover:bg-[#EAE5DC] transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>Coordinate Handover</span>
                      </button>
                    )}

                    {item.id.startsWith('local-lf-') &&
                      item.status === 'open' && (
                        <button
                          type="button"
                          onClick={() => void handleResolveItem(item)}
                          className="px-3.5 py-2 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Mark Resolved</span>
                        </button>
                      )}
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Report Lost/Found Item Modal */}
      {reportOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#161614]/45 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="report-item-heading"
        >
          <div className="bg-white border border-[#E6E0D6] rounded-xl max-w-xl w-full p-6 sm:p-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#ECE7DE]">
              <div>
                <p className="text-xs font-mono text-[#7A1C24]">
                  Campus Recovery Log
                </p>
                <h2
                  id="report-item-heading"
                  className="font-serif text-2xl font-semibold text-[#161614] mt-1"
                >
                  Report Lost or Found Item
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setReportOpen(false)}
                aria-label="Close report dialog"
                className="p-2 text-[#5C5953] hover:text-[#161614] rounded-lg hover:bg-[#F2EFE9] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateItem} className="mt-5 space-y-4">
              <div className="grid grid-cols-2 gap-2 p-1 bg-[#EFECE5] rounded-lg">
                <button
                  type="button"
                  onClick={() => setItemType('lost')}
                  className={`py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    itemType === 'lost'
                      ? 'bg-white text-[#7A1C24] shadow-xs'
                      : 'text-[#5C5953]'
                  }`}
                >
                  I Lost Something
                </button>
                <button
                  type="button"
                  onClick={() => setItemType('found')}
                  className={`py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    itemType === 'found'
                      ? 'bg-white text-[#1B4965] shadow-xs'
                      : 'text-[#5C5953]'
                  }`}
                >
                  I Found Something
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="lf-reporter"
                    className="block text-xs font-medium text-[#161614] mb-1.5"
                  >
                    Your Name (Optional)
                  </label>
                  <input
                    id="lf-reporter"
                    type="text"
                    maxLength={FIELD_LIMITS.displayName.max}
                    value={reporterName}
                    onChange={(e) => setReporterName(e.target.value)}
                    placeholder="AU Student"
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D9D2C5] rounded-lg focus:outline-none focus:border-[#7A1C24]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="lf-dept"
                    className="block text-xs font-medium text-[#161614] mb-1.5"
                  >
                    Department
                  </label>
                  <select
                    id="lf-dept"
                    value={reporterDept}
                    onChange={(e) => setReporterDept(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D9D2C5] rounded-lg focus:outline-none focus:border-[#7A1C24]"
                  >
                    {AU_DEPARTMENTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="lf-title"
                  className="block text-xs font-medium text-[#161614] mb-1.5"
                >
                  Item Name
                </label>
                <input
                  id="lf-title"
                  type="text"
                  required
                  minLength={FIELD_LIMITS.lostTitle.min}
                  maxLength={FIELD_LIMITS.lostTitle.max}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Black Lenovo ThinkPad Charger / AU ID Card"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D9D2C5] rounded-lg focus:outline-none focus:border-[#7A1C24]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="lf-category"
                    className="block text-xs font-medium text-[#161614] mb-1.5"
                  >
                    Category
                  </label>
                  <select
                    id="lf-category"
                    value={category}
                    onChange={(e) =>
                      setCategory(e.target.value as LostFoundCategory)
                    }
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D9D2C5] rounded-lg focus:outline-none focus:border-[#7A1C24]"
                  >
                    {LOST_FOUND_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="lf-date"
                    className="block text-xs font-medium text-[#161614] mb-1.5"
                  >
                    Date
                  </label>
                  <input
                    id="lf-date"
                    type="date"
                    required
                    value={dateOccurred}
                    onChange={(e) => setDateOccurred(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-[#D9D2C5] rounded-lg focus:outline-none focus:border-[#7A1C24]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="lf-building"
                    className="block text-xs font-medium text-[#161614] mb-1.5"
                  >
                    Campus Building
                  </label>
                  <select
                    id="lf-building"
                    value={buildingName}
                    onChange={(e) => setBuildingName(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D9D2C5] rounded-lg focus:outline-none focus:border-[#7A1C24]"
                  >
                    {AU_CAMPUS_BUILDINGS.map((b) => (
                      <option key={b.id} value={b.name}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="lf-location"
                    className="block text-xs font-medium text-[#161614] mb-1.5"
                  >
                    Specific Spot
                  </label>
                  <input
                    id="lf-location"
                    type="text"
                    required
                    minLength={FIELD_LIMITS.locationNote.min}
                    maxLength={FIELD_LIMITS.locationNote.max}
                    value={locationNote}
                    onChange={(e) => setLocationNote(e.target.value)}
                    placeholder="e.g., 2nd floor lab bench / canteen steps"
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D9D2C5] rounded-lg focus:outline-none focus:border-[#7A1C24]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="lf-desc"
                  className="block text-xs font-medium text-[#161614] mb-1.5"
                >
                  Identifying Details
                </label>
                <textarea
                  id="lf-desc"
                  rows={3}
                  required
                  minLength={FIELD_LIMITS.lostDescription.min}
                  maxLength={FIELD_LIMITS.lostDescription.max}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Color, brand, stickers, or where you left it for safekeeping."
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D9D2C5] rounded-lg focus:outline-none focus:border-[#7A1C24]"
                />
              </div>

              {reportError && (
                <p className="text-xs font-medium text-[#7A1C24]">
                  {reportError}
                </p>
              )}

              <div className="pt-4 border-t border-[#ECE7DE] flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setReportOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-[#5C5953] hover:text-[#161614] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 text-sm font-medium bg-[#7A1C24] text-white rounded-lg hover:bg-[#61151C] transition-colors cursor-pointer disabled:opacity-60"
                >
                  {submitting ? 'Submitting...' : 'Submit Report'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Handover Modal */}
      {activeItem && (
        <div
          className="fixed inset-0 z-50 bg-[#161614]/45 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="handover-heading"
        >
          <div className="bg-white border border-[#E6E0D6] rounded-xl max-w-lg w-full p-6 sm:p-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#ECE7DE]">
              <div>
                <p className="text-xs font-mono text-[#1B4965]">
                  Handover &amp; Pickup Notes
                </p>
                <h2
                  id="handover-heading"
                  className="font-serif text-xl font-semibold text-[#161614] mt-1"
                >
                  {activeItem.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveItem(null)}
                aria-label="Close handover modal"
                className="p-2 text-[#5C5953] hover:text-[#161614] rounded-lg hover:bg-[#F2EFE9] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-5 space-y-5">
              <p className="text-xs text-[#5C5953]">
                Physical collection point: Sir C.R. Reddy Student Plaza Lost &amp;
                Found Desk (07:00 – 21:00) or coordinate below.
              </p>

              {claims.length > 0 && (
                <div className="space-y-3">
                  <p className="text-xs font-medium text-[#5C5953]">
                    Submitted Handover Notes
                  </p>
                  {claims.map((c) => (
                    <div
                      key={c.id}
                      className="p-4 bg-[#FAF8F5] border border-[#E6E0D6] rounded-lg space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-[#161614]">
                          {c.claimantName}
                        </span>
                        <span className="font-mono uppercase text-[#1B4965]">
                          {c.status}
                        </span>
                      </div>
                      <p className="text-sm text-[#292524]">{c.note}</p>
                      <p className="text-xs font-mono text-[#5C5953]">
                        Meetup / Contact: {c.contactMethod}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {activeItem.status === 'open' && (
                <form
                  onSubmit={handleSubmitClaim}
                  className="pt-4 border-t border-[#ECE7DE] space-y-3"
                >
                  <div>
                    <label
                      htmlFor="claim-name"
                      className="block text-xs font-medium text-[#161614] mb-1"
                    >
                      Your Name
                    </label>
                    <input
                      id="claim-name"
                      type="text"
                      value={claimantName}
                      onChange={(e) => setClaimantName(e.target.value)}
                      placeholder="AU Student"
                      className="w-full px-3.5 py-2 text-sm bg-white border border-[#D9D2C5] rounded-lg focus:outline-none focus:border-[#7A1C24]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="claim-note"
                      className="block text-xs font-medium text-[#161614] mb-1"
                    >
                      Verification Note
                    </label>
                    <textarea
                      id="claim-note"
                      rows={3}
                      required
                      minLength={FIELD_LIMITS.claimNote.min}
                      maxLength={FIELD_LIMITS.claimNote.max}
                      value={claimNote}
                      onChange={(e) => setClaimNote(e.target.value)}
                      placeholder="Describe a unique mark, contents, or where you found/left it."
                      className="w-full px-3.5 py-2 text-sm bg-white border border-[#D9D2C5] rounded-lg focus:outline-none focus:border-[#7A1C24]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="claim-contact"
                      className="block text-xs font-medium text-[#161614] mb-1"
                    >
                      Preferred Campus Meetup / Contact
                    </label>
                    <input
                      id="claim-contact"
                      type="text"
                      required
                      minLength={FIELD_LIMITS.contactMethod.min}
                      maxLength={FIELD_LIMITS.contactMethod.max}
                      value={contactMethod}
                      onChange={(e) => setContactMethod(e.target.value)}
                      placeholder="e.g., Student Plaza Desk at 13:30"
                      className="w-full px-3.5 py-2 text-sm bg-white border border-[#D9D2C5] rounded-lg focus:outline-none focus:border-[#7A1C24]"
                    />
                  </div>

                  {claimError && (
                    <p className="text-xs font-medium text-[#7A1C24]">
                      {claimError}
                    </p>
                  )}

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      className="px-4 py-2 text-sm font-medium bg-[#7A1C24] text-white rounded-lg hover:bg-[#61151C] transition-colors cursor-pointer"
                    >
                      Save Handover Note
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
