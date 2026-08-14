import { IsString, IsOptional, MaxLength } from 'class-validator';

export class CreateBoardDto {
  /** Nom du tableau */
  @IsString()
  @MaxLength(80)
  name!: string;

  /** Description optionnelle du tableau */
  @IsString()
  @IsOptional()
  @MaxLength(500)
  description?: string;
}
