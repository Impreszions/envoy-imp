import { Injectable }          from '@nestjs/common';
import { randomUUID }           from 'crypto';
import type { Hunt }            from '../domain/hunt.entity';
import type { CreateHuntDto }   from '../dto/create-hunt.dto';
import { IndianaRepository }    from './ports/indiana.repository';

@Injectable()
export class CreateHuntService {
  constructor(private readonly repo: IndianaRepository) {}

  async execute(dto: CreateHuntDto): Promise<Hunt> {
    const hunt: Hunt = {
      id: randomUUID(),
      title: dto.title,
      description: dto.description,
      status: 'draft',
      clueIds: [],
      createdAt: new Date(),
    };
    return this.repo.saveHunt(hunt);
  }

  async publish(huntId: string): Promise<Hunt | undefined> {
    const hunt = await this.repo.findHuntById(huntId);
    if (!hunt) return undefined;
    hunt.status = 'published';
    return this.repo.saveHunt(hunt);
  }
}
