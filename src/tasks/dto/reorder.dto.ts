import { IsArray, ValidateNested, IsString, IsNumber, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class TaskOrderDto {
  @IsString()
  id: string;

  @IsNumber()
  @Min(0)
  order: number;
}

export class ReorderDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => TaskOrderDto)
  taskOrders: TaskOrderDto[];
}
