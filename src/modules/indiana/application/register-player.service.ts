import { Injectable }            from '@nestjs/common';
import { randomUUID }             from 'crypto';
import type { Player }            from '../domain/player.entity';
import type { RegisterPlayerDto } from '../dto/register-player.dto';
import { IndianaRepository }      from './ports/indiana.repository';

@Injectable()
export class RegisterPlayerService {
  constructor(private readonly repo: IndianaRepository) {}

  async execute(dto: RegisterPlayerDto): Promise<Player> {
    const existing = await this.repo.findPlayerByEmail(dto.email);
    if (existing) throw new Error(`Email already registered: ${dto.email}`);

    const player: Player = {
      id:        randomUUID(),
      name:      dto.name,
      email:     dto.email,
      createdAt: new Date(),
    };
    return this.repo.savePlayer(player);
  }
}
