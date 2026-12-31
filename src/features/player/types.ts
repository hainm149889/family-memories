export type PlayerState =
  | { status: "idle" }
  | { status: "loading"; activeFileId: string }
  | { status: "playing"; activeFileId: string; positionMillis: number; durationMillis: number }
  | { status: "paused"; activeFileId: string; positionMillis: number; durationMillis: number }
  | { status: "error"; activeFileId: string; message: string };
