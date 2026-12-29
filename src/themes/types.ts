import type { ComponentType } from "react";
import type {
  InvitationContentJSON,
  InvitationTier,
  ResellerBrandPublic,
  RsvpAttendance,
} from "@/types/invitation";

export type ThemeRenderMode = "public" | "preview" | "builder";

export interface ThemeRsvpEntry {
  id: string;
  guest_name: string;
  attendance: RsvpAttendance;
  pax: number;
  message: string;
  created_at?: string;
}

export type ThemeFooterBrand =
  | { kind: "lite_vowli" }
  | { kind: "none" }
  | { kind: "whitelabel"; brand: ResellerBrandPublic };

export interface ThemeRsvpSubmitInput {
  guest_name: string;
  attendance: RsvpAttendance;
  pax: number;
  message: string;
  dietary?: string;
  voice?: { mime: "audio/webm" | "audio/mp4" | "audio/ogg"; data: string; seconds: number };
}

export interface ThemeRendererProps {
  content: InvitationContentJSON;
  guestName: string;
  mode: ThemeRenderMode;
  rsvpEnabled: boolean;
  rsvps?: ReadonlyArray<ThemeRsvpEntry>;
  footerBrand: ThemeFooterBrand;
  forceOpenCover?: boolean;
  onCoverOpen?: () => void;
  onSubmitRsvp?: (input: ThemeRsvpSubmitInput) => Promise<{ voice_saved?: boolean } | void> | { voice_saved?: boolean } | void;
}

export interface ThemeDefinition {
  id: string;
  name: string;
  description: string;
  minTier: InvitationTier;
  supports3d: boolean;
  /** Kategori tampilan di landing & builder (opsional). */
  category?: "minimalis";
  palettePreview: {
    bg: string;
    surface: string;
    accent: string;
    ink: string;
  };
  /**
   * Panel kiri halaman publik di layar desktop (opsional, dipakai Theme Kit).
   * Tanpa ini halaman memakai foto sampul + gradien bawaan.
   */
  desktopPanel?: {
    image: string | null;
    overlay: string;
    accent: string;
  };
  Component: ComponentType<ThemeRendererProps>;
}
