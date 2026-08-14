import { IsString, IsOptional, MaxLength } from 'class-validator';

export class CreateLabelDto {
  /** Nom du label */
  @IsString()
  @MaxLength(30)
  name!: string;

  /** Couleur du label (hex) */
  @IsString()
  @IsOptional()
  color?: string;
}
