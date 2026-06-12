import {
  Controller, Post, Get, Body, Param,
  HttpCode, HttpStatus,
  BadRequestException, NotFoundException, ConflictException,
} from '@nestjs/common';
import type { CreateHuntDto }      from '../dto/create-hunt.dto';
import type { CreateClueDto }      from '../dto/create-clue.dto';
import type { JoinHuntDto }        from '../dto/join-hunt.dto';
import type { CompleteClueDto }    from '../dto/complete-clue.dto';
import type { RegisterPlayerDto }  from '../dto/register-player.dto';
import type { CreateRewardDto }    from '../dto/create-reward.dto';
import type { ClaimRewardDto }     from '../dto/claim-reward.dto';
import { CreateHuntService }       from '../application/create-hunt.service';
import { CloseHuntService }        from '../application/close-hunt.service';
import { CreateClueService }       from '../application/create-clue.service';
import { JoinHuntService }         from '../application/join-hunt.service';
import { CompleteClueService }     from '../application/complete-clue.service';
import { ViewLeaderboardService }  from '../application/view-leaderboard.service';
import { RegisterPlayerService }   from '../application/register-player.service';
import { ManageRewardService }     from '../application/manage-reward.service';
import { IndianaRepository }       from '../application/ports/indiana.repository';

@Controller('indiana')
export class IndianaController {
  constructor(
    private readonly createHuntService:      CreateHuntService,
    private readonly closeHuntService:       CloseHuntService,
    private readonly createClueService:      CreateClueService,
    private readonly joinHuntService:        JoinHuntService,
    private readonly completeClueService:    CompleteClueService,
    private readonly viewLeaderboardService: ViewLeaderboardService,
    private readonly registerPlayerService:  RegisterPlayerService,
    private readonly manageRewardService:    ManageRewardService,
    private readonly repo:                   IndianaRepository,
  ) {}

  // ── Help ──────────────────────────────────────────────────────
  @Get()
  index() {
    return {
      module: 'Indiana — Gamified Treasure Hunt',
      version: '2.0',
      endpoints: {
        hunts: [
          'GET  /api/indiana/hunts                          List all hunts',
          'GET  /api/indiana/hunts/:huntId                  Get hunt by ID',
          'POST /api/indiana/hunts                          Create hunt',
          'POST /api/indiana/hunts/:huntId/publish          Publish hunt',
          'POST /api/indiana/hunts/:huntId/close            Close hunt',
          'GET  /api/indiana/hunts/:huntId/challenges       Challenges for a hunt',
          'GET  /api/indiana/hunts/:huntId/leaderboard      Leaderboard for a hunt',
          'GET  /api/indiana/hunts/:huntId/rewards          Rewards for a hunt',
        ],
        challenges: [
          'GET  /api/indiana/challenges                     List all challenges',
          'POST /api/indiana/challenges                     Create challenge',
        ],
        players: [
          'GET  /api/indiana/players                        List all players',
          'GET  /api/indiana/players/:playerId              Get player by ID',
          'POST /api/indiana/players                        Register player',
        ],
        sessions: [
          'GET  /api/indiana/sessions                       List all sessions',
          'GET  /api/indiana/sessions/:sessionId            Get session by ID',
          'POST /api/indiana/sessions                       Join hunt (creates session)',
          'POST /api/indiana/sessions/complete-challenge    Submit challenge answer',
        ],
        rewards: [
          'POST /api/indiana/rewards                        Create reward',
          'POST /api/indiana/rewards/:rewardId/claim        Claim reward',
        ],
      },
    };
  }

  // ── Hunts ─────────────────────────────────────────────────────

  @Get('hunts')
  async listHunts() {
    return this.repo.findAllHunts();
  }

  @Get('hunts/:huntId')
  async getHunt(@Param('huntId') huntId: string) {
    const hunt = await this.repo.findHuntById(huntId);
    if (!hunt) throw new NotFoundException(`Hunt not found: ${huntId}`);
    return hunt;
  }

  @Post('hunts')
  @HttpCode(HttpStatus.CREATED)
  async createHunt(@Body() dto: CreateHuntDto) {
    if (!dto.title?.trim() || !dto.description?.trim()) {
      throw new BadRequestException('title and description are required.');
    }
    return this.createHuntService.execute(dto);
  }

  @Post('hunts/:huntId/publish')
  @HttpCode(HttpStatus.OK)
  async publishHunt(@Param('huntId') huntId: string) {
    const hunt = await this.createHuntService.publish(huntId);
    if (!hunt) throw new NotFoundException(`Hunt not found: ${huntId}`);
    return hunt;
  }

  @Post('hunts/:huntId/close')
  @HttpCode(HttpStatus.OK)
  async closeHunt(@Param('huntId') huntId: string) {
    try {
      return await this.closeHuntService.execute(huntId);
    } catch (e: unknown) {
      const msg = (e as Error).message;
      if (msg.includes('not found')) throw new NotFoundException(msg);
      throw new BadRequestException(msg);
    }
  }

  @Get('hunts/:huntId/challenges')
  async listChallengesByHunt(@Param('huntId') huntId: string) {
    const hunt = await this.repo.findHuntById(huntId);
    if (!hunt) throw new NotFoundException(`Hunt not found: ${huntId}`);
    return this.repo.findCluesByHuntId(huntId);
  }

