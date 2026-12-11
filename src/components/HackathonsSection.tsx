import { useMemo, useState, type FormEvent } from 'react';
import { Plus, Search, Trash2, Users, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { AU_CAMPUS_IMAGES } from '../data/auCampusDirectory';
import {
  createHackathonJoinRequest,
  createHackathonPost,
  deleteHackathonPost,
  fetchJoinRequestsForPost,
  updateHackathonPostStatus,
  updateJoinRequestStatus,
} from '../services/campusFirestore';
import {
  FIELD_LIMITS,
  HACKATHON_MODES,
  type HackathonJoinRequest,
  type HackathonMode,
  type HackathonPost,
} from '../types/campus';
import { getTodayInputDate } from '../utils/dates';
import { CampusImage } from './CampusImage';

interface HackathonsSectionProps {
  posts: HackathonPost[];
  loading: boolean;
  onRefresh: () => Promise<void>;
}

export function HackathonsSection({
  posts,
  loading,
  onRefresh,
}: HackathonsSectionProps) {
  const { user, profile, isAdmin, signIn } = useAuth();
  const [modeFilter, setModeFilter] = useState<'All' | HackathonMode>('All');
  const [statusFilter, setStatusFilter] = useState<'recruiting' | 'all'>(
    'recruiting',
  );
  const [searchQuery, setSearchQuery] = useState('');

  // Create team post modal
  const [composerOpen, setComposerOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [hackathonName, setHackathonName] = useState('');
  const [hackathonDate, setHackathonDate] = useState(getTodayInputDate());
  const [mode, setMode] = useState<HackathonMode>('On-Campus');
  const [teamSizeTarget, setTeamSizeTarget] = useState(4);
  const [currentMembers, setCurrentMembers] = useState(1);
  const [neededRolesText, setNeededRolesText] = useState('');
  const [techStackText, setTechStackText] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Join requests modal
  const [activePost, setActivePost] = useState<HackathonPost | null>(null);
  const [requests, setRequests] = useState<HackathonJoinRequest[]>([]);
  const [requestsLoading, setRequestsLoading] = useState(false);
  const [roleOffered, setRoleOffered] = useState('');
  const [pitch, setPitch] = useState('');
  const [contactHandle, setContactHandle] = useState('');
  const [reqSubmitting, setReqSubmitting] = useState(false);
  const [reqError, setReqError] = useState<string | null>(null);

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return posts.filter((p) => {
      if (statusFilter === 'recruiting' && p.status !== 'recruiting') {
        return false;
      }
      if (modeFilter !== 'All' && p.mode !== modeFilter) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.hackathonName.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.neededRoles.some((r) => r.toLowerCase().includes(q)) ||
        p.techStack.some((s) => s.toLowerCase().includes(q)) ||
        p.authorDepartment.toLowerCase().includes(q)
      );
    });
  }, [posts, modeFilter, statusFilter, searchQuery]);

  const handleOpenComposer = () => {
    if (!user) {
      void signIn();
      return;
    }
    setFormError(null);
    setHackathonDate(getTodayInputDate());
    setComposerOpen(true);
  };

  const handleCreatePost = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (title.trim().length < FIELD_LIMITS.hackTitle.min) {
      setFormError('Post headline must be at least 4 characters.');
      return;
    }
    if (description.trim().length < FIELD_LIMITS.hackDescription.min) {
      setFormError('Project pitch must be at least 10 characters.');
      return;
    }

    const neededRoles = neededRolesText
      .split(',')
      .map((r) => r.trim())
      .filter(Boolean)
      .slice(0, 6);
    const techStack = techStackText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 8);

    if (neededRoles.length === 0) {
      setFormError('List at least one role you are looking for.');
      return;
    }
    if (techStack.length === 0) {
      setFormError('List at least one stack or skill area.');
      return;
    }

    setSubmitting(true);
    setFormError(null);
    try {
      await createHackathonPost({
        title,
        hackathonName,
        hackathonDate,
        description,
        neededRoles,
        techStack,
        teamSizeTarget,
        currentMembers: Math.min(currentMembers, teamSizeTarget),
        mode,
        authorUid: user.uid,
        authorName: profile?.displayName || user.displayName || 'AU Student',
        authorDepartment:
          profile?.department || 'Andhra University Student',
      });
      setTitle('');
      setHackathonName('');
      setNeededRolesText('');
      setTechStackText('');
      setDescription('');
      setComposerOpen(false);
      await onRefresh();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Unable to create team listing.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const openRequestsModal = async (post: HackathonPost) => {
    if (!user) {
      void signIn();
      return;
    }
    setActivePost(post);
    setRequests([]);
    setReqError(null);
    setRoleOffered(post.neededRoles[0] || '');
    setPitch('');
    setContactHandle('');
    setRequestsLoading(true);
    try {
      const list = await fetchJoinRequestsForPost(
        post.id,
        user.uid,
        post.authorUid === user.uid,
        isAdmin,
      );
      setRequests(list);
    } catch (err) {
      setReqError(
        err instanceof Error ? err.message : 'Unable to load applications.',
      );
    } finally {
      setRequestsLoading(false);
    }
  };

  const handleSubmitRequest = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !activePost) return;
    if (pitch.trim().length < FIELD_LIMITS.pitch.min) {
      setReqError('Please write at least 8 characters about how you can help.');
      return;
    }

    setReqSubmitting(true);
    setReqError(null);
    try {
      await createHackathonJoinRequest({
        postId: activePost.id,
        applicantUid: user.uid,
        applicantName: profile?.displayName || user.displayName || 'AU Student',
        applicantDepartment:
          profile?.department || 'Andhra University Student',
        roleOffered,
        pitch,
        contactHandle,
      });
      setPitch('');
      setContactHandle('');
      const refreshed = await fetchJoinRequestsForPost(
        activePost.id,
        user.uid,
        activePost.authorUid === user.uid,
        isAdmin,
      );
      setRequests(refreshed);
    } catch (err) {
      setReqError(
        err instanceof Error ? err.message : 'Unable to send join request.',
      );
    } finally {
      setReqSubmitting(false);
    }
  };

  const handleRequestDecision = async (
    requestId: string,
    status: 'accepted' | 'declined',
  ) => {
    if (!user || !activePost) return;
    await updateJoinRequestStatus(activePost.id, requestId, status);
    if (status === 'accepted') {
      const nextCount = Math.min(
        activePost.teamSizeTarget,
        activePost.currentMembers + 1,
      );
      const nextStatus =
        nextCount >= activePost.teamSizeTarget ? 'full' : 'recruiting';
      await updateHackathonPostStatus(activePost.id, nextStatus, nextCount);
      setActivePost({
        ...activePost,
        currentMembers: nextCount,
        status: nextStatus,
      });
      await onRefresh();
    }
    const refreshed = await fetchJoinRequestsForPost(
      activePost.id,
      user.uid,
      activePost.authorUid === user.uid,
      isAdmin,
    );
    setRequests(refreshed);
  };

  const handleStatusChange = async (
    post: HackathonPost,
    nextStatus: 'recruiting' | 'full' | 'closed',
  ) => {
    await updateHackathonPostStatus(post.id, nextStatus, post.currentMembers);
    await onRefresh();
  };

  const handleDeletePost = async (post: HackathonPost) => {
    await deleteHackathonPost(post.id);
    if (activePost?.id === post.id) {
      setActivePost(null);
    }
    await onRefresh();
  };

  return (
    <div className="space-y-8">
      {/* Header Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch border-b border-[#E6E0D6] pb-8">
        <div className="lg:col-span-7 flex flex-col justify-between">
          <div>
            <p className="text-xs font-mono text-[#7A1C24] mb-1.5">
              a-hub &amp; Inter-Department Team Matching
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#161614]">
              Hackathon Partner Finder
            </h1>
            <p className="text-sm text-[#5C5953] mt-2 max-w-xl leading-relaxed">
              Match with Andhra University builders across CSE, IT, ECE,
              Mechanical, and Design for Smart India Hackathon, coastal tech
              sprints, and weekend builds at a-hub.
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={handleOpenComposer}
              className="px-4 py-2.5 text-sm font-medium bg-[#7A1C24] text-white rounded-lg hover:bg-[#61151C] transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{user ? 'Post Team Listing' : 'Sign In to Post Team'}</span>
            </button>
            <span className="text-xs font-mono tabular-nums text-[#5C5953]">
              {posts.filter((p) => p.status === 'recruiting').length} teams
              currently recruiting
            </span>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="h-48 lg:h-full rounded-xl overflow-hidden border border-[#E6E0D6] bg-[#EFECE5]">
            <CampusImage
              src={AU_CAMPUS_IMAGES.hackathon}
              alt="Students prototyping hardware and software together in campus innovation lab"
              fallbackTitle="AU Hackathon Makerspace"
              className="w-full h-full lg:h-full object-cover"
            />
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div
            className="flex items-center gap-1 p-1 bg-[#EFECE5] rounded-lg"
            role="tablist"
            aria-label="Filter hackathon posts by mode"
          >
            {(['All', ...HACKATHON_MODES] as const).map((m) => {
              const active = modeFilter === m;
              return (
                <button
                  key={m}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setModeFilter(m)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white text-[#161614] shadow-xs'
                      : 'text-[#5C5953] hover:text-[#161614]'
                  }`}
                >
                  {m}
                </button>
              );
            })}
          </div>

          <div
            className="flex items-center gap-1 p-1 bg-[#EFECE5] rounded-lg"
            role="tablist"
            aria-label="Filter by recruiting status"
          >
            <button
              type="button"
              role="tab"
              aria-selected={statusFilter === 'recruiting'}
              onClick={() => setStatusFilter('recruiting')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                statusFilter === 'recruiting'
                  ? 'bg-white text-[#161614] shadow-xs'
                  : 'text-[#5C5953] hover:text-[#161614]'
              }`}
            >
              Recruiting Only
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={statusFilter === 'all'}
              onClick={() => setStatusFilter('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                statusFilter === 'all'
                  ? 'bg-white text-[#161614] shadow-xs'
                  : 'text-[#5C5953] hover:text-[#161614]'
              }`}
            >
              All Teams
            </button>
          </div>
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="w-4 h-4 text-[#6B675F] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search React, Embedded, ML..."
            aria-label="Search hackathon team listings"
            className="w-full pl-10 pr-4 py-2 text-sm bg-white border border-[#D9D2C5] rounded-lg focus:outline-none focus:border-[#7A1C24]"
          />
        </div>
      </div>

      {/* Team Listings */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-52 bg-white border border-[#ECE7DE] rounded-xl animate-pulse"
            />
          ))}
        </div>
      ) : filteredPosts.length === 0 ? (
        <div className="bg-white border border-[#E6E0D6] rounded-xl p-10 text-center">
          <h2 className="font-serif text-xl font-semibold text-[#161614]">
            No teams match your search
          </h2>
          <p className="text-sm text-[#5C5953] mt-1.5">
            Start a new team listing and invite teammates from other AU
            departments.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredPosts.map((post) => {
            const isOwner = user?.uid === post.authorUid;
            return (
              <article
                key={post.id}
                className="bg-white border border-[#E6E0D6] rounded-xl p-6 flex flex-col justify-between gap-5"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5C5953] mb-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-[#1B4965]">
                        {post.mode}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-[#161614]">
                        {post.hackathonName}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {post.hackathonDate}
                      </span>
                    </div>
                    <span
                      className={`font-medium capitalize ${
                        post.status === 'recruiting'
                          ? 'text-emerald-700'
                          : 'text-[#6B675F]'
                      }`}
                    >
                      {post.status}
                    </span>
                  </div>

                  <h2 className="font-serif text-xl font-semibold text-[#161614] leading-snug">
                    {post.title}
                  </h2>

                  <p className="text-sm text-[#5C5953] mt-2 leading-relaxed">
                    {post.description}
                  </p>

                  <dl className="mt-4 pt-4 border-t border-[#F2EFE9] space-y-1.5 text-xs">
                    <div className="flex flex-wrap gap-1.5">
                      <dt className="text-[#6B675F]">Looking for:</dt>
                      <dd className="font-medium text-[#7A1C24]">
                        {post.neededRoles.join(' · ')}
                      </dd>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <dt className="text-[#6B675F]">Stack:</dt>
                      <dd className="font-mono text-[#161614]">
                        {post.techStack.join(' · ')}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="pt-4 border-t border-[#ECE7DE] flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs text-[#5C5953]">
                    <p className="font-medium text-[#161614]">
                      Lead: {post.authorName}
                    </p>
                    <p className="font-mono tabular-nums text-[#6B675F] mt-0.5">
                      Team {post.currentMembers}/{post.teamSizeTarget} ·{' '}
                      {post.authorDepartment}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {post.status !== 'closed' && (
                      <button
                        type="button"
                        onClick={() => void openRequestsModal(post)}
                        className="px-3.5 py-2 text-xs font-medium bg-[#7A1C24] text-white rounded-lg hover:bg-[#61151C] transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <Users className="w-3.5 h-3.5" />
                        <span>
                          {isOwner ? 'Applications' : 'Request to Join'}
                        </span>
                      </button>
                    )}

                    {isOwner && post.status === 'recruiting' && (
                      <button
                        type="button"
                        onClick={() => void handleStatusChange(post, 'full')}
                        className="px-3 py-2 text-xs font-medium border border-[#D9D2C5] text-[#161614] rounded-lg hover:bg-[#F2EFE9] cursor-pointer whitespace-nowrap shrink-0"
                      >
                        Mark Full
                      </button>
                    )}

                    {(isOwner || isAdmin) && (
                      <button
                        type="button"
                        onClick={() => void handleDeletePost(post)}
                        aria-label={`Delete ${post.title}`}
                        className="p-2 text-[#7A1C24] hover:bg-[#FAF1F2] rounded-lg transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Create Team Listing Modal */}
      {composerOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#161614]/45 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="hack-composer-heading"
        >
          <div className="bg-white border border-[#E6E0D6] rounded-xl max-w-xl w-full p-6 sm:p-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#ECE7DE]">
              <div>
                <p className="text-xs font-mono text-[#7A1C24]">
                  Team Recruitment
                </p>
                <h2
                  id="hack-composer-heading"
                  className="font-serif text-2xl font-semibold text-[#161614] mt-1"
                >
                  Find Hackathon Partners
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                aria-label="Close hackathon form"
                className="p-2 text-[#5C5953] hover:text-[#161614] rounded-lg hover:bg-[#F2EFE9] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreatePost} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="hack-title"
                  className="block text-xs font-medium text-[#161614] mb-1.5"
                >
                  Team Headline
                </label>
                <input
                  id="hack-title"
                  type="text"
                  required
                  minLength={FIELD_LIMITS.hackTitle.min}
                  maxLength={FIELD_LIMITS.hackTitle.max}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Looking for ML & UI/UX Partners for Smart Health Track"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D9D2C5] rounded-lg focus:outline-none focus:border-[#7A1C24]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="hack-event"
                    className="block text-xs font-medium text-[#161614] mb-1.5"
                  >
                    Hackathon / Event Name
                  </label>
                  <input
                    id="hack-event"
                    type="text"
                    required
                    minLength={FIELD_LIMITS.hackathonName.min}
                    maxLength={FIELD_LIMITS.hackathonName.max}
                    value={hackathonName}
                    onChange={(e) => setHackathonName(e.target.value)}
                    placeholder="Smart India Hackathon / a-hub Sprint"
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D9D2C5] rounded-lg focus:outline-none focus:border-[#7A1C24]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="hack-date"
                    className="block text-xs font-medium text-[#161614] mb-1.5"
                  >
                    Event Date
                  </label>
                  <input
                    id="hack-date"
                    type="date"
                    required
                    value={hackathonDate}
                    onChange={(e) => setHackathonDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-[#D9D2C5] rounded-lg focus:outline-none focus:border-[#7A1C24]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label
                    htmlFor="hack-mode"
                    className="block text-xs font-medium text-[#161614] mb-1.5"
                  >
                    Format
                  </label>
                  <select
                    id="hack-mode"
                    value={mode}
                    onChange={(e) => setMode(e.target.value as HackathonMode)}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D9D2C5] rounded-lg focus:outline-none focus:border-[#7A1C24]"
                  >
                    {HACKATHON_MODES.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="hack-current"
                    className="block text-xs font-medium text-[#161614] mb-1.5"
                  >
                    Current Members
                  </label>
                  <input
                    id="hack-current"
                    type="number"
                    min={1}
                    max={6}
                    value={currentMembers}
                    onChange={(e) => setCurrentMembers(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-[#D9D2C5] rounded-lg focus:outline-none focus:border-[#7A1C24]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="hack-target"
                    className="block text-xs font-medium text-[#161614] mb-1.5"
                  >
                    Target Team Size
                  </label>
                  <input
                    id="hack-target"
                    type="number"
                    min={2}
                    max={6}
                    value={teamSizeTarget}
                    onChange={(e) => setTeamSizeTarget(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-[#D9D2C5] rounded-lg focus:outline-none focus:border-[#7A1C24]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="hack-roles"
                    className="block text-xs font-medium text-[#161614] mb-1.5"
                  >
                    Roles Needed (comma-separated)
                  </label>
                  <input
                    id="hack-roles"
                    type="text"
                    required
                    value={neededRolesText}
                    onChange={(e) => setNeededRolesText(e.target.value)}
                    placeholder="Backend Dev, UI Designer"
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D9D2C5] rounded-lg focus:outline-none focus:border-[#7A1C24]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="hack-stack"
                    className="block text-xs font-medium text-[#161614] mb-1.5"
                  >
                    Tech Stack (comma-separated)
                  </label>
                  <input
                    id="hack-stack"
                    type="text"
                    required
                    value={techStackText}
                    onChange={(e) => setTechStackText(e.target.value)}
                    placeholder="React, Python, ESP32"
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D9D2C5] rounded-lg focus:outline-none focus:border-[#7A1C24]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="hack-desc"
                  className="block text-xs font-medium text-[#161614] mb-1.5"
                >
                  Idea &amp; Expectations
                </label>
                <textarea
                  id="hack-desc"
                  rows={3}
                  required
                  minLength={FIELD_LIMITS.hackDescription.min}
                  maxLength={FIELD_LIMITS.hackDescription.max}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe the problem statement, what you already built, and meeting schedule on campus."
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D9D2C5] rounded-lg focus:outline-none focus:border-[#7A1C24]"
                />
              </div>

              {formError && (
                <p className="text-xs font-medium text-[#7A1C24]">
                  {formError}
                </p>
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
                  {submitting ? 'Publishing...' : 'Publish Team Post'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Join Requests Modal */}
      {activePost && user && (
        <div
          className="fixed inset-0 z-50 bg-[#161614]/45 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="join-request-heading"
        >
          <div className="bg-white border border-[#E6E0D6] rounded-xl max-w-lg w-full p-6 sm:p-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#ECE7DE]">
              <div>
                <p className="text-xs font-mono text-[#1B4965]">
                  {activePost.hackathonName}
                </p>
                <h2
                  id="join-request-heading"
                  className="font-serif text-xl font-semibold text-[#161614] mt-1"
                >
                  {activePost.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActivePost(null)}
                aria-label="Close team applications dialog"
                className="p-2 text-[#5C5953] hover:text-[#161614] rounded-lg hover:bg-[#F2EFE9] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-5 space-y-5">
              {requestsLoading ? (
                <p className="text-sm text-[#5C5953]">
                  Loading join requests...
                </p>
              ) : requests.length > 0 ? (
                <div className="space-y-3">
                  <p className="text-xs font-medium text-[#5C5953]">
                    {activePost.authorUid === user.uid
                      ? 'Incoming Teammate Applications'
                      : 'Your Application'}
                  </p>
                  {requests.map((r) => (
                    <div
                      key={r.id}
                      className="p-4 bg-[#FAF8F5] border border-[#E6E0D6] rounded-lg space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-[#161614]">
                          {r.applicantName} · {r.roleOffered}
                        </span>
                        <span className="font-mono uppercase text-[#1B4965]">
                          {r.status}
                        </span>
                      </div>
                      <p className="text-xs text-[#6B675F]">
                        {r.applicantDepartment}
                      </p>
                      <p className="text-sm text-[#292524]">{r.pitch}</p>
                      <p className="text-xs font-mono text-[#5C5953]">
                        Contact: {r.contactHandle}
                      </p>

                      {(activePost.authorUid === user.uid || isAdmin) &&
                        r.status === 'pending' && (
                          <div className="pt-2 flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                void handleRequestDecision(r.id, 'accepted')
                              }
                              className="px-3 py-1.5 text-xs font-medium bg-emerald-700 text-white rounded-md hover:bg-emerald-800 cursor-pointer"
                            >
                              Accept Partner
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                void handleRequestDecision(r.id, 'declined')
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
                  {activePost.authorUid === user.uid
                    ? 'No applications yet.'
                    : 'Send a quick pitch with your role and GitHub/Discord/campus meetup preference.'}
                </p>
              )}

              {activePost.authorUid !== user.uid &&
                activePost.status === 'recruiting' && (
                  <form
                    onSubmit={handleSubmitRequest}
                    className="pt-4 border-t border-[#ECE7DE] space-y-3"
                  >
                    <div>
                      <label
                        htmlFor="req-role"
                        className="block text-xs font-medium text-[#161614] mb-1"
                      >
                        Role You Offer
                      </label>
                      <input
                        id="req-role"
                        type="text"
                        required
                        minLength={FIELD_LIMITS.roleOffered.min}
                        maxLength={FIELD_LIMITS.roleOffered.max}
                        value={roleOffered}
                        onChange={(e) => setRoleOffered(e.target.value)}
                        placeholder="e.g., Frontend & Figma UI"
                        className="w-full px-3.5 py-2 text-sm bg-white border border-[#D9D2C5] rounded-lg focus:outline-none focus:border-[#7A1C24]"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="req-pitch"
                        className="block text-xs font-medium text-[#161614] mb-1"
                      >
                        Skills &amp; Past Builds
                      </label>
                      <textarea
                        id="req-pitch"
                        rows={3}
                        required
                        minLength={FIELD_LIMITS.pitch.min}
                        maxLength={FIELD_LIMITS.pitch.max}
                        value={pitch}
                        onChange={(e) => setPitch(e.target.value)}
                        placeholder="Share relevant projects, frameworks, or availability on campus."
                        className="w-full px-3.5 py-2 text-sm bg-white border border-[#D9D2C5] rounded-lg focus:outline-none focus:border-[#7A1C24]"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="req-handle"
                        className="block text-xs font-medium text-[#161614] mb-1"
                      >
                        GitHub / Discord / Campus Contact
                      </label>
                      <input
                        id="req-handle"
                        type="text"
                        required
                        minLength={FIELD_LIMITS.contactMethod.min}
                        maxLength={FIELD_LIMITS.contactMethod.max}
                        value={contactHandle}
                        onChange={(e) => setContactHandle(e.target.value)}
                        placeholder="github.com/yourhandle or a-hub at 16:00"
                        className="w-full px-3.5 py-2 text-sm bg-white border border-[#D9D2C5] rounded-lg focus:outline-none focus:border-[#7A1C24]"
                      />
                    </div>

                    {reqError && (
                      <p className="text-xs font-medium text-[#7A1C24]">
                        {reqError}
                      </p>
                    )}

                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={reqSubmitting}
                        className="px-4 py-2 text-sm font-medium bg-[#7A1C24] text-white rounded-lg hover:bg-[#61151C] transition-colors cursor-pointer disabled:opacity-60"
                      >
                        {reqSubmitting ? 'Sending...' : 'Send Application'}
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
