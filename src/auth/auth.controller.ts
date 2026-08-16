import { Controller, Get, Post, Body, UseGuards } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { FirebaseAuthGuard } from '../common/guards/firebase-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import type { DecodedIdToken } from 'firebase-admin/auth';

@ApiTags('auth')
@UseGuards(ThrottlerGuard)
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  /** Inscription : crée le compte et renvoie un accessToken (idToken Firebase) */
  @Post('register')
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  /** Connexion : renvoie un accessToken (idToken Firebase) à mettre dans le header Authorization */
  @Post('login')
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  /** Synchronise / récupère le profil de l'utilisateur connecté */
  @ApiBearerAuth()
  @UseGuards(FirebaseAuthGuard)
  @Get('me')
  async getMe(@CurrentUser() decodedToken: DecodedIdToken) {
    return this.authService.syncUser(decodedToken);
  }
}