  @Get('hunts/:huntId/leaderboard')
  async viewLeaderboard(@Param('huntId') huntId: string) {
    try {
      return await this.viewLeaderboardService.execute(huntId);
    } catch (e: unknown) {
      throw new NotFoundException((e as Error).message);
    }
  }

  @Get('hunts/:huntId/rewards')
  async listRewardsByHunt(@Param('huntId') huntId: string) {
    const hunt = await this.repo.findHuntById(huntId);
    if (!hunt) throw new NotFoundException(`Hunt not found: ${huntId}`);
    return this.repo.findRewardsByHuntId(huntId);
  }

  // ── Challenges ────────────────────────────────────────────────

  @Get('challenges')
  async listChallenges() {
    return this.repo.findAllClues();
  }

  @Post('challenges')
  @HttpCode(HttpStatus.CREATED)
  async createChallenge(@Body() dto: CreateClueDto) {
    const required = ['huntId', 'title', 'type', 'points', 'order'] as const;
    for (const field of required) {
      if (dto[field] == null || dto[field] === '') {
        throw new BadRequestException(`${field} is required.`);
      }
    }
    try {
      return await this.createClueService.execute(dto);
    } catch (e: unknown) {
      const msg = (e as Error).message;
      if (msg.includes('not found')) throw new NotFoundException(msg);
      throw new BadRequestException(msg);
    }
  }

  // ── Players ───────────────────────────────────────────────────

  @Get('players')
  async listPlayers() {
    return this.repo.findAllPlayers();
  }

  @Get('players/:playerId')
  async getPlayer(@Param('playerId') playerId: string) {
    const player = await this.repo.findPlayerById(playerId);
    if (!player) throw new NotFoundException(`Player not found: ${playerId}`);
    return player;
  }

  @Post('players')
  @HttpCode(HttpStatus.CREATED)
  async registerPlayer(@Body() dto: RegisterPlayerDto) {
    if (!dto.name?.trim() || !dto.email?.trim()) {
      throw new BadRequestException('name and email are required.');
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(dto.email)) {
      throw new BadRequestException('Invalid email format.');
    }
    try {
      return await this.registerPlayerService.execute(dto);
    } catch (e: unknown) {
      const msg = (e as Error).message;
      if (msg.includes('already registered')) throw new ConflictException(msg);
      throw new BadRequestException(msg);
    }
  }

  // ── Sessions ──────────────────────────────────────────────────

  @Get('sessions')
  async listSessions() {
    return this.repo.findAllSessions();
  }

  // NOTE: static route declared before /:sessionId to avoid route collision
  @Post('sessions/complete-challenge')
  @HttpCode(HttpStatus.OK)
  async completeChallenge(@Body() dto: CompleteClueDto) {
    if (!dto.sessionId || !dto.clueId) {
      throw new BadRequestException('sessionId and clueId are required.');
    }
    if (dto.answer == null) {
      throw new BadRequestException('answer is required (use empty string for photo / GPS).');
    }
    try {
      return await this.completeClueService.execute(dto);
    } catch (e: unknown) {
      const msg = (e as Error).message;
      if (msg.includes('not found')) throw new NotFoundException(msg);
      throw new BadRequestException(msg);
    }
  }

  @Get('sessions/:sessionId')
  async getSession(@Param('sessionId') sessionId: string) {
    const session = await this.repo.findSessionById(sessionId);
    if (!session) throw new NotFoundException(`Session not found: ${sessionId}`);
    return session;
  }

  @Post('sessions')
  @HttpCode(HttpStatus.CREATED)
  async joinHunt(@Body() dto: JoinHuntDto) {
    if (!dto.huntId || !dto.playerId || !dto.playerName) {
      throw new BadRequestException('huntId, playerId, and playerName are required.');
    }
    try {
      return await this.joinHuntService.execute(dto);
    } catch (e: unknown) {
      const msg = (e as Error).message;
      if (msg.includes('not found')) throw new NotFoundException(msg);
      throw new BadRequestException(msg);
    }
  }

  // ── Rewards ───────────────────────────────────────────────────

  @Post('rewards')
  @HttpCode(HttpStatus.CREATED)
  async createReward(@Body() dto: CreateRewardDto) {
    if (!dto.huntId || !dto.name?.trim() || !dto.type || dto.pointsRequired == null) {
      throw new BadRequestException('huntId, name, type, and pointsRequired are required.');
    }
    try {
      return await this.manageRewardService.create(dto);
    } catch (e: unknown) {
      const msg = (e as Error).message;
      if (msg.includes('not found')) throw new NotFoundException(msg);
      throw new BadRequestException(msg);
    }
  }

  @Post('rewards/:rewardId/claim')
  @HttpCode(HttpStatus.OK)
  async claimReward(@Param('rewardId') rewardId: string, @Body() dto: ClaimRewardDto) {
    if (!dto.sessionId) {
      throw new BadRequestException('sessionId is required.');
    }
    try {
      return await this.manageRewardService.claim(rewardId, dto);
    } catch (e: unknown) {
      const msg = (e as Error).message;
      if (msg.includes('not found'))       throw new NotFoundException(msg);
      if (msg.includes('already claimed')) throw new ConflictException(msg);
      throw new BadRequestException(msg);
    }
  }
}
