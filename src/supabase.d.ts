import { SupabaseClient } from '@supabase/supabase-js';
import { RequestItem, CraftsmanUser, ChatMessage } from './types';

export declare const isSupabaseConfigured: boolean;
export declare const supabase: SupabaseClient;

export type CraftsmanWithReveals = CraftsmanUser & {
  revealedPhones?: string[];
};

export declare function isRequestDeleted(reqOrId: RequestItem | Record<string, any> | string | null | undefined): boolean;
export declare function isCraftsmanDeleted(craftsmanOrId: CraftsmanUser | Record<string, any> | string | null | undefined): boolean;
export declare function clearCraftsmanDeletedFlag(craftsmanOrId: CraftsmanUser | Record<string, any> | string | null | undefined): void;
export declare function mergeAdminMessagesLists(a?: ChatMessage[] | null, b?: ChatMessage[] | null): ChatMessage[];
export declare function sortRequestsNewestFirst(list: RequestItem[]): RequestItem[];
export declare function resolveCanonicalRequestTimestamp(rawId: string, fallbackTs?: number): number;
export declare function normalizeCraftLabel(rawCraft?: string | null): string;
export declare function isCraftsmanAdInCustomerFeed(item: Record<string, any> | null | undefined): boolean;
export declare function normalizeDzCraftsmanPhone(raw?: string | null): string;
export declare function buildDzPhoneVariants(rawPhone?: string | null): string[];
export declare function deduplicateCraftsmenByPhone(list: CraftsmanWithReveals[]): CraftsmanWithReveals[];
export declare function mapDemandeRowToRequestItem(row: Record<string, any>): RequestItem | null;
export declare function mapRequestItemToDemandePayload(req: RequestItem): {
  id: string;
  title: string;
  desc: string;
  craft: string;
  wilaya: string;
  phone: string;
  status: string;
  priority: boolean;
  is_customer_own: boolean;
  client_name: string;
  client_phone: string;
  metier: string;
  message: string;
  created_at?: string;
};
export declare function mapArtisanRowToCraftsmanUser(row: Record<string, any>): CraftsmanWithReveals | null;
export declare function mapCraftsmanUserToArtisanPayload(
  craftsman: CraftsmanUser,
  revealedPhonesList?: string[]
): {
  full_name: string;
  phone: string;
  wilaya: string;
  commune: string;
  metier: string;
  description: string;
  price: number;
  is_active: boolean;
};

export declare function fetchPointsFromSupabase(maxPages?: number): Promise<Record<string, number>>;
export declare function savePointsToSupabase(
  idOrCraftsman: CraftsmanUser | string,
  pointsValue: number
): Promise<{ id: string; points: number; savedOk?: boolean }>;

export declare function fetchDemandesFromSupabase(maxPages?: number): Promise<RequestItem[] | null>;
export declare function saveDemandeToSupabase(req: RequestItem): Promise<RequestItem | null>;
export declare function deleteDemandeFromSupabase(reqOrId: RequestItem | string): Promise<void>;
export declare function saveRatingToSupabase(rating: Record<string, any>): Promise<Record<string, any> | null>;
export declare function saveRechargeToSupabase(rec: Record<string, any>): Promise<Record<string, any> | null>;
export declare function fetchRatingsAndRechargesFromSupabase(): Promise<{
  ratings: any[];
  recharges: any[];
}>;

export declare function fetchArtisansFromSupabase(maxPages?: number): Promise<CraftsmanWithReveals[] | null>;
export declare function fetchArtisanByPhoneFromSupabase(rawPhone: string): Promise<CraftsmanWithReveals | null>;
export declare function saveArtisanToSupabase(
  craftsman: CraftsmanUser,
  revealedPhonesList?: string[]
): Promise<CraftsmanWithReveals | null>;
export declare function deleteArtisanFromSupabase(craftsmanOrId: CraftsmanUser | string): Promise<void>;
export declare function syncCraftsmanPointsToSupabase(
  craftsman: CraftsmanUser,
  nextPoints: number,
  revealedPhonesList?: string[]
): Promise<CraftsmanWithReveals | null>;

export declare function subscribeToSupabaseRealtime(callbacks: {
  onDemandesSnapshot?: (demandes: RequestItem[]) => void;
  onArtisansSnapshot?: (artisans: CraftsmanWithReveals[]) => void;
  onSingleDemandeChange?: (demande: RequestItem) => void;
  onSingleArtisanChange?: (artisan: CraftsmanWithReveals) => void;
  onSingleRatingChange?: (rating: any) => void;
  onSingleRechargeChange?: (recharge: any) => void;
}): () => void;

export declare const GUARDIAN_BOT_24_7_DUTY: {
  project: string;
  supabaseUrl: string;
  region: string;
  vercelProject: string;
  tables: string[];
  mode: string;
  rules: string;
};

export declare function startSync(): void;

export declare function runLiveSupabaseBotReply(params?: {
  message?: string;
  craftsmanId?: string;
  craftsmanName?: string;
  craftsmanCraft?: string;
  craftsmanWilaya?: string;
  currentPoints?: number;
  pendingRecharges?: any[];
}): Promise<{
  reply: string;
  approvedRechargeIds: string[];
  pointsAwarded: number;
  newBalance: number;
}>;

export default supabase;

