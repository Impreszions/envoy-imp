// A Clue is a single challenge inside a Hunt.
// Supports six challenge types for Phase 2.

export type ClueType =
  | 'qr'          // scan a physical QR code
  | 'gps'         // check in at GPS coordinates
  | 'puzzle'      // answer a text/cipher question
  | 'photo'       // upload a photo as proof
  | 'secret_code' // find and enter a hidden code
  | 'final_boss'; // ultimate multi-clue challenge

export interface Clue {
  id:          string;
  huntId:      string;
  title:       string;
  description: string;
  type:        ClueType;
  answer:      string;   // puzzle/secret_code/final_boss: correct text; qr: expected token; gps: unused; photo: unused
  points:      number;
  order:       number;   // 1-based sequence — clue N must be done before clue N+1
  hint?:       string;

  // GPS-specific fields
  locationName?:    string;
  gpsLat?:          number;
  gpsLng?:          number;
  gpsRadiusMeters?: number; // default 50 if omitted
}
