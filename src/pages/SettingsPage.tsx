import React, { useEffect, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Download,
  KeyRound,
  LogOut,
  Trash2,
  User,
} from 'lucide-react';
import * as api from '@/api/gradiApi';
import * as auth from '@/auth/auth';
import { GradingRulesPanel } from '@/components/grading/GradingRulesPanel';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import {
  GWA_DECIMAL_OPTIONS,
  TERM_SHORT_LABELS,
  YEAR_LEVEL_OPTIONS,
} from '@/services/constants';
import { useAppState } from '@/state/AppStateContext';
import { useRouter } from '@/state/RouterContext';
import { useTheme, type ThemePreference } from '@/state/ThemeContext';
import type { GwaDecimals } from '@/types/gradi';

export function SettingsPage() {
  const { navigate } = useRouter();
  const { preference, setPreference } = useTheme();
  const {
    session,
    snapshot,
    selectedSemester,
    selectSemester,
    updateProfileAction,
    refreshWorkspace,
    signOutAction,
    showToast,
  } = useAppState();

  const profile = snapshot?.profile;
  const semesters = snapshot?.semesters ?? [];
  const gradingProfiles = snapshot?.gradingProfiles ?? [];

  const [fullName, setFullName] = useState('');
  const [university, setUniversity] = useState('MSU-IIT');
  const [program, setProgram] = useState('');
  const [yearLevel, setYearLevel] = useState('1st Year');
  const [gwaDecimals, setGwaDecimals] = useState<GwaDecimals>(2);
  const [savingProfile, setSavingProfile] = useState(false);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [savingPassword, setSavingPassword] = useState(false);

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [rulesExpanded, setRulesExpanded] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setFullName(profile.full_name);
    setUniversity(profile.university || 'MSU-IIT');
    setProgram(profile.program);
    setYearLevel(profile.year_level || '1st Year');
    setGwaDecimals(profile.gwa_decimals || 2);
  }, [profile]);

  const activeGradingProfile =
    gradingProfiles.find(
      (gp) => gp.id === profile?.default_grading_profile_id,
    ) ?? gradingProfiles[0];

  const activeRules = (snapshot?.gradingRules ?? []).filter(
    (r) => r.grading_profile_id === activeGradingProfile?.id,
  );

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (fullName.trim().length < 2) {
      showToast(
        'error',
        'Name too short',
        'Enter at least 2 characters for your full name.',
      );
      return;
    }
    setSavingProfile(true);
    try {
      await updateProfileAction({
        full_name: fullName.trim(),
        university: university.trim() || 'MSU-IIT',
        program: program.trim(),
        year_level: yearLevel,
        gwa_decimals: gwaDecimals,
      });
      showToast('success', 'Profile saved');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    if (newPassword.length < 8) {
      setPasswordError('Password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('Passwords do not match.');
      return;
    }
    setSavingPassword(true);
    try {
      const res = await auth.updatePassword(newPassword);
      if (res.error) {
        setPasswordError(res.error);
        return;
      }
      setNewPassword('');
      setConfirmPassword('');
      showToast('success', 'Password changed');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleExportJson = async () => {
    if (!session?.user.id) return;
    const json = await api.exportUserData(session.user.id);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const today = new Date().toISOString().slice(0, 10);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gradi-export-${today}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('success', 'Export downloaded', `gradi-export-${today}.json`);
  };

  const handleDeleteAllData = async () => {
    if (!session?.user.id) return;
    await api.deleteAllUserAcademicData(session.user.id);
    await refreshWorkspace();
    showToast(
      'info',
      'Gradi data cleared',
      'Your login account is preserved and ready for a fresh start.',
    );
    navigate('#/dashboard');
  };

  const handleSignOut = async () => {
    await signOutAction();
    navigate('#/login');
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <section className="gradi-card p-5 space-y-3" aria-labelledby="appearance-heading">
        <div>
          <h3 id="appearance-heading" className="text-base font-semibold text-white">Appearance</h3>
          <p className="mt-1 text-xs text-[#71717A]">Choose how Gradi looks on this device.</p>
        </div>
        <label htmlFor="theme-preference" className="sr-only">Color theme</label>
        <select
          id="theme-preference"
          value={preference}
          onChange={(event) => setPreference(event.target.value as ThemePreference)}
          className="w-full max-w-sm min-h-[44px] rounded-xl bg-[#1E1E24] border border-[#26262C] px-3.5 text-sm text-white focus:outline-none focus:border-[#5CD8B4]"
        >
          <option value="system">Use device setting</option>
          <option value="light">Light mode</option>
          <option value="dark">Dark mode</option>
        </select>
      </section>

      {/* 1. Profile */}
      <form onSubmit={handleSaveProfile} className="gradi-card p-5 space-y-4">
        <div className="flex items-center gap-2">
          <User className="h-4 w-4 text-[#5CD8B4]" />
          <h3 className="text-base font-semibold text-white">Profile</h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="set-name"
              className="block text-sm font-medium text-[#A1A1AA] mb-1.5"
            >
              Full name
            </label>
            <input
              id="set-name"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full min-h-[44px] rounded-xl bg-[#1E1E24] border border-[#26262C] px-3.5 text-sm text-white focus:outline-none focus:border-[#5CD8B4]"
            />
          </div>

          <div>
            <label
              htmlFor="set-univ"
              className="block text-sm font-medium text-[#A1A1AA] mb-1.5"
            >
              University
            </label>
            <input
              id="set-univ"
              type="text"
              value={university}
              onChange={(e) => setUniversity(e.target.value)}
              placeholder="MSU-IIT"
              className="w-full min-h-[44px] rounded-xl bg-[#1E1E24] border border-[#26262C] px-3.5 text-sm text-white focus:outline-none focus:border-[#5CD8B4]"
            />
          </div>

          <div>
            <label
              htmlFor="set-program"
              className="block text-sm font-medium text-[#A1A1AA] mb-1.5"
            >
              Program / Course
            </label>
            <input
              id="set-program"
              type="text"
              value={program}
              onChange={(e) => setProgram(e.target.value)}
              placeholder="BS Computer Science"
              className="w-full min-h-[44px] rounded-xl bg-[#1E1E24] border border-[#26262C] px-3.5 text-sm text-white focus:outline-none focus:border-[#5CD8B4]"
            />
          </div>

          <div>
            <label
              htmlFor="set-year"
              className="block text-sm font-medium text-[#A1A1AA] mb-1.5"
            >
              Year level
            </label>
            <select
              id="set-year"
              value={yearLevel}
              onChange={(e) => setYearLevel(e.target.value)}
              className="w-full min-h-[44px] rounded-xl bg-[#1E1E24] border border-[#26262C] px-3.5 text-sm text-white focus:outline-none focus:border-[#5CD8B4]"
            >
              {YEAR_LEVEL_OPTIONS.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="max-w-xs">
          <label
            htmlFor="set-decimals"
            className="block text-sm font-medium text-[#A1A1AA] mb-1.5"
          >
            GWA display precision
          </label>
          <p className="mb-1.5 text-xs text-[#71717A]">Choose how many decimal places to show. This does not change your grades.</p>
          <select
            id="set-decimals"
            value={gwaDecimals}
            onChange={(e) =>
              setGwaDecimals(Number(e.target.value) as GwaDecimals)
            }
            className="w-full min-h-[44px] rounded-xl bg-[#1E1E24] border border-[#26262C] px-3.5 text-sm text-white tabular-nums focus:outline-none focus:border-[#5CD8B4]"
          >
            {GWA_DECIMAL_OPTIONS.map((d) => (
              <option key={d} value={d}>
                {d} decimal places (e.g., {(1.2534).toFixed(d)})
              </option>
            ))}
          </select>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingProfile}
            className="min-h-[44px] px-5 rounded-xl bg-[#5CD8B4] hover:bg-[#78E6C6] text-[#07080A] text-sm font-semibold transition-colors duration-150 disabled:opacity-50"
          >
            {savingProfile ? 'Saving…' : 'Save profile'}
          </button>
        </div>
      </form>

      {/* 2. Active Semester */}
      <div className="gradi-card p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-white">
              Active semester
            </h3>
            <p className="text-xs text-[#A1A1AA] mt-0.5">
              Changes take effect immediately across Home, Subjects, and GWA.
            </p>
          </div>
          <a
            href="#/semesters"
            onClick={(e) => {
              e.preventDefault();
              navigate('#/semesters');
            }}
            className="text-xs font-medium text-[#5CD8B4] hover:text-[#78E6C6]"
          >
            Manage semesters →
          </a>
        </div>

        {semesters.length === 0 ? (
          <p className="text-sm text-[#71717A]">
            No semesters created yet.
          </p>
        ) : (
          <select
            aria-label="Active semester"
            value={selectedSemester?.id ?? ''}
            onChange={async (e) => {
              await selectSemester(e.target.value);
              showToast('success', 'Selected semester updated');
            }}
            className="w-full max-w-md min-h-[44px] rounded-xl bg-[#1E1E24] border border-[#26262C] px-3.5 text-sm text-white focus:outline-none focus:border-[#5CD8B4]"
          >
            {semesters.map((s) => (
              <option key={s.id} value={s.id}>
                {s.academic_year} · {TERM_SHORT_LABELS[s.term]} (
                {s.status === 'active' ? 'Current' : 'Past'})
              </option>
            ))}
          </select>
        )}
      </div>

      {/* 3. Change Password */}
      <form onSubmit={handleChangePassword} className="gradi-card p-5 space-y-4">
        <div className="flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-[#5CD8B4]" />
          <h3 className="text-base font-semibold text-white">
            Change password
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="set-pass-new"
              className="block text-sm font-medium text-[#A1A1AA] mb-1.5"
            >
              New password (8+ characters)
            </label>
            <input
              id="set-pass-new"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full min-h-[44px] rounded-xl bg-[#1E1E24] border border-[#26262C] px-3.5 text-sm text-white placeholder-[#71717A] focus:outline-none focus:border-[#5CD8B4]"
            />
          </div>
          <div>
            <label
              htmlFor="set-pass-confirm"
              className="block text-sm font-medium text-[#A1A1AA] mb-1.5"
            >
              Confirm password
            </label>
            <input
              id="set-pass-confirm"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full min-h-[44px] rounded-xl bg-[#1E1E24] border border-[#26262C] px-3.5 text-sm text-white placeholder-[#71717A] focus:outline-none focus:border-[#5CD8B4]"
            />
          </div>
        </div>

        {passwordError && (
          <p
            role="alert"
            aria-live="polite"
            className="text-xs text-[#F87171]"
          >
            {passwordError}
          </p>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingPassword}
            className="min-h-[44px] px-4 rounded-xl bg-[#1E1E24] hover:bg-[#27272F] border border-[#26262C] text-sm font-medium text-white transition-colors duration-150"
          >
            {savingPassword ? 'Updating…' : 'Change password'}
          </button>
        </div>
      </form>

      {/* 4. Grading Preferences */}
      {activeGradingProfile && (
        <div className="gradi-card overflow-hidden">
          <button
            type="button"
            onClick={() => setRulesExpanded((v) => !v)}
            className="w-full min-h-[60px] px-5 py-3 flex items-center justify-between gap-3 text-left hover:bg-[#1E1E24]/60 transition-colors duration-150"
          >
            <div>
              <h3 className="text-base font-semibold text-white">
              Grading scale
              </h3>
              <p className="text-xs text-[#A1A1AA] mt-0.5">
                {activeGradingProfile.name} · Choose how percentages convert to grades
              </p>
            </div>
            {rulesExpanded ? (
              <ChevronUp className="h-5 w-5 text-[#A1A1AA]" />
            ) : (
              <ChevronDown className="h-5 w-5 text-[#A1A1AA]" />
            )}
          </button>

          {rulesExpanded && (
            <div className="px-5 pb-5 pt-3 border-t border-[#26262C] space-y-4">
              {gradingProfiles.length > 1 && (
                <select
                  aria-label="Default grading profile"
                  value={activeGradingProfile.id}
                  onChange={(e) =>
                    updateProfileAction({
                      default_grading_profile_id: e.target.value,
                    })
                  }
                  className="min-h-[40px] rounded-xl bg-[#1E1E24] border border-[#26262C] px-3 text-sm text-white"
                >
                  {gradingProfiles.map((gp) => (
                    <option key={gp.id} value={gp.id}>
                      {gp.name}
                    </option>
                  ))}
                </select>
              )}
              <GradingRulesPanel
                gradingProfile={activeGradingProfile}
                rules={activeRules}
              />
            </div>
          )}
        </div>
      )}

      {/* 5. Account & Data */}
      <div className="gradi-card p-5 space-y-4">
        <h3 className="text-base font-semibold text-white">Account & data</h3>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleExportJson}
            className="min-h-[44px] px-4 rounded-xl bg-[#1E1E24] hover:bg-[#27272F] border border-[#26262C] text-sm font-medium text-white inline-flex items-center gap-2 transition-colors duration-150"
          >
            <Download className="h-4 w-4 text-[#5CD8B4]" />
            <span>Download a data backup</span>
          </button>

          <button
            type="button"
            onClick={handleSignOut}
            className="min-h-[44px] px-4 rounded-xl bg-[#1E1E24] hover:bg-[#27272F] border border-[#26262C] text-sm font-medium text-white inline-flex items-center gap-2 transition-colors duration-150"
          >
            <LogOut className="h-4 w-4 text-[#A1A1AA]" />
            <span>Sign out</span>
          </button>

          <button
            type="button"
            onClick={() => setDeleteDialogOpen(true)}
            className="min-h-[44px] px-4 rounded-xl bg-[#F87171]/12 hover:bg-[#F87171]/20 border border-[#F87171]/30 text-sm font-semibold text-[#F87171] inline-flex items-center gap-2 transition-colors duration-150"
          >
            <Trash2 className="h-4 w-4" />
            <span>Delete my Gradi data</span>
          </button>
        </div>
      </div>

      <ConfirmDialog
        open={deleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
        onConfirm={handleDeleteAllData}
        title="Delete all your Gradi data?"
        description="This permanently erases all your semesters, subjects, scores, and custom grading rules while keeping your login account active. This cannot be undone."
        confirmLabel="Delete my data"
        requirePhrase="DELETE MY DATA"
      />
    </div>
  );
}
