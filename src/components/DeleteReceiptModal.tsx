import {Trash2} from 'lucide-react';
import type {Language} from '../types/kira';
import {UI_COPY} from '../data/translations';

interface DeleteReceiptModalProps {
  language: Language;
  onCancel: () => void;
  onConfirmDelete: () => void;
}

export function DeleteReceiptModal({
  language,
  onCancel,
  onConfirmDelete,
}: DeleteReceiptModalProps) {
  const t = UI_COPY[language];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2B2520]/45 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-modal-title"
    >
      <div className="diary-card w-full max-w-md p-6 sm:p-7 flex flex-col gap-5 bg-[#FFFDF9]">
        <div className="flex items-start gap-3.5">
          <div className="w-12 h-12 rounded-full bg-[#FDF0E6] border border-[#E6C7B3] text-[#9A3424] flex items-center justify-center shrink-0">
            <Trash2 className="w-6 h-6" aria-hidden="true" />
          </div>
          <div>
            <h2 id="delete-modal-title" className="text-[23px] font-bold text-[#2B2520]">
              {t.deleteModalTitle}
            </h2>
            <p className="text-[17px] font-semibold text-[#5E534A] mt-1">{t.deleteModalBody}</p>
          </div>
        </div>

        <div className="flex flex-col-reverse sm:flex-row gap-3 pt-1">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 min-h-[52px] px-5 py-2.5 rounded-full bg-[#FAF7F0] hover:bg-[#EFE8DC] text-[#2B2520] border-2 border-[#D6CEC2] font-bold text-[17px] cursor-pointer"
          >
            {t.deleteCancelBtn}
          </button>

          <button
            type="button"
            onClick={onConfirmDelete}
            className="flex-1 min-h-[52px] px-5 py-2.5 rounded-full bg-[#9A3424] hover:bg-[#7D291C] text-[#FFFDF9] font-extrabold text-[17px] cursor-pointer"
          >
            {t.deleteConfirmBtn}
          </button>
        </div>
      </div>
    </div>
  );
}
