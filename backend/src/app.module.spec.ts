import { Test } from '@nestjs/testing';
import { PrismaService } from './prisma/prisma.service';

describe('AppModule', () => {
  it('resolves every controller and provider', async () => {
    process.env.DATABASE_URL ??= 'postgresql://user:pass@localhost:5432/wdlc_test';
    process.env.JWT_SECRET ??= 'test-only-shared-secret';
    // Imported after the environment is set: the env schema is checked on import.
    const { AppModule } = await import('./app.module');

    // Compiling throws if any constructor dependency cannot be resolved.
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue({})
      .compile();

    await moduleRef.close();
  });
});
