import { Controller, Get, Query } from '@nestjs/common';
import { Roles } from '@thallesp/nestjs-better-auth';
import { UserService } from './user.service';
import { CursorIdentifierDto } from '../common/dto/cursor.dto';

@Controller('user')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Get('/with-sessions')
  @Roles(['admin'])
  async getUsersWithSession(@Query() cursorDto: CursorIdentifierDto) {
    return this.userService.getUsersWithSession(cursorDto);
  }
}
