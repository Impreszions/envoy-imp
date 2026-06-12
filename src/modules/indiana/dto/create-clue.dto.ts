import type { ClueType } from '../domain/clue.entity';

export interface CreateClueDto {
  huntId:      string;
  title:       string;
  description: string;
  type:        ClueType;
  answer:      string;   // puzzle/secret_code/final_boss: correct answer; qr: token; gps/photo: leave empty string
  points:      number;
  order:       number;
  hint?:       string;

  // GPS-specific (required when type === 'gps')
  locationName?:    string;
  gpsLat?:          number;
  gpsLng?:          number;
  gpsRadiusMeters?: number;
}
