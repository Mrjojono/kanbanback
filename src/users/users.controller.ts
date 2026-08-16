import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  Query,
  UseGuards,
  ForbiddenException
} from '@nestjs/common';
import { UsersService } from './users.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { FirebaseAuthGuard } from '../common/guards/firebase-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { type DecodedIdToken } from 'firebase-admin/auth';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

@ApiTags('users')
@ApiBearerAuth()
@Controller('users')
@UseGuards(FirebaseAuthGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  /** Recherche d'utilisateurs par email (préfixe) — pour inviter sur un board */
  @Get('search')
  search(@Query('email') email: string, @Query('limit') limit?: string) {
    return this.usersService.searchByEmail(email ?? '', limit ? Number(limit) : 10);
  }

  /** Voir le profil de n'importe quel utilisateur */
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.usersService.findOne(id);
  }

  /** Enregistre un token FCM (notifications push) pour son propre compte */
  @Post('me/fcm-token')
  async addFcmToken(
    @Body('token') token: string,
    @CurrentUser() currentUser: DecodedIdToken,
  ) {
    await this.usersService.addFcmToken(currentUser.uid, token);
    return { success: true };
  }

  /** Modifie son propre profil (displayName, photoURL...) */
  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() dto: UpdateProfileDto,
    @CurrentUser() currentUser: DecodedIdToken,
  ) {
    if (currentUser.uid !== id) {
      throw new ForbiddenException('You can only update your own profile');
    }
    return this.usersService.update(id, dto);
  }

  /** Change le rôle d'un utilisateur (réservé aux admins) */
  @Patch(':id/role')
  @UseGuards(RolesGuard)
  @Roles('admin')
  updateRole(@Param('id') id: string, @Body('role') role: 'admin' | 'member' | 'viewer') {
    return this.usersService.updateRole(id, role);
  }
}
