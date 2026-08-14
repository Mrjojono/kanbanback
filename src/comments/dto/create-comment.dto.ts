import { IsString, MaxLength } from 'class-validator';

export class CreateCommentDto {
  /** Contenu du commentaire */
  @IsString()
  @MaxLength(1000)
  text!: string;
}
