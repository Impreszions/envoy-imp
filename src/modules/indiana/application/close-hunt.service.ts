import { Injectable }        from '@nestjs/common';
import type { Hunt }          from '../domain/hunt.entity';
import { IndianaRepository }  from './ports/indiana.repository';

@Injectable()
export class CloseHuntService {
  constructor(private readonly repo: IndianaRepository) {}

  async execute(huntId: string): Promise<Hunt> {
    const hunt = await this.repo.findHuntById(huntId);
    if (!hunt) throw new Error(`Hunt not found: ${huntId}`);
    if (hunt.status === 'closed' || hunt.status === 'archived') {
      throw new Error(`Hunt is already ${hunt.status}.`);
    }
    hunt.status = 'closed';
    return this.repo.saveHunt(hunt);
  }
}
