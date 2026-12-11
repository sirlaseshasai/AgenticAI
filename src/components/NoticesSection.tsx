import { useMemo, useState, type FormEvent } from 'react';
import { Pin, Plus, Search, Trash2, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  createCampusNotice,
  deleteCampusNotice,
  toggleNoticePin,
} from '../services/campusFirestore';
import {
  AU_DEPARTMENTS,
  FIELD_LIMITS,
  NOTICE_CATEGORIES,
  type CampusNotice,
  type NoticeCategory,
} from '../types/campus';
import { formatTimestamp } from '../utils/dates';

interface NoticesSectionProps {
  notices: CampusNotice[];
  loading: boolean;
  selectedNotice: CampusNotice | null;
  onSelectNotice: (notice: CampusNotice | null) => void;
  onRefresh: () => Promise<void>;
}

export function NoticesSection({
  notices,
  loading,
  selectedNotice,
  onSelectNotice,
  onRefresh,
}: NoticesSectionProps) {
  const { user, profile, isAdmin, signIn } = useAuth();
  const [categoryFilter, setCategoryFilter] = useState<'All' | NoticeCategory>(
    'All',
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [composerOpen, setComposerOpen] = useState(false);

  // Form state
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState<NoticeCategory>('Campus Update');
  const [department, setDepartment] = useState<string>(
    profile?.department || AU_DEPARTMENTS[0],
  );
  const [referenceCode, setReferenceCode] = useState('');
  const [isPinned, setIsPinned] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const allowedCategories: NoticeCategory[] = isAdmin
    ? [...NOTICE_CATEGORIES]
    : ['Campus Update', 'Event'];

  const filteredNotices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return notices
      .filter((n) => {
        if (categoryFilter !== 'All' && n.category !== categoryFilter) {
          return false;
        }
        if (!q) return true;
        return (
          n.title.toLowerCase().includes(q) ||
          n.summary.toLowerCase().includes(q) ||
          n.department.toLowerCase().includes(q) ||
          (n.referenceCode || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => Number(b.isPinned) - Number(a.isPinned));
  }, [notices, categoryFilter, searchQuery]);

  const handleOpenComposer = () => {
    if (!user) {
      void signIn();
      return;
    }
    setDepartment(profile?.department || AU_DEPARTMENTS[0]);
    setCategory(isAdmin ? 'Exam Notice' : 'Campus Update');
    setIsPinned(false);
    setFormError(null);
    setComposerOpen(true);
  };

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (title.trim().length < FIELD_LIMITS.noticeTitle.min) {
      setFormError('Title must be at least 4 characters.');
      return;
    }
    if (summary.trim().length < FIELD_LIMITS.noticeSummary.min) {
      setFormError('Summary must be at least 8 characters.');
      return;
    }
    if (body.trim().length < FIELD_LIMITS.noticeBody.min) {
      setFormError('Notice details must be at least 10 characters.');
      return;
    }

    setSubmitting(true);
    setFormError(null);
    try {
      await createCampusNotice({
        title,
        summary,
        body,
        category: allowedCategories.includes(category)
          ? category
          : 'Campus Update',
        department,
        referenceCode: isAdmin ? referenceCode : undefined,
        isPinned: isAdmin ? isPinned : false,
        authorUid: user.uid,
        authorName: profile?.displayName || user.displayName || 'AU Student',
      });
      setTitle('');
      setSummary('');
      setBody('');
      setReferenceCode('');
      setIsPinned(false);
      setComposerOpen(false);
      await onRefresh();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Unable to publish notice.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleTogglePin = async (notice: CampusNotice) => {
    await toggleNoticePin(notice.id, !notice.isPinned);
    await onRefresh();
    onSelectNotice({ ...notice, isPinned: !notice.isPinned });
  };

  const handleDelete = async (notice: CampusNotice) => {
    await deleteCampusNotice(notice.id);
    if (selectedNotice?.id === notice.id) {
      onSelectNotice(null);
    }
    await onRefresh();
  };

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E6E0D6] pb-6">
        <div>
          <p className="text-xs font-mono text-[#7A1C24] mb-1.5">
            University Circulars &amp; Student Bulletins
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#161614]">
            Notices &amp; Campus Updates
          </h1>
          <p className="text-sm text-[#5C5953] mt-2 max-w-2xl">
            Official examination timetables, library schedules, placement
            drives, and student club updates across Andhra University.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenComposer}
          className="px-4 py-2.5 text-sm font-medium bg-[#7A1C24] text-white rounded-lg hover:bg-[#61151C] transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{user ? 'Post Update' : 'Sign In to Post'}</span>
        </button>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div
          className="flex items-center gap-1 p-1 bg-[#EFECE5] rounded-lg overflow-x-auto"
          role="tablist"
          aria-label="Filter notices by category"
        >
          {(['All', ...NOTICE_CATEGORIES] as const).map((cat) => {
            const active = categoryFilter === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white text-[#161614] shadow-xs'
                    : 'text-[#5C5953] hover:text-[#161614]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-80">
          <Search className="w-4 h-4 text-[#6B675F] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search circulars, departments, ref..."
            aria-label="Search notices and updates"
            className="w-full pl-10 pr-4 py-2 text-sm bg-white border border-[#D9D2C5] rounded-lg focus:outline-none focus:border-[#7A1C24]"
          />
        </div>
      </div>

      {/* Notices Grid / Reader Split */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-40 bg-white border border-[#ECE7DE] rounded-xl animate-pulse"
            />
          ))}
        </div>
      ) : filteredNotices.length === 0 ? (
        <div className="bg-white border border-[#E6E0D6] rounded-xl p-10 text-center">
          <h2 className="font-serif text-xl font-semibold text-[#161614]">
            No matching notices found
          </h2>
          <p className="text-sm text-[#5C5953] mt-1.5">
            Try clearing your filter or publish a new campus update for fellow
            students.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 divide-y divide-[#ECE7DE] bg-white border border-[#E6E0D6] rounded-xl overflow-hidden">
            {filteredNotices.map((notice) => {
              const isSelected = selectedNotice?.id === notice.id;
              return (
                <button
                  key={notice.id}
                  type="button"
                  onClick={() => onSelectNotice(notice)}
                  className={`w-full text-left p-6 transition-colors cursor-pointer block ${
                    isSelected ? 'bg-[#FAF6F2]' : 'hover:bg-[#FAF8F5]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5C5953] mb-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium text-[#7A1C24]">
                        {notice.category}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{notice.department}</span>
                      {notice.referenceCode && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            {notice.referenceCode}
                          </span>
                        </>
                      )}
                    </div>
                    <span className="font-mono tabular-nums text-[#6B675F]">
                      {notice.isPinned ? 'Pinned · ' : ''}
                      {formatTimestamp(notice.createdAt)}
                    </span>
                  </div>

                  <h2 className="font-serif text-lg sm:text-xl font-semibold text-[#161614] leading-snug">
                    {notice.title}
                  </h2>
                  <p className="text-sm text-[#5C5953] mt-2 leading-relaxed">
                    {notice.summary}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Editorial Circular Reader */}
          <aside className="lg:col-span-5 lg:sticky lg:top-24 bg-white border border-[#E6E0D6] rounded-xl p-6 sm:p-8">
            {selectedNotice ? (
              <div>
                <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#ECE7DE]">
                  <div>
                    <p className="text-xs font-mono text-[#7A1C24]">
                      {selectedNotice.category}
                      {selectedNotice.referenceCode
                        ? ` · ${selectedNotice.referenceCode}`
                        : ''}
                    </p>
                    <h2 className="font-serif text-2xl font-semibold text-[#161614] mt-1.5 leading-snug">
                      {selectedNotice.title}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectNotice(null)}
                    aria-label="Close circular reader"
                    className="p-1.5 text-[#5C5953] hover:text-[#161614] rounded-lg hover:bg-[#F2EFE9] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <dl className="grid grid-cols-2 gap-3 py-4 border-b border-[#ECE7DE] text-xs">
                  <div>
                    <dt className="text-[#6B675F]">Issued By</dt>
                    <dd className="font-medium text-[#161614] mt-0.5">
                      {selectedNotice.authorName}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#6B675F]">Published</dt>
                    <dd className="font-mono tabular-nums text-[#161614] mt-0.5">
                      {formatTimestamp(selectedNotice.createdAt)}
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-[#6B675F]">Department / Office</dt>
                    <dd className="font-medium text-[#161614] mt-0.5">
                      {selectedNotice.department}
                    </dd>
                  </div>
                </dl>

                <div className="py-5 text-sm text-[#292524] leading-relaxed whitespace-pre-line">
                  {selectedNotice.body}
                </div>

                {(isAdmin || selectedNotice.authorUid === user?.uid) && (
                  <div className="pt-4 border-t border-[#ECE7DE] flex flex-wrap items-center gap-3">
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => void handleTogglePin(selectedNotice)}
                        className="px-3.5 py-2 text-xs font-medium border border-[#D9D2C5] rounded-lg hover:bg-[#F2EFE9] inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Pin className="w-3.5 h-3.5" />
                        <span>
                          {selectedNotice.isPinned ? 'Unpin Notice' : 'Pin Notice'}
                        </span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void handleDelete(selectedNotice)}
                      className="px-3.5 py-2 text-xs font-medium text-[#7A1C24] border border-[#E6D4D6] rounded-lg hover:bg-[#FAF1F2] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="py-8 text-center">
                <p className="font-serif text-lg font-semibold text-[#161614]">
                  Select a circular to read
                </p>
                <p className="text-xs text-[#5C5953] mt-1.5 max-w-xs mx-auto leading-relaxed">
                  Click any notice or campus update on the left to view the full
                  memorandum, issuing office, and reference number.
                </p>
              </div>
            )}
          </aside>
        </div>
      )}

      {/* Post Update / Notice Modal */}
      {composerOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#161614]/45 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="notice-composer-title"
        >
          <div className="bg-white border border-[#E6E0D6] rounded-xl max-w-xl w-full p-6 sm:p-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#ECE7DE]">
              <div>
                <p className="text-xs font-mono text-[#7A1C24]">
                  {isAdmin
                    ? 'Official Circular & Campus Notice'
                    : 'Student Campus Update'}
                </p>
                <h2
                  id="notice-composer-title"
                  className="font-serif text-2xl font-semibold text-[#161614] mt-1"
                >
                  Publish to Notice Board
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                aria-label="Close post notice form"
                className="p-2 text-[#5C5953] hover:text-[#161614] rounded-lg hover:bg-[#F2EFE9] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="notice-category"
                    className="block text-xs font-medium text-[#161614] mb-1.5"
                  >
                    Category
                  </label>
                  <select
                    id="notice-category"
                    value={category}
                    onChange={(e) =>
                      setCategory(e.target.value as NoticeCategory)
                    }
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D9D2C5] rounded-lg focus:outline-none focus:border-[#7A1C24]"
                  >
                    {allowedCategories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="notice-dept"
                    className="block text-xs font-medium text-[#161614] mb-1.5"
                  >
                    Department / Host
                  </label>
                  <select
                    id="notice-dept"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D9D2C5] rounded-lg focus:outline-none focus:border-[#7A1C24]"
                  >
                    {AU_DEPARTMENTS.map((dept) => (
                      <option key={dept} value={dept}>
                        {dept}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="notice-title"
                  className="block text-xs font-medium text-[#161614] mb-1.5"
                >
                  Headline
                </label>
                <input
                  id="notice-title"
                  type="text"
                  required
                  minLength={FIELD_LIMITS.noticeTitle.min}
                  maxLength={FIELD_LIMITS.noticeTitle.max}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., CSE Coding Club Seminar in CS-302"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D9D2C5] rounded-lg focus:outline-none focus:border-[#7A1C24]"
                />
              </div>

              <div>
                <label
                  htmlFor="notice-summary"
                  className="block text-xs font-medium text-[#161614] mb-1.5"
                >
                  One-line Summary
                </label>
                <input
                  id="notice-summary"
                  type="text"
                  required
                  minLength={FIELD_LIMITS.noticeSummary.min}
                  maxLength={FIELD_LIMITS.noticeSummary.max}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="Brief 1-sentence overview shown on the campus feed."
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D9D2C5] rounded-lg focus:outline-none focus:border-[#7A1C24]"
                />
              </div>

              <div>
                <label
                  htmlFor="notice-body"
                  className="block text-xs font-medium text-[#161614] mb-1.5"
                >
                  Full Circular / Details
                </label>
                <textarea
                  id="notice-body"
                  rows={4}
                  required
                  minLength={FIELD_LIMITS.noticeBody.min}
                  maxLength={FIELD_LIMITS.noticeBody.max}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Include dates, venue block, eligibility, and instructions."
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D9D2C5] rounded-lg focus:outline-none focus:border-[#7A1C24]"
                />
              </div>

              {isAdmin && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center pt-2">
                  <div>
                    <label
                      htmlFor="notice-ref"
                      className="block text-xs font-medium text-[#5C5953] mb-1.5"
                    >
                      Reference Code (Optional)
                    </label>
                    <input
                      id="notice-ref"
                      type="text"
                      maxLength={FIELD_LIMITS.referenceCode.max}
                      value={referenceCode}
                      onChange={(e) => setReferenceCode(e.target.value)}
                      placeholder="AU/EXAM/2026-415"
                      className="w-full px-3.5 py-2 text-sm font-mono bg-white border border-[#D9D2C5] rounded-lg focus:outline-none focus:border-[#7A1C24]"
                    />
                  </div>
                  <label className="flex items-center gap-2.5 text-sm text-[#161614] pt-5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isPinned}
                      onChange={(e) => setIsPinned(e.target.checked)}
                      className="w-4 h-4 accent-[#7A1C24]"
                    />
                    <span>Pin to top of Notice Board</span>
                  </label>
                </div>
              )}

              {formError && (
                <p className="text-xs font-medium text-[#7A1C24]">{formError}</p>
              )}

              <div className="pt-4 border-t border-[#ECE7DE] flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setComposerOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-[#5C5953] hover:text-[#161614] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 text-sm font-medium bg-[#7A1C24] text-white rounded-lg hover:bg-[#61151C] transition-colors cursor-pointer disabled:opacity-60"
                >
                  {submitting ? 'Publishing...' : 'Publish Notice'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
