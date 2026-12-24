import { OmitType } from '@nestjs/swagger';
import { CreateArregloDto } from './create-arreglo.dto';

export class CreateArregloEspecialDto extends OmitType(CreateArregloDto, [
  'flores',
  'accesorios',
] as const) {}
