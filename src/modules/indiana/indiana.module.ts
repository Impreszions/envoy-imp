import { Module }                    from '@nestjs/common';
import { IndianaRepository }         from './application/ports/indiana.repository';
import { DrizzleIndianaRepository }  from './infrastructure/drizzle-indiana.repository';
import { CreateHuntService }         from './application/create-hunt.service';
import { CloseHuntService }          from './application/close-hunt.service';
import { CreateClueService }         from './application/create-clue.service';
import { JoinHuntService }           from './application/join-hunt.service';
import { CompleteClueService }       from './application/complete-clue.service';
import { ViewLeaderboardService }    from './application/view-leaderboard.service';
import { RegisterPlayerService }     from './application/register-player.service';
import { ManageRewardService }       from './application/manage-reward.service';
import { IndianaController }         from './presentation/indiana.controller';

@Module({
  controllers: [IndianaController],
  providers: [
    { provide: IndianaRepository, useClass: DrizzleIndianaRepository },
    CreateHuntService,
    CloseHuntService,
    CreateClueService,
    JoinHuntService,
    CompleteClueService,
    ViewLeaderboardService,
    RegisterPlayerService,
    ManageRewardService,
  ],
})
export class IndianaModule {}
