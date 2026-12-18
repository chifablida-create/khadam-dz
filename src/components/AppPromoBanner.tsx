import React from 'react';

interface AppPromoBannerProps {
  onOpenPromoModal: () => void;
  onOpenPlayStore?: () => void;
  onOpenCreateModal?: () => void;
  onOpenUploadReceipt?: () => void;
  onOpenAdminChat?: () => void;
  onNavigatePoints?: () => void;
  points?: number;
  officialRip?: string;
  officialHolder?: string;
  isDark: boolean;
  isAdminView?: boolean;
}

export const AppPromoBanner: React.FC<AppPromoBannerProps> = ({
  onOpenPromoModal,
  isDark,
  isAdminView = false
}) => {
  if (!isAdminView) {
    return null;
  }
  return (
    <div className={`p-3 rounded-2xl border ${isDark ? 'bg-gray-900 border-emerald-500/40 text-white' : 'bg-emerald-50 border-emerald-300 text-black'}`}>
      <button
        type="button"
        onClick={onOpenPromoModal}
        className="w-full py-2 rounded-xl bg-emerald-600 text-white font-black text-xs cursor-pointer"
      >
        رابط الشحن والإشهار
      </button>
    </div>
  );
};
