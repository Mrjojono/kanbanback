import { IsEmail, IsString } from 'class-validator';

export class LoginDto {
  /** Adresse email de l'utilisateur */
  @IsEmail()
  email!: string;

  /** Mot de passe */
  @IsString()
  password!: string;
}
