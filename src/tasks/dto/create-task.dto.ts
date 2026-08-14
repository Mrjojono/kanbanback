import { IsString, IsOptional, IsArray, IsIn, MaxLength, IsNumber, Min} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateTaskDto {
  /** Titre de la tâche */
  @IsString()
  @MaxLength(120)
  title!: string;

  /** Description détaillée de la tâche */
  @IsString()
  @IsOptional()
  description?: string;

  /** Identifiant du tableau parent */
  @IsString()
  boardId!: string;

  /** Identifiant de la colonne d'origine */
  @IsString()
  columnId!: string;

  /** Utilisateurs assignés (uid) */
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  assigneeIds?: string[];

  /** Priorité de la tâche */
  @IsIn(['low', 'medium', 'high'])
  @IsOptional()
  priority?: 'low' | 'medium' | 'high';

  /** Échéance de la tâche */
  @IsOptional()
  @Type(() => Date)
  dueDate?: Date;

  /** Label (étiquette) appliqué à la tâche */
  @IsOptional()
  label?: { name: string; color: string } | null;

  /** Position dans la colonne */
  @IsNumber()
  @Min(0)
  @IsOptional()
  @Type(() => Number)
  order?: number;
}
