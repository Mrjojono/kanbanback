import { Type } from 'class-transformer';
import { IsOptional, IsString, IsIn,  Min, Max } from 'class-validator';

export class QueryTasksDto {
  /** Filtre par colonne */
  @IsOptional()
  @IsString()
  columnId?: string;

  /** Filtre par personne assignée (uid) */
  @IsOptional()
  @IsString()
  assignee?: string;

  /** Filtre par priorité */
  @IsOptional()
  @IsIn(['low', 'medium', 'high'])
  priority?: 'low' | 'medium' | 'high';

  /** Recherche par nom de label */
  @IsOptional()
  @IsString()
  label?: string;

  /** Recherche plein texte sur le titre / la description */
  @IsOptional()
  @IsString()
  search?: string;

  /** Filtre : échéance avant cette date */
  @IsOptional()
  @Type(() => Date)
  dueBefore?: Date;

  /** Filtre : échéance après cette date */
  @IsOptional()
  @Type(() => Date)
  dueAfter?: Date;

  /** Champ de tri */
  @IsOptional()
  @IsIn(['priority', 'dueDate', 'createdAt', 'title'])
  sort?: 'priority' | 'dueDate' | 'createdAt' | 'title';

  /** Sens du tri */
  @IsOptional()
  @IsIn(['asc', 'desc'])
  order?: 'asc' | 'desc';

  /** Numéro de page (pagination) */
  @IsOptional()
  @Type(() => Number)
  @Min(1)
  page?: number;

  /** Nombre d'éléments par page (max 100) */
  @IsOptional()
  @Type(() => Number)
  @Min(1)
  @Max(100)
  limit?: number;
}
