export declare const VERSION: string;
export declare const DEFAULT_BASE_URL: string;
export declare const KEY_URL: string;

export type TimestampInput = number | string;

export interface ClipVideoOptions {
  start: TimestampInput;
  end: TimestampInput;
  quality?: "360" | "480" | "720" | "1080" | "best";
  format?: "mp4" | "mp3" | "m4a";
  webhookUrl?: string;
  outputDir?: string;
  outputPath?: string;
  maxWaitMs?: number;
  apiKey?: string;
  baseUrl?: string;
  fetchImpl?: typeof fetch;
  sleepImpl?: (ms: number) => Promise<void>;
}

export interface ClipSegment {
  start: TimestampInput;
  end: TimestampInput;
  name?: string;
}

export interface ClipVideoResult {
  url: string;
  startSeconds: number;
  endSeconds: number;
  status: string;
  downloadUrl: string | null;
  expiresAt: string | null;
  filename: string | null;
  filesizeMb: number | null;
  durationSeconds: number | null;
  quality: string;
  format: string;
  title: string | null;
  jobId: string | null;
  creditsUsed: number;
  savedPath: string | null;
}

export declare function parseTimestamp(value: TimestampInput): number;
export declare function clipVideo(url: string, options: ClipVideoOptions): Promise<ClipVideoResult>;
export declare function clipMany(
  url: string,
  segments: ClipSegment[],
  options?: Omit<ClipVideoOptions, "start" | "end" | "outputPath">,
): Promise<ClipVideoResult[]>;
