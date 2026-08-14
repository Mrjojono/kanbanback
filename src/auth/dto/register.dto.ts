import { IsEmail, IsString, MinLength, MaxLength, IsOptional } from 'class-validator';

export class RegisterDto {
  /** Adresse email de l'utilisateur */
  @IsEmail()
  email!: string;

  /** Mot de passe (6 caractères minimum) */
  @IsString()
  @MinLength(6)
  @MaxLength(128)
  password!: string;

  /** Nom d'affichage optionnel */
  @IsString()
  @IsOptional()
  @MaxLength(80)
  displayName?: string;
}
