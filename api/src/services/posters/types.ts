export type PostInput = {
  accountId: number;
  username: string;
  credentials: Record<string, any>;
  caption: string;
  assetUrls: string[];
};

export type PostOutcome =
  | { ok: true; externalId?: string; externalUrl?: string }
  | {
      ok: false;
      error: string;
      retriable: boolean;
      health?: "rate_limited" | "token_expired" | "banned" | "warming_up" | "unknown";
    };

export type Poster = (input: PostInput) => Promise<PostOutcome>;
