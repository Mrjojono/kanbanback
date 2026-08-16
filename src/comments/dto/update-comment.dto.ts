import { IsString, MaxLength } from 'class-validator';

export class UpdateCommentDto {
  /** Contenu modifié du commentaire */
  @IsString()
  @MaxLength(1000)
  text!: string;
}
