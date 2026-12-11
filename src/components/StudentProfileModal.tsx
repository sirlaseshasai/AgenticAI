import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  AU_DEPARTMENTS,
  FIELD_LIMITS,
  YEAR_OF_STUDY_OPTIONS,
  type YearOfStudy,
} from '../types/campus';

interface StudentProfileModalProps {
  open: boolean;
  onClose: () => void;
}

export function StudentProfileModal({
  open,
  onClose,
}: StudentProfileModalProps) {
  const { user, profile, privateInfo, isAdmin, saveStudentProfile, signOut } =
    useAuth();

  const [displayName, setDisplayName] = useState('');
  const [department, setDepartment] = useState<string>(AU_DEPARTMENTS[0]);
  const [yearOfStudy, setYearOfStudy] = useState<YearOfStudy>('3rd Year');
  const [skillsText, setSkillsText] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setDisplayName(profile?.displayName || user?.displayName || '');
      setDepartment(profile?.department || AU_DEPARTMENTS[0]);
      setYearOfStudy(profile?.yearOfStudy || '3rd Year');
      setSkillsText((profile?.skills || []).join(', '));
      setRollNumber(privateInfo?.rollNumber || '');
      setPhone(privateInfo?.phone || '');
      setFeedback(null);
    }
  }, [open, profile, privateInfo, user]);

  if (!open || !user) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (displayName.trim().length < FIELD_LIMITS.displayName.min) {
      setFeedback('Please enter at least 2 characters for your display name.');
      return;
    }
    setSaving(true);
    setFeedback(null);
    try {
      const skills = skillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 8);
      await saveStudentProfile({
        displayName,
        department,
        yearOfStudy,
        skills,
        rollNumber,
        phone,
      });
      setFeedback('Student profile updated.');
    } catch (err) {
      setFeedback(
        err instanceof Error ? err.message : 'Unable to save profile.',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#161614]/45 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="student-profile-heading"
    >
      <div className="bg-white border border-[#E6E0D6] rounded-xl max-w-lg w-full p-6 sm:p-8 max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#ECE7DE]">
          <div>
            <p className="text-xs font-mono text-[#5C5953]">
              {isAdmin ? 'Campus Coordinator Account' : 'Verified Student Account'}
            </p>
            <h2
              id="student-profile-heading"
              className="font-serif text-2xl font-semibold text-[#161614] mt-1"
            >
              Student Profile
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile dialog"
            className="p-2 text-[#5C5953] hover:text-[#161614] rounded-lg hover:bg-[#F2EFE9] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#5C5953] mb-1.5">
              University Email (Private)
            </label>
            <input
              type="text"
              value={user.email || ''}
              disabled
              className="w-full px-3.5 py-2.5 text-sm bg-[#F5F2EC] border border-[#E6E0D6] rounded-lg text-[#5C5953]"
            />
          </div>

          <div>
            <label
              htmlFor="profile-name"
              className="block text-xs font-medium text-[#161614] mb-1.5"
            >
              Display Name
            </label>
            <input
              id="profile-name"
              type="text"
              required
              minLength={FIELD_LIMITS.displayName.min}
              maxLength={FIELD_LIMITS.displayName.max}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D9D2C5] rounded-lg focus:outline-none focus:border-[#7A1C24]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="profile-dept"
                className="block text-xs font-medium text-[#161614] mb-1.5"
              >
                Department
              </label>
              <select
                id="profile-dept"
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

            <div>
              <label
                htmlFor="profile-year"
                className="block text-xs font-medium text-[#161614] mb-1.5"
              >
                Academic Year
              </label>
              <select
                id="profile-year"
                value={yearOfStudy}
                onChange={(e) => setYearOfStudy(e.target.value as YearOfStudy)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D9D2C5] rounded-lg focus:outline-none focus:border-[#7A1C24]"
              >
                {YEAR_OF_STUDY_OPTIONS.map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="profile-skills"
              className="block text-xs font-medium text-[#161614] mb-1.5"
            >
              Hackathon Skills (comma-separated, max 8)
            </label>
            <input
              id="profile-skills"
              type="text"
              value={skillsText}
              onChange={(e) => setSkillsText(e.target.value)}
              placeholder="React, Python, Embedded C, Figma"
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D9D2C5] rounded-lg focus:outline-none focus:border-[#7A1C24]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#ECE7DE]">
            <div>
              <label
                htmlFor="profile-roll"
                className="block text-xs font-medium text-[#5C5953] mb-1.5"
              >
                AU Registration No. (Private)
              </label>
              <input
                id="profile-roll"
                type="text"
                maxLength={32}
                value={rollNumber}
                onChange={(e) => setRollNumber(e.target.value)}
                placeholder="322106410..."
                className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-[#D9D2C5] rounded-lg focus:outline-none focus:border-[#7A1C24]"
              />
            </div>
            <div>
              <label
                htmlFor="profile-phone"
                className="block text-xs font-medium text-[#5C5953] mb-1.5"
              >
                Campus Contact (Private)
              </label>
              <input
                id="profile-phone"
                type="text"
                maxLength={24}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98..."
                className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-[#D9D2C5] rounded-lg focus:outline-none focus:border-[#7A1C24]"
              />
            </div>
          </div>

          {feedback && (
            <p className="text-xs font-medium text-[#1B4965]">{feedback}</p>
          )}

          <div className="pt-4 flex items-center justify-between gap-4 border-t border-[#ECE7DE]">
            <button
              type="button"
              onClick={async () => {
                await signOut();
                onClose();
              }}
              className="px-4 py-2 text-sm font-medium text-[#7A1C24] border border-[#E6D4D6] rounded-lg hover:bg-[#FAF1F2] transition-colors cursor-pointer"
            >
              Sign Out
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-sm font-medium bg-[#7A1C24] text-white rounded-lg hover:bg-[#61151C] transition-colors cursor-pointer disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
