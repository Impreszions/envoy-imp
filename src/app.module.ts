import { Module }         from '@nestjs/common';
import { DatabaseModule }  from './shared/database/database.module';
import { IndianaModule }   from './modules/indiana';

@Module({
  imports: [DatabaseModule, IndianaModule],
})
export class AppModule {}
