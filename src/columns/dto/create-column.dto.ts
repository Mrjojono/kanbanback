import { IsString, IsOptional, IsNumber, Min, MaxLength } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateColumnDto {
  /** Nom de la colonne */
  @IsString()
  @MaxLength(50)
  name!: string;

  /** Position de la colonne dans le tableau */
  @IsNumber()
  @Min(0)
  @IsOptional()
  @Type(() => Number)
  order?: number;

  /** Couleur d'affichage de la colonne (hex) */
  @IsString()
  @IsOptional()
  color?: string;
}
