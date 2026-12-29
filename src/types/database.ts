import type {
  InvitationContentJSON,
  InvitationStatus,
  InvitationTier,
  PaymentMethodCode,
  QuotaLedgerReason,
  RsvpAttendance,
  TransactionItemType,
  TransactionStatus,
  UserRole,
  VoucherDiscountType,
} from "@/types/invitation";

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "12";
  };
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          name: string;
          email: string | null;
          phone: string | null;
          role: UserRole;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          name?: string;
          phone?: string | null;
          email?: string | null;
          role?: UserRole;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          phone?: string | null;
        };
        Relationships: [];
      };
      reseller_profiles: {
        Row: {
          user_id: string;
          brand_name: string;
          logo_url: string | null;
          wa_number: string | null;
          quota_balance: number;
          quota_expires_at: string | null;
          landing_enabled: boolean;
          landing_slug: string | null;
          landing_tagline: string;
          landing_themes: string[];
          created_at: string;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          brand_name?: string;
          logo_url?: string | null;
          wa_number?: string | null;
          quota_balance?: number;
          quota_expires_at?: string | null;
          landing_enabled?: boolean;
          landing_slug?: string | null;
          landing_tagline?: string;
          landing_themes?: string[];
        };
        Update: {
          brand_name?: string;
          logo_url?: string | null;
          wa_number?: string | null;
          landing_enabled?: boolean;
          landing_slug?: string | null;
          landing_tagline?: string;
          landing_themes?: string[];
        };
        Relationships: [];
      };
      quota_ledgers: {
        Row: {
          id: string;
          reseller_id: string;
          delta: number;
          balance_after: number;
          reason: QuotaLedgerReason;
          reference_id: string | null;
          note: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          reseller_id: string;
          delta: number;
          balance_after: number;
          reason: QuotaLedgerReason;
          reference_id?: string | null;
          note?: string | null;
        };
        Update: {
          note?: string | null;
        };
        Relationships: [];
      };
      themes: {
        Row: {
          id: string;
          slug: string;
          name: string;
          description: string;
          thumbnail_url: string | null;
          min_tier: InvitationTier;
          supports_3d: boolean;
          is_active: boolean;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          id: string;
          slug: string;
          name: string;
          description?: string;
          thumbnail_url?: string | null;
          min_tier?: InvitationTier;
          supports_3d?: boolean;
          is_active?: boolean;
          sort_order?: number;
        };
        Update: {
          name?: string;
          description?: string;
          thumbnail_url?: string | null;
          min_tier?: InvitationTier;
          supports_3d?: boolean;
          is_active?: boolean;
          sort_order?: number;
        };
        Relationships: [];
      };
      invitations: {
        Row: {
          id: string;
          owner_id: string;
          slug: string;
          theme_id: string;
          tier: InvitationTier;
          status: InvitationStatus;
          is_whitelabel: boolean;
          has_qr_checkin: boolean;
          checkin_key: string;
          preview_token: string;
          preview_expires_at: string;
          content_json: InvitationContentJSON | Json;
          published_at: string | null;
          expires_at: string | null;
          renewal_count: number;
          media_purged_at: string | null;
          brand_owner_id: string | null;
          quick_order_by: string | null;
          customer_email: string | null;
          customer_name: string | null;
          customer_wa: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          owner_id: string;
          slug: string;
          theme_id: string;
          tier?: InvitationTier;
          content_json: InvitationContentJSON | Json;
          /** Hanya diisi dari sisi server (service role), mis. Pesanan Cepat admin. */
          quick_order_by?: string | null;
          customer_email?: string | null;
          customer_name?: string | null;
          customer_wa?: string | null;
        };
        Update: {
          slug?: string;
          theme_id?: string;
          content_json?: InvitationContentJSON | Json;
          owner_id?: string;
          brand_owner_id?: string | null;
        };
        Relationships: [];
      };
      guests: {
        Row: {
          id: string;
          invitation_id: string;
          name: string;
          phone: string | null;
          is_sent: boolean;
          qr_token: string;
          checked_in_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          invitation_id: string;
          name: string;
          phone?: string | null;
          is_sent?: boolean;
        };
        Update: {
          name?: string;
          phone?: string | null;
          is_sent?: boolean;
        };
        Relationships: [];
      };
      rsvps: {
        Row: {
          id: string;
          invitation_id: string;
          guest_name: string;
          attendance: RsvpAttendance;
          pax: number;
          message: string;
          is_hidden: boolean;
          dietary: string | null;
          ip_hash: string | null;
          created_at: string;
        };
        Insert: {
          invitation_id: string;
          guest_name: string;
          attendance: RsvpAttendance;
          pax?: number;
          message: string;
          dietary?: string | null;
          ip_hash?: string | null;
        };
        Update: {
          is_hidden?: boolean;
          dietary?: string | null;
        };
        Relationships: [];
      };
      rsvp_voices: {
        Row: {
          rsvp_id: string;
          invitation_id: string;
          object_key: string;
          seconds: number;
          size_bytes: number;
          created_at: string;
        };
        Insert: {
          rsvp_id: string;
          invitation_id: string;
          object_key: string;
          seconds: number;
          size_bytes: number;
        };
        Update: Record<string, never>;
        Relationships: [];
      };
      transactions: {
        Row: {
          id: string;
          user_id: string;
          invitation_id: string | null;
          item_type: TransactionItemType;
          payment_method: PaymentMethodCode;
          voucher_code: string | null;
          addons_json: Json;
          base_amount: number;
          discount_amount: number;
          admin_fee: number;
          gross_amount: number;
          gateway_provider: string;
          gateway_ref: string;
          snap_token: string | null;
          payment_url: string | null;
          status: TransactionStatus;
          paid_at: string | null;
          expires_at: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          invitation_id?: string | null;
          item_type: TransactionItemType;
          payment_method?: PaymentMethodCode;
          voucher_code?: string | null;
          addons_json?: Json;
          base_amount: number;
          discount_amount?: number;
          admin_fee?: number;
          gross_amount: number;
          gateway_provider?: string;
          gateway_ref: string;
          snap_token?: string | null;
          payment_url?: string | null;
          status?: TransactionStatus;
          expires_at?: string;
        };
        Update: {
          snap_token?: string | null;
          payment_url?: string | null;
          status?: TransactionStatus;
          paid_at?: string | null;
        };
        Relationships: [];
      };
      articles: {
        Row: {
          id: string;
          slug: string;
          lang: string;
          title: string;
          excerpt: string;
          content_md: string;
          cover_url: string | null;
          category: string;
          author: string;
          seo_title: string | null;
          seo_description: string | null;
          status: string;
          published_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          lang?: string;
          title: string;
          excerpt?: string;
          content_md?: string;
          cover_url?: string | null;
          category?: string;
          author?: string;
          seo_title?: string | null;
          seo_description?: string | null;
          status?: string;
          published_at?: string | null;
        };
        Update: {
          slug?: string;
          lang?: string;
          title?: string;
          excerpt?: string;
          content_md?: string;
          cover_url?: string | null;
          category?: string;
          author?: string;
          seo_title?: string | null;
          seo_description?: string | null;
          status?: string;
          published_at?: string | null;
        };
        Relationships: [];
      };
      leads: {
        Row: {
          id: string;
          name: string;
          phone: string;
          interest: string;
          wedding_date: string | null;
          message: string | null;
          source: string;
          utm: Json;
          stage: string;
          admin_note: string;
          contact_count: number;
          last_contact_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          phone: string;
          interest?: string;
          wedding_date?: string | null;
          message?: string | null;
          source?: string;
          utm?: Json;
          stage?: string;
          admin_note?: string;
          contact_count?: number;
          last_contact_at?: string | null;
        };
        Update: {
          name?: string;
          phone?: string;
          interest?: string;
          wedding_date?: string | null;
          message?: string | null;
          utm?: Json;
          stage?: string;
          admin_note?: string;
          contact_count?: number;
          last_contact_at?: string | null;
        };
        Relationships: [];
      };
      app_settings: {
        Row: {
          key: string;
          value: Json;
          updated_at: string;
        };
        Insert: {
          key: string;
          value?: Json;
          updated_at?: string;
        };
        Update: {
          value?: Json;
          updated_at?: string;
        };
        Relationships: [];
      };
      vouchers: {
        Row: {
          code: string;
          description: string;
          discount_type: VoucherDiscountType;
          discount_value: number;
          applicable_items: string[];
          max_uses: number | null;
          used_count: number;
          is_active: boolean;
          expires_at: string | null;
          created_at: string;
        };
        Insert: {
          code: string;
          description?: string;
          discount_type: VoucherDiscountType;
          discount_value: number;
          applicable_items?: string[];
          max_uses?: number | null;
          used_count?: number;
          is_active?: boolean;
          expires_at?: string | null;
        };
        Update: {
          description?: string;
          discount_type?: VoucherDiscountType;
          discount_value?: number;
          applicable_items?: string[];
          max_uses?: number | null;
          is_active?: boolean;
          expires_at?: string | null;
        };
        Relationships: [];
      };
      rate_limits: {
        Row: {
          bucket_key: string;
          hits: number;
          window_started_at: string;
        };
        Insert: {
          bucket_key: string;
          hits?: number;
          window_started_at?: string;
        };
        Update: {
          hits?: number;
          window_started_at?: string;
        };
        Relationships: [];
      };
      payment_webhook_logs: {
        Row: {
          id: string;
          gateway_provider: string;
          gateway_ref: string | null;
          signature_valid: boolean;
          event_status: string | null;
          outcome: string;
          raw_payload: Json;
          created_at: string;
        };
        Insert: {
          gateway_provider: string;
          gateway_ref?: string | null;
          signature_valid: boolean;
          event_status?: string | null;
          outcome: string;
          raw_payload?: Json;
        };
        Update: {
          outcome?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      activate_invitation_with_wo_quota: {
        Args: { p_invitation_id: string };
        Returns: Json;
      };
      process_paid_transaction: {
        Args: { p_gateway_ref: string; p_gross_amount: number };
        Returns: Json;
      };
      get_public_invitation: {
        Args: { p_slug: string };
        Returns: Json;
      };
      get_preview_invitation: {
        Args: { p_slug: string; p_token: string };
        Returns: Json;
      };
      regenerate_preview_token: {
        Args: { p_invitation_id: string };
        Returns: Json;
      };
      submit_rsvp: {
        Args: {
          p_slug: string;
          p_guest_name: string;
          p_attendance: RsvpAttendance;
          p_pax: number;
          p_message: string;
          p_ip_hash?: string | null;
        };
        Returns: Json;
      };
      hit_rate_limit: {
        Args: { p_bucket_key: string; p_max_hits: number; p_window_seconds: number };
        Returns: boolean;
      };
      expire_due_invitations: {
        Args: never;
        Returns: number;
      };
      list_invitations_due_for_purge: {
        Args: { p_batch_size?: number };
        Returns: {
          invitation_id: string;
          slug: string;
          expired_at: string;
        }[];
      };
      mark_media_purged: {
        Args: { p_invitation_id: string };
        Returns: boolean;
      };
      checkin_guest_by_qr: {
        Args: { p_invitation_id: string; p_checkin_key: string; p_qr_token: string };
        Returns: Json;
      };
      expire_stale_records: {
        Args: never;
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};
