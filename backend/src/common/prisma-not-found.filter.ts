import { ArgumentsHost, Catch, NotFoundException } from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import { Prisma } from '@prisma/client';

const RECORD_NOT_FOUND = 'P2025';

/**
 * An update or delete aimed at a row that does not exist (Prisma P2025) is the
 * caller naming a missing record, so it answers 404 instead of the default 500.
 * Every other database error keeps the default handling.
 */
@Catch(Prisma.PrismaClientKnownRequestError)
export class PrismaNotFoundFilter extends BaseExceptionFilter {
  catch(exception: Prisma.PrismaClientKnownRequestError, host: ArgumentsHost): void {
    super.catch(exception.code === RECORD_NOT_FOUND ? new NotFoundException('Record not found') : exception, host);
  }
}
