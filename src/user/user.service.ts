import { Injectable } from '@nestjs/common';
import { UserRepository } from './user.repository';
import { CursorIdentifierDto } from '../common/dto/cursor.dto';

@Injectable()
export class UserService {
  constructor(private readonly userRepository: UserRepository) {}

  async getUsersWithSession(cursorDto: CursorIdentifierDto) {
    const { limit, cursor, identifier } = cursorDto;
    const users = await this.userRepository.getUsersWithSession({
      limit: limit + 1,
      cursor,
      identifier,
    });

    const nextCursor = users.length > limit ? users[limit].id : undefined;
    if (nextCursor) {
      users.pop();
    }
    return { users, nextCursor };
  }
}
