// Player submits a challenge response.
// For puzzle / secret_code / final_boss / qr: set `answer`.
// For gps: set `gpsLat` and `gpsLng` (answer field ignored).
// For photo: set `answer` to any non-empty string (Phase 2 auto-approves).

export interface CompleteClueDto {
  sessionId: string;
  clueId:    string;
  answer:    string;
  gpsLat?:   number;
  gpsLng?:   number;
}
