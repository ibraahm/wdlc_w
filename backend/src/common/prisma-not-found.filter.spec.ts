import { BadRequestException, Controller, Delete, Get, INestApplication, Patch } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { Prisma } from '@prisma/client';
import { PrismaNotFoundFilter } from './prisma-not-found.filter';

const prismaError = (code: string) =>
  new Prisma.PrismaClientKnownRequestError('An operation failed because it depends on a record that was not found.', {
    code,
    clientVersion: 'test',
  });

@Controller('things')
class ThingsController {
  @Patch('missing')
  update() {
    throw prismaError('P2025');
  }

  @Delete('missing')
  async remove() {
    throw prismaError('P2025');
  }

  @Get('duplicate')
  duplicate() {
    throw prismaError('P2002');
  }

  @Get('invalid')
  invalid() {
    throw new BadRequestException('Location not found.');
  }

  @Get('broken')
  broken() {
    throw new Error('boom');
  }
}

describe('PrismaNotFoundFilter', () => {
  let app: INestApplication;
  let base: string;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ controllers: [ThingsController] }).compile();
    app = moduleRef.createNestApplication({ logger: false });
    app.useGlobalFilters(new PrismaNotFoundFilter(app.get(HttpAdapterHost).httpAdapter));
    await app.listen(0, '127.0.0.1');
    base = await app.getUrl();
  });
  afterAll(() => app.close());

  const call = async (method: string, path: string) => {
    const res = await fetch(`${base}${path}`, { method });
    return { status: res.status, body: await res.json() };
  };

  it.each(['PATCH', 'DELETE'])('answers 404 when a %s targets a record that does not exist', async (method) => {
    expect(await call(method, '/things/missing')).toEqual({
      status: 404,
      body: { statusCode: 404, message: 'Record not found', error: 'Not Found' },
    });
  });

  it('leaves other database errors as a 500 that reveals nothing', async () => {
    expect(await call('GET', '/things/duplicate')).toEqual({
      status: 500,
      body: { statusCode: 500, message: 'Internal server error' },
    });
  });

  it('leaves HTTP errors and unexpected errors as they were', async () => {
    expect(await call('GET', '/things/invalid')).toMatchObject({ status: 400, body: { message: 'Location not found.' } });
    expect(await call('GET', '/things/broken')).toMatchObject({ status: 500, body: { message: 'Internal server error' } });
  });
});
