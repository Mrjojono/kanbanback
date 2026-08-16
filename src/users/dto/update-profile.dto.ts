import { IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateProfileDto {
  /** Nom d'affichage */
  @IsString()
  @MaxLength(60)
  @IsOptional()
  displayName?: string;

  /** URL de la photo de profil */
  @IsString()
  @IsOptional()
  photoURL?: string | null;
}
