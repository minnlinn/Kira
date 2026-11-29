import {useState} from 'react';
import {ShieldCheck, Trash2, UserPlus} from 'lucide-react';
import type {AccessPermission, AccessRole, ApprovedViewer, Language} from '../types/kira';
import {UNCLE_PROFILE} from '../data/demoSamples';
import {LHDN_GUIDANCE_URL, UI_COPY} from '../data/translations';

interface ProfileScreenProps {
  language: Language;
  approvedViewers: ApprovedViewer[];
  isSpeaking: boolean;
  speechError: string | null;
  onToggleSpeak: () => void;
  onAddViewer: (role: AccessRole, memberId: string, permission: AccessPermission) => void;
  onChangeViewerPermission: (id: string, permission: AccessPermission) => void;
  onRemoveViewer: (id: string) => void;
}

export function ProfileScreen({
  language,
  approvedViewers,
  isSpeaking,
  speechError,
  onToggleSpeak,
  onAddViewer,
  onChangeViewerPermission,
  onRemoveViewer,
}: ProfileScreenProps) {
  const t = UI_COPY[language];
  const [role, setRole] = useState<AccessRole>('accountant');
  const [memberId, setMemberId] = useState('');
  const [permission, setPermission] = useState<AccessPermission>('view_only');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = memberId.trim();
    if (!trimmed) return;
    onAddViewer(role, trimmed, permission);
    setMemberId('');
  };

  return (
    <div className="flex flex-col gap-6 max-w-3xl mx-auto w-full">
      <div className="flex flex-wrap items-center justify-end gap-4">
        <button
          type="button"
          onClick={onToggleSpeak}
          className={`min-h-[50px] px-5 py-2.5 rounded-full font-bold text-[17px] inline-flex items-center gap-2 border-2 transition-colors cursor-pointer ${
            isSpeaking
              ? 'stamp-belum'
              : 'bg-[#DCE8F5] hover:bg-[#CEDEEF] text-[#26466D] border-[#A7C0DC]'
          }`}
        >
          <span>{isSpeaking ? t.stopReadingBtn : t.readAloudBtn}</span>
        </button>
      </div>

      {speechError && (
        <p className="text-[16px] font-semibold text-[#9A3424]" role="status">
          {speechError}
        </p>
      )}

      {/* Uncle Ah Huat's Profile Card */}
      <section className="diary-card p-6 sm:p-8 flex flex-col gap-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 pb-5 border-b border-[#E4DDD0]">
          <div className="w-20 h-20 rounded-full bg-[#3B6B4C] text-[#FFFDF9] font-serif text-[28px] font-bold flex items-center justify-center border-4 border-[#E5F2E8] shadow-sm shrink-0">
            AH
          </div>
          <div>
            <h1 className="text-[28px] sm:text-[32px] font-bold text-[#2B2520] leading-tight">
              {t.profileTitle}
            </h1>
            <p className="text-[17px] font-semibold text-[#5E534A] mt-0.5">{t.profileSub}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 rounded-2xl bg-[#FAF7F0] border border-[#E4DDD0]">
            <p className="text-[14px] font-bold text-[#6A5F55]">{t.profileNameLabel}</p>
            <p className="text-[20px] font-extrabold text-[#2B2520] mt-0.5">
              {UNCLE_PROFILE.name}
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-[#FAF7F0] border border-[#E4DDD0]">
            <p className="text-[14px] font-bold text-[#6A5F55]">{t.profileBusinessLabel}</p>
            <p className="text-[20px] font-extrabold text-[#3B6B4C] mt-0.5">
              {UNCLE_PROFILE.businessName}
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-[#FAF7F0] border border-[#E4DDD0]">
            <p className="text-[14px] font-bold text-[#6A5F55]">{t.profilePhoneLabel}</p>
            <p className="text-[19px] font-bold text-[#2B2520] tabular-nums mt-0.5">
              {UNCLE_PROFILE.phone}
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-[#FAF7F0] border border-[#E4DDD0]">
            <p className="text-[14px] font-bold text-[#6A5F55]">{t.profileKiraIdLabel}</p>
            <p className="text-[19px] font-extrabold text-[#26466D] tabular-nums mt-0.5">
              {UNCLE_PROFILE.kiraId}
            </p>
          </div>
        </div>
      </section>

      {/* Share My Records Frontend Demo */}
      <section className="diary-card p-6 sm:p-8 flex flex-col gap-5">
        <div className="flex items-start gap-3">
          <ShieldCheck className="w-7 h-7 text-[#3B6B4C] shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <h2 className="text-[24px] font-bold text-[#2B2520]">{t.shareRecordsHeading}</h2>
            <p className="text-[17px] font-semibold text-[#5E534A] mt-0.5">
              {t.shareRecordsSafetyNote}
            </p>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="p-5 rounded-2xl bg-[#FAF7F0] border-2 border-[#D6CEC2] flex flex-col gap-4"
        >
          {/* Choose Accountant ID or Family member ID */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              aria-pressed={role === 'accountant'}
              onClick={() => setRole('accountant')}
              className={`min-h-[52px] px-4 py-2.5 rounded-2xl font-extrabold text-[17px] border-2 transition-colors cursor-pointer ${
                role === 'accountant'
                  ? 'bg-[#26466D] text-[#FFFDF9] border-[#26466D]'
                  : 'bg-white text-[#2B2520] border-[#D6CEC2] hover:bg-[#EFE8DC]'
              }`}
            >
              {t.shareRoleAccountant}
            </button>

            <button
              type="button"
              aria-pressed={role === 'family'}
              onClick={() => setRole('family')}
              className={`min-h-[52px] px-4 py-2.5 rounded-2xl font-extrabold text-[17px] border-2 transition-colors cursor-pointer ${
                role === 'family'
                  ? 'bg-[#26466D] text-[#FFFDF9] border-[#26466D]'
                  : 'bg-white text-[#2B2520] border-[#D6CEC2] hover:bg-[#EFE8DC]'
              }`}
            >
              {t.shareRoleFamily}
            </button>
          </div>

          <input
            type="text"
            value={memberId}
            onChange={(e) => setMemberId(e.target.value)}
            placeholder={
              role === 'accountant'
                ? t.shareIdPlaceholderAccountant
                : t.shareIdPlaceholderFamily
            }
            aria-label={role === 'accountant' ? t.shareRoleAccountant : t.shareRoleFamily}
            className="w-full min-h-[52px] px-4 py-2.5 rounded-xl border-2 border-[#CFC6B8] bg-white text-[18px] font-semibold text-[#2B2520]"
          />

          {/* Permission Choice */}
          <div className="flex flex-col gap-2">
            <span className="text-[15px] font-bold text-[#4B4138]">{t.sharePermissionLabel}</span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                aria-pressed={permission === 'view_only'}
                onClick={() => setPermission('view_only')}
                className={`min-h-[50px] px-4 py-2 rounded-full font-bold text-[16px] border-2 transition-colors cursor-pointer ${
                  permission === 'view_only'
                    ? 'bg-[#3B6B4C] text-[#FFFDF9] border-[#3B6B4C]'
                    : 'bg-white text-[#2B2520] border-[#D6CEC2] hover:bg-[#EFE8DC]'
                }`}
              >
                {t.permViewOnly}
              </button>

              <button
                type="button"
                aria-pressed={permission === 'can_review'}
                onClick={() => setPermission('can_review')}
                className={`min-h-[50px] px-4 py-2 rounded-full font-bold text-[16px] border-2 transition-colors cursor-pointer ${
                  permission === 'can_review'
                    ? 'bg-[#3B6B4C] text-[#FFFDF9] border-[#3B6B4C]'
                    : 'bg-white text-[#2B2520] border-[#D6CEC2] hover:bg-[#EFE8DC]'
                }`}
              >
                {t.permCanReview}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={!memberId.trim()}
            className="min-h-[56px] px-6 py-3 rounded-full bg-[#3B6B4C] hover:bg-[#2E543B] text-[#FFFDF9] font-extrabold text-[18px] inline-flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-50"
          >
            <UserPlus className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>{t.addAccessBtn}</span>
          </button>
        </form>

        {/* Approved People List */}
        <div className="flex flex-col gap-3">
          <h3 className="text-[19px] font-bold text-[#2B2520]">{t.approvedListHeading}</h3>

          {approvedViewers.length === 0 ? (
            <div className="p-6 rounded-2xl bg-[#FAF7F0] border border-dashed border-[#D6CEC2] text-center text-[16px] font-semibold text-[#5E534A]">
              {t.approvedEmpty}
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {approvedViewers.map((viewer) => (
                <div
                  key={viewer.id}
                  className="p-4 rounded-2xl border-2 border-[#D6CEC2] bg-[#FAF7F0] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[19px] font-extrabold text-[#2B2520] tabular-nums">
                        {viewer.memberId}
                      </span>
                      <span className="text-[14px] font-bold text-[#3B6B4C]">
                        ·{' '}
                        {viewer.role === 'accountant'
                          ? t.roleBadgeAccountant
                          : t.roleBadgeFamily}
                      </span>
                    </div>

                    <div className="mt-2 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => onChangeViewerPermission(viewer.id, 'view_only')}
                        className={`px-3 py-1 rounded-full text-[13px] font-bold border cursor-pointer ${
                          viewer.permission === 'view_only'
                            ? 'bg-[#3B6B4C] text-[#FFFDF9] border-[#3B6B4C]'
                            : 'bg-white text-[#4B4138] border-[#D6CEC2]'
                        }`}
                      >
                        {t.permViewOnly}
                      </button>
                      <button
                        type="button"
                        onClick={() => onChangeViewerPermission(viewer.id, 'can_review')}
                        className={`px-3 py-1 rounded-full text-[13px] font-bold border cursor-pointer ${
                          viewer.permission === 'can_review'
                            ? 'bg-[#3B6B4C] text-[#FFFDF9] border-[#3B6B4C]'
                            : 'bg-white text-[#4B4138] border-[#D6CEC2]'
                        }`}
                      >
                        {t.permCanReview}
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onRemoveViewer(viewer.id)}
                    className="min-h-[44px] px-4 py-2 rounded-full bg-[#FDF0E6] hover:bg-[#FCE2CF] text-[#9A3424] border border-[#E6C7B3] font-bold text-[15px] inline-flex items-center justify-center gap-1.5 cursor-pointer self-start sm:self-center shrink-0"
                  >
                    <Trash2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{t.removeAccessBtn}</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-center text-[15px] font-semibold text-[#5E534A]">
        <span>{t.disclaimer}</span>
        <a
          href={LHDN_GUIDANCE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="font-bold text-[#26466D] underline underline-offset-4 hover:text-[#1D3756]"
        >
          {t.officialGuidanceLink}
        </a>
      </div>
    </div>
  );
}
