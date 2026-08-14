import { IsString, IsNumber, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class MoveTaskDto {
  /** Identifiant de la colonne de destination */
  @IsString()
  columnId: string;

  /** Nouvelle position dans la colonne */
  @IsNumber()
  @Min(0)
  @Type(() => Number)
  order: number;
}