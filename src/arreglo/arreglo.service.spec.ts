import { Repository } from 'typeorm';
import { ArregloService } from './arreglo.service';
import { Arreglo } from './entities/arreglo.entity';
import { ArregloFlor } from 'src/arreglo-flor/entities/arreglo-flor.entity';
import { AccesoriosArreglo } from 'src/accesorios-arreglo/entities/accesorios-arreglo.entity';
import { ArregloMedia } from './entities/arreglo-media.entity';
import { FormaArreglo } from 'src/forma-arreglo/entities/forma-arreglo.entity';
import { Flor } from 'src/flor/entities/flor.entity';
import { Accesorio } from 'src/accesorio/entities/accesorio.entity';
import { SpacesService } from 'src/common/storage/spaces.service';
import { FindArreglosPublicDto } from './dto/find-arreglos-public.dto';
import { CreateArregloEspecialDto } from './dto/create-arreglo-especial.dto';

describe('ArregloService special arrangements', () => {
  const createService = (
    arregloRepository: Repository<Arreglo>,
    formaArregloRepository?: Repository<FormaArreglo>,
  ) =>
    new ArregloService(
      arregloRepository,
      formaArregloRepository as Repository<FormaArreglo>,
      {} as Repository<ArregloFlor>,
      {} as Repository<AccesoriosArreglo>,
      {} as Repository<ArregloMedia>,
      {} as Repository<Flor>,
      {} as Repository<Accesorio>,
      {} as SpacesService,
    );

  it('marks a created record as special and stores its URL', async () => {
    const arregloRepository = {
      create: jest.fn((data: object) => data),
      save: jest.fn(async (data: object) => ({ ...data, idArreglo: 7 })),
      findOne: jest.fn().mockResolvedValue({ idArreglo: 7 }),
    } as unknown as Repository<Arreglo>;
    const formaArregloRepository = {
      findOne: jest.fn().mockResolvedValue({ idFormaArreglo: 2 }),
    } as unknown as Repository<FormaArreglo>;
    const service = createService(arregloRepository, formaArregloRepository);
    const dto: CreateArregloEspecialDto = {
      idFormaArreglo: 2,
      nombre: 'Arreglo especial',
      descripcion: 'Diseño personalizado',
      url: 'https://example.com/especial.jpg',
      precioUnitario: 125,
    };

    await service.createEspecial(dto);

    expect(arregloRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ esEspecial: true, url: dto.url }),
    );
    expect(arregloRepository.save).toHaveBeenCalledTimes(1);
  });

  it('excludes special arrangements from the public catalog query', async () => {
    const queryBuilder = {
      leftJoinAndSelect: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      distinct: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      addOrderBy: jest.fn().mockReturnThis(),
      take: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      getMany: jest.fn().mockResolvedValue([]),
    };
    const arregloRepository = {
      createQueryBuilder: jest.fn().mockReturnValue(queryBuilder),
    } as unknown as Repository<Arreglo>;
    const service = createService(arregloRepository);

    await service.findPublic({} as FindArreglosPublicDto);

    expect(queryBuilder.andWhere).toHaveBeenCalledWith(
      'arreglo.esEspecial = :esEspecial',
      { esEspecial: false },
    );
  });
});
