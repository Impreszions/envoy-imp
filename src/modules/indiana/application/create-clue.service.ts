import { Injectable }         from '@nestjs/common';
import { randomUUID }          from 'crypto';
import type { Clue }           from '../domain/clue.entity';
import type { CreateClueDto }  from '../dto/create-clue.dto';
import { IndianaRepository }   from './ports/indiana.repository';

const VALID_TYPES = ['qr', 'gps', 'puzzle', 'photo', 'secret_code', 'final_boss'] as const;

@Injectable()
export class CreateClueService {
  constructor(private readonly repo: IndianaRepository) {}

  async execute(dto: CreateClueDto): Promise<Clue> {
    const hunt = await this.repo.findHuntById(dto.huntId);
    if (!hunt) throw new Error(`Hunt not found: ${dto.huntId}`);

    if (!(VALID_TYPES as readonly string[]).includes(dto.type)) {
      throw new Error(`Invalid type: ${dto.type}. Valid: ${VALID_TYPES.join(', ')}.`);
    }

    if (dto.type === 'gps' && (dto.gpsLat == null || dto.gpsLng == null)) {
      throw new Error('gpsLat and gpsLng are required for gps challenges.');
    }

    const clue: Clue = {
      id:              randomUUID(),
      huntId:          dto.huntId,
      title:           dto.title,
      description:     dto.description,
      type:            dto.type,
      answer:          dto.answer,
      points:          dto.points,
      order:           dto.order,
      hint:            dto.hint,
      locationName:    dto.locationName,
      gpsLat:          dto.gpsLat,
      gpsLng:          dto.gpsLng,
      gpsRadiusMeters: dto.gpsRadiusMeters,
    };

    await this.repo.saveClue(clue);
    hunt.clueIds.push(clue.id);
    await this.repo.saveHunt(hunt);
    return clue;
  }
}
