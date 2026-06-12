import { Module, Global } from '@nestjs/common';
import postgres from 'postgres';

export const POSTGRES_CLIENT = 'POSTGRES_CLIENT';

@Global()
@Module({
  providers: [
    {
      provide: POSTGRES_CLIENT,
      useFactory: () => {
        const url = process.env.DATABASE_URL;
        if (!url) throw new Error('DATABASE_URL environment variable is not set.');
        return postgres(url);
      },
    },
  ],
  exports: [POSTGRES_CLIENT],
})
export class DatabaseModule {}
