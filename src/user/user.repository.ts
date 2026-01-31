import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { TransactionHost } from '@nestjs-cls/transactional';
import { CursorIdentifierDto } from '../common/dto/cursor.dto';

@Injectable()
export class UserRepository {
  constructor(
    private readonly prisma: TransactionHost<
      TransactionalAdapterPrisma<PrismaService>
    >,
  ) {}

  async getUsersWithSession(cursorDto: CursorIdentifierDto) {
    const { limit, cursor, identifier } = cursorDto;
    return this.prisma.tx.user.findMany({
      where: {
        ...(identifier && {
          OR: [
            { username: { contains: identifier, mode: 'insensitive' } },
            { email: { contains: identifier, mode: 'insensitive' } },
            { name: { contains: identifier, mode: 'insensitive' } },
          ],
        }),
      },
      take: limit,
      ...(cursor && { cursor: { id: cursor } }),
      include: { sessions: true },
    });
  }
}
