// ─── Tier ─────────────────────────────────────────────────────────────────
export type UserTier = 'FREE' | 'PLUS' | 'PRO';

// ─── Supabase profile row ─────────────────────────────────────────────────
export interface ProfileRow {
  id: string;
  email: string;
  tier: UserTier;
  slack_webhook_url: string | null;
  created_at: string;
  updated_at: string;
}

// ─── OS Detection ─────────────────────────────────────────────────────────
export type OperatingSystem = 'windows' | 'mac' | 'linux' | 'unknown';

export interface DownloadAsset {
  os: OperatingSystem;
  label: string;
  fileName: string;
  ext: string;
  icon: string;
}

// ─── Pricing ──────────────────────────────────────────────────────────────
export interface PricingFeature {
  text: string;
  included: boolean;
  highlight?: boolean;
}

export interface PricingTier {
  id: UserTier;
  name: string;
  price: number;
  priceSuffix: string;
  tagline: string;
  badge?: string;
  ctaLabel: string;
  ctaHref: string;
  highlighted: boolean;
  features: PricingFeature[];
}

// ─── Slack Webhook Route ──────────────────────────────────────────────────
export interface SlackWebhookRequestBody {
  markdown: string;
  webhookUrl: string;
}

export interface SlackWebhookResponse {
  success: boolean;
  errorMessage?: string;
}

// ─── Block Kit ────────────────────────────────────────────────────────────
export interface SlackBlock {
  type: string;
  text?: { type: string; text: string; emoji?: boolean };
  elements?: Array<{ type: string; text: string }>;
}

export interface SlackPayload {
  blocks: SlackBlock[];
}

// ─── Trust Shield Accordion ───────────────────────────────────────────────
export interface TrustAccordionItem {
  id: string;
  platform: 'windows' | 'macos';
  title: string;
  icon: string;
  steps: string[];
  reassurance: string;
}
