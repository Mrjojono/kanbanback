import { Controller, Get, Patch, Param, UseGuards, NotFoundException, ForbiddenException } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { NotificationsService } from './notifications.service';
import { FirebaseAuthGuard } from '../common/guards/firebase-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { DecodedIdToken } from 'firebase-admin/auth';

@ApiTags('notifications')
@ApiBearerAuth()
@Controller('notifications')
@UseGuards(FirebaseAuthGuard)
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  /** Inbox de l'utilisateur connecté (non lues en premier, 50 max) */
  @Get()
  findAll(@CurrentUser() currentUser: DecodedIdToken) {
    return this.notificationsService.findAll(currentUser.uid);
  }

  /** Marque toutes les notifications comme lues */
  @Patch('read-all')
  async markAllAsRead(@CurrentUser() currentUser: DecodedIdToken) {
    return this.notificationsService.markAllAsRead(currentUser.uid);
  }

  /** Marque une notification comme lue */
  @Patch(':id/read')
  async markAsRead(@Param('id') id: string, @CurrentUser() currentUser: DecodedIdToken) {
    try {
      return await this.notificationsService.markAsRead(id, currentUser.uid);
    } catch (err) {
      if (err instanceof NotFoundException || err instanceof ForbiddenException) throw err;
      const status = (err as { status?: number }).status;
      if (status === 404) throw new NotFoundException('Notification not found');
      if (status === 403) throw new ForbiddenException('You can only update your own notifications');
      throw err;
    }
  }
}
