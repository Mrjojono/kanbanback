import { IsOptional, IsString, IsIn } from 'class-validator';

export class UpdateUserDto {
  /** Nom d'affichage */
  @IsString()
  @IsOptional()
  displayName?: string;

  /** URL de la photo de profil */
  @IsString()
  @IsOptional()
  photoURL?: string | null;

  /** Rôle de l'utilisateur */
  @IsIn(['admin', 'member', 'viewer'])
  @IsOptional()
  role?: 'admin' | 'member' | 'viewer';

  /** Liste des tokens FCM des appareils */
  @IsString({ each: true })
  @IsOptional()
  fcmTokens?: string[];
}