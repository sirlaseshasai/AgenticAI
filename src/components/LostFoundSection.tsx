import { useMemo, useState, type FormEvent } from 'react';
import { CheckCircle2, MapPin, MessageSquare, Plus, Search, Trash2, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { AU_CAMPUS_BUILDINGS } from '../data/auCampusDirectory';
import {
  createLostFoundClaim,
  createLostFoundItem,
  deleteLostFoundItem,
  fetchClaimsForItem,
  resolveLostFoundItem,
  updateClaimStatus,
} from '../services/campusFirestore';
import {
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
  const { user, profile, isAdmin, signIn } = useAuth();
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
  const [submitting, setSubmitting] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);

  // Handover / Claims modal state
  const [activeItem, setActiveItem] = useState<LostFoundItem | null>(null);
  const [claims, setClaims] = useState<LostFoundClaim[]>([]);
  const [claimsLoading, setClaimsLoading] = useState(false);
  const [claimNote, setClaimNote] = useState('');
  const [contactMethod, setContactMethod] = useState('');
  const [claimSubmitting, setClaimSubmitting] = useState(false);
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

  const handleOpenReport = () => {
    if (!user) {
      void signIn();
      return;
    }
    setReportError(null);
    setDateOccurred(getTodayInputDate());
    setReportOpen(true);
  };

  const handleCreateItem = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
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
      await createLostFoundItem({
        title,
        description,
        itemType,
        category,
        buildingName,
        locationNote,
        dateOccurred,
        authorUid: user.uid,
        authorName: profile?.displayName || user.displayName || 'AU Student',
        authorDepartment: profile?.department || 'Andhra University Student',
      });
      setTitle('');
      setLocationNote('');
      setDescription('');
      setReportOpen(false);
      await onRefresh();
    } catch (err) {
      setReportError(
        err instanceof Error ? err.message : 'Unable to submit item report.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const openHandoverModal = async (item: LostFoundItem) => {
    if (!user) {
      void signIn();
      return;
    }
    setActiveItem(item);
    setClaims([]);
    setClaimError(null);
    setClaimNote('');
    setContactMethod('');
    setClaimsLoading(true);
    try {
      const list = await fetchClaimsForItem(
        item.id,
        user.uid,
        item.authorUid === user.uid,
        isAdmin,
      );
      setClaims(list);
    } catch (err) {
      setClaimError(
        err instanceof Error ? err.message : 'Unable to load handover notes.',
      );
    } finally {
      setClaimsLoading(false);
    }
  };

  const handleSubmitClaim = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !activeItem) return;
    if (claimNote.trim().length < FIELD_LIMITS.claimNote.min) {
      setClaimError('Please write at least 6 characters describing verification details.');
      return;
    }
    setClaimSubmitting(true);
    setClaimError(null);
    try {
      await createLostFoundClaim({
        itemId: activeItem.id,
        claimantUid: user.uid,
        claimantName: profile?.displayName || user.displayName || 'AU Student',
        claimantDepartment: profile?.department || 'Andhra University Student',
        note: claimNote,
        contactMethod,
      });
      setClaimNote('');
      setContactMethod('');
      const refreshed = await fetchClaimsForItem(
        activeItem.id,
        user.uid,
        activeItem.authorUid === user.uid,
        isAdmin,
      );
      setClaims(refreshed);
    } catch (err) {
      setClaimError(
        err instanceof Error ? err.message : 'Unable to submit claim.',
      );
    } finally {
      setClaimSubmitting(false);
    }
  };

  const handleClaimAction = async (
    claimId: string,
    status: 'accepted' | 'declined',
  ) => {
    if (!user || !activeItem) return;
    await updateClaimStatus(activeItem.id, claimId, status);
    const refreshed = await fetchClaimsForItem(
      activeItem.id,
      user.uid,
      activeItem.authorUid === user.uid,
      isAdmin,
    );
    setClaims(refreshed);
  };

  const handleResolveItem = async (item: LostFoundItem) => {
    await resolveLostFoundItem(item.id);
    if (activeItem?.id === item.id) {
      setActiveItem({ ...item, status: 'resolved' });
    }
    await onRefresh();
  };

  const handleDeleteItem = async (item: LostFoundItem) => {
    await deleteLostFoundItem(item.id);
    if (activeItem?.id === item.id) {
      setActiveItem(null);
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
            Report misplaced ID cards, calculators, books, or keys across AU
            blocks. Claims and handover contact details stay private between the
            finder and claimant.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenReport}
          className="px-4 py-2.5 text-sm font-medium bg-[#7A1C24] text-white rounded-lg hover:bg-[#61151C] transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{user ? 'Report Item' : 'Sign In to Report'}</span>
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
            other students can reach out safely.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredItems.map((item) => {
            const isOwner = user?.uid === item.authorUid;
            return (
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
                          onClick={() => void openHandoverModal(item)}
                          className="px-3.5 py-2 text-xs font-medium bg-[#F2EFE9] text-[#161614] rounded-lg hover:bg-[#EAE5DC] transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span>
                            {isOwner ? 'View Claims' : 'Coordinate Handover'}
                          </span>
                        </button>
                      )}

                      {isOwner && item.status === 'open' && (
                        <button
                          type="button"
                          onClick={() => void handleResolveItem(item)}
                          className="px-3.5 py-2 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Mark Resolved</span>
                        </button>
                      )}

                      {(isOwner || isAdmin) && (
                        <button
                          type="button"
                          onClick={() => void handleDeleteItem(item)}
                          aria-label={`Delete ${item.title}`}
                          className="p-2 text-[#7A1C24] hover:bg-[#FAF1F2] rounded-lg transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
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
                  Identifying Details (Avoid posting phone numbers publicly)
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

      {/* Private Handover & Claims Modal */}
      {activeItem && user && (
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
                  Private Handover Channel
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
              {claimsLoading ? (
                <p className="text-sm text-[#5C5953]">
                  Loading handover notes...
                </p>
              ) : claims.length > 0 ? (
                <div className="space-y-3">
                  <p className="text-xs font-medium text-[#5C5953]">
                    {activeItem.authorUid === user.uid
                      ? 'Incoming Handover Requests'
                      : 'Your Submitted Handover Notes'}
                  </p>
                  {claims.map((c) => (
                    <div
                      key={c.id}
                      className="p-4 bg-[#FAF8F5] border border-[#E6E0D6] rounded-lg space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-[#161614]">
                          {c.claimantName} · {c.claimantDepartment}
                        </span>
                        <span className="font-mono uppercase text-[#1B4965]">
                          {c.status}
                        </span>
                      </div>
                      <p className="text-sm text-[#292524]">{c.note}</p>
                      <p className="text-xs font-mono text-[#5C5953]">
                        Meetup / Contact: {c.contactMethod}
                      </p>

                      {(activeItem.authorUid === user.uid || isAdmin) &&
                        c.status === 'pending' && (
                          <div className="pt-2 flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                void handleClaimAction(c.id, 'accepted')
                              }
                              className="px-3 py-1.5 text-xs font-medium bg-emerald-700 text-white rounded-md hover:bg-emerald-800 cursor-pointer"
                            >
                              Accept Handover
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                void handleClaimAction(c.id, 'declined')
                              }
                              className="px-3 py-1.5 text-xs font-medium border border-[#D9D2C5] text-[#5C5953] rounded-md hover:bg-white cursor-pointer"
                            >
                              Decline
                            </button>
                          </div>
                        )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[#5C5953]">
                  {activeItem.authorUid === user.uid
                    ? 'No handover claims submitted yet.'
                    : 'Submit a private verification note below. Only the item poster can read your contact details.'}
                </p>
              )}

              {activeItem.authorUid !== user.uid &&
                activeItem.status === 'open' && (
                  <form
                    onSubmit={handleSubmitClaim}
                    className="pt-4 border-t border-[#ECE7DE] space-y-3"
                  >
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
                        placeholder="e.g., Student Plaza Desk at 13:30 / Discord @username"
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
                        disabled={claimSubmitting}
                        className="px-4 py-2 text-sm font-medium bg-[#7A1C24] text-white rounded-lg hover:bg-[#61151C] transition-colors cursor-pointer disabled:opacity-60"
                      >
                        {claimSubmitting ? 'Sending...' : 'Send Private Note'}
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
