import { INestApplication, ValidationPipe } from '@nestjs/common';
import { GUARDS_METADATA } from '@nestjs/common/constants';
import { Test, TestingModule } from '@nestjs/testing';
import request = require('supertest');
import { App } from 'supertest/types';
import { ArregloController } from '../src/arreglo/arreglo.controller';
import { ArreglosMediaController } from '../src/arreglo/controllers/arreglos-media.controller';
import { CatalogoController } from '../src/arreglo/controllers/catalogo.controller';
import { ArregloService } from '../src/arreglo/arreglo.service';
import { ArregloMediaService } from '../src/arreglo/services/arreglo-media.service';
import { PedidoController } from '../src/pedido/pedido.controller';
import { PedidoService } from '../src/pedido/pedido.service';
import { ClienteController } from '../src/cliente/cliente.controller';
import { ClienteService } from '../src/cliente/cliente.service';

const mockOperation = () => jest.fn().mockResolvedValue({});

const arregloServiceMock = {
  create: mockOperation(),
  createBatch: mockOperation(),
  findAll: mockOperation(),
  findPublic: mockOperation(),
  findOne: mockOperation(),
  update: mockOperation(),
  remove: mockOperation(),
  getFiltrosDisponibles: mockOperation(),
};

const arregloMediaServiceMock = {
  create: mockOperation(),
  createBatch: mockOperation(),
  listByArreglo: mockOperation(),
  update: mockOperation(),
  delete: mockOperation(),
};

const pedidoServiceMock = {
  create: mockOperation(),
  findAll: mockOperation(),
  findOne: mockOperation(),
  update: mockOperation(),
  remove: mockOperation(),
  asociarPago: mockOperation(),
};

const clienteServiceMock = {
  create: mockOperation(),
  findAll: mockOperation(),
  findOne: mockOperation(),
  update: mockOperation(),
  remove: mockOperation(),
};

const controllers = [
  ArregloController,
  ArreglosMediaController,
  CatalogoController,
  PedidoController,
  ClienteController,
];

const arregloPayload = {
  idFormaArreglo: 1,
  nombre: 'Ramo de Rosas',
  precioUnitario: 25.5,
};

const pedidoPayload = {
  canal: 'interno',
  idEmpleado: 1,
  idCliente: 2,
  idFolio: 3,
  idContactoEntrega: 4,
  direccionTxt: 'Calle Principal 123, Managua',
};

const clientePayload = {
  primerNombre: 'Ana',
  primerApellido: 'Lopez',
};

describe('Endpoints de arreglos, pedidos y clientes (e2e aislado)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleBuilder = Test.createTestingModule({
      controllers,
      providers: [
        { provide: ArregloService, useValue: arregloServiceMock },
        { provide: ArregloMediaService, useValue: arregloMediaServiceMock },
        { provide: PedidoService, useValue: pedidoServiceMock },
        { provide: ClienteService, useValue: clienteServiceMock },
      ],
    });

    const guardTypes = new Set<Function>();
    for (const controller of controllers) {
      for (const methodName of Object.getOwnPropertyNames(
        controller.prototype,
      )) {
        const method = controller.prototype[methodName];
        const guards: Function[] =
          Reflect.getMetadata(GUARDS_METADATA, method) ?? [];
        guards.forEach((guard) => guardTypes.add(guard));
      }
    }

    for (const guard of guardTypes) {
      moduleBuilder.overrideGuard(guard).useValue({
        canActivate: () => true,
      });
    }

    const moduleFixture: TestingModule = await moduleBuilder.compile();
    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        transformOptions: { enableImplicitConversion: true },
      }),
    );
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Arreglos', () => {
    it('POST /api/arreglos crea un arreglo', async () => {
      await request(app.getHttpServer())
        .post('/api/arreglos')
        .send(arregloPayload)
        .expect(201);

      expect(arregloServiceMock.create).toHaveBeenCalledWith(arregloPayload);
    });

    it('POST /api/arreglos acepta una sola flor en la composición', async () => {
      const body = {
        ...arregloPayload,
        flores: [{ idFlor: 1, cantidad: 1 }],
      };

      await request(app.getHttpServer())
        .post('/api/arreglos')
        .send(body)
        .expect(201);

      expect(arregloServiceMock.create).toHaveBeenCalledWith(
        expect.objectContaining({
          flores: [{ idFlor: 1, cantidad: 1 }],
        }),
      );
    });

    it('POST /api/arreglos/batch crea arreglos en lote', async () => {
      const body = { arreglos: [arregloPayload] };

      await request(app.getHttpServer())
        .post('/api/arreglos/batch')
        .send(body)
        .expect(201);

      expect(arregloServiceMock.createBatch).toHaveBeenCalledWith(body.arreglos);
    });

    it('GET /api/arreglos lista con filtros y paginación', async () => {
      await request(app.getHttpServer())
        .get('/api/arreglos?limit=20&offset=2&q=rosas')
        .expect(200);

      expect(arregloServiceMock.findAll).toHaveBeenCalledWith({
        limit: 20,
        offset: 2,
        q: 'rosas',
      });
    });

    it('GET /api/arreglos/public convierte las flores a IDs numéricos', async () => {
      await request(app.getHttpServer())
        .get('/api/arreglos/public?flores=1,2')
        .expect(200);

      expect(arregloServiceMock.findPublic).toHaveBeenCalledWith({
        flores: [1, 2],
      });
    });

    it('GET /api/arreglos/:id obtiene un arreglo', async () => {
      await request(app.getHttpServer()).get('/api/arreglos/7').expect(200);

      expect(arregloServiceMock.findOne).toHaveBeenCalledWith(7);
    });

    it('PATCH /api/arreglos/:id actualiza un arreglo', async () => {
      const body = { nombre: 'Ramo de Girasoles' };

      await request(app.getHttpServer())
        .patch('/api/arreglos/7')
        .send(body)
        .expect(200);

      expect(arregloServiceMock.update).toHaveBeenCalledWith(7, body);
    });

    it('DELETE /api/arreglos/:id elimina un arreglo', async () => {
      await request(app.getHttpServer()).delete('/api/arreglos/7').expect(200);

      expect(arregloServiceMock.remove).toHaveBeenCalledWith(7);
    });

    it('POST /api/arreglos/:id/media agrega una imagen', async () => {
      const body = { url: 'https://example.com/ramo.jpg' };

      await request(app.getHttpServer())
        .post('/api/arreglos/7/media')
        .send(body)
        .expect(201);

      expect(arregloMediaServiceMock.create).toHaveBeenCalledWith(7, body);
    });

    it('POST /api/arreglos/:id/media/batch agrega varias imágenes', async () => {
      const body = {
        imagenes: [{ url: 'https://example.com/ramo.jpg' }],
      };

      await request(app.getHttpServer())
        .post('/api/arreglos/7/media/batch')
        .send(body)
        .expect(201);

      expect(arregloMediaServiceMock.createBatch).toHaveBeenCalledWith(
        7,
        body,
      );
    });

    it('GET /api/arreglos/:id/media lista las imágenes', async () => {
      await request(app.getHttpServer())
        .get('/api/arreglos/7/media')
        .expect(200);

      expect(arregloMediaServiceMock.listByArreglo).toHaveBeenCalledWith(7);
    });

    it('PATCH /api/arreglos/:id/media/:mediaId actualiza una imagen', async () => {
      const body = { orden: 2, isPrimary: true };

      await request(app.getHttpServer())
        .patch('/api/arreglos/7/media/9')
        .send(body)
        .expect(200);

      expect(arregloMediaServiceMock.update).toHaveBeenCalledWith(7, 9, body);
    });

    it('DELETE /api/arreglos/:id/media/:mediaId responde sin contenido', async () => {
      await request(app.getHttpServer())
        .delete('/api/arreglos/7/media/9')
        .expect(204);

      expect(arregloMediaServiceMock.delete).toHaveBeenCalledWith(7, 9);
    });

    it('GET /api/catalogo/filtros obtiene las opciones del catálogo', async () => {
      await request(app.getHttpServer())
        .get('/api/catalogo/filtros')
        .expect(200);

      expect(arregloServiceMock.getFiltrosDisponibles).toHaveBeenCalledTimes(1);
    });
  });

  describe('Pedidos', () => {
    it('POST /api/pedido crea un pedido', async () => {
      await request(app.getHttpServer())
        .post('/api/pedido')
        .send(pedidoPayload)
        .expect(201);

      expect(pedidoServiceMock.create).toHaveBeenCalledWith(pedidoPayload);
    });

    it('GET /api/pedido lista pedidos con filtros', async () => {
      await request(app.getHttpServer())
        .get('/api/pedido?limit=15&offset=3&q=Ana')
        .expect(200);

      expect(pedidoServiceMock.findAll).toHaveBeenCalledWith({
        limit: 15,
        offset: 3,
        q: 'Ana',
      });
    });

    it('GET /api/pedido/:id obtiene un pedido', async () => {
      await request(app.getHttpServer()).get('/api/pedido/8').expect(200);

      expect(pedidoServiceMock.findOne).toHaveBeenCalledWith(8);
    });

    it('PATCH /api/pedido/:id actualiza un pedido', async () => {
      const body = { mensajePedido: 'Feliz cumpleaños' };

      await request(app.getHttpServer())
        .patch('/api/pedido/8')
        .send(body)
        .expect(200);

      expect(pedidoServiceMock.update).toHaveBeenCalledWith(8, body);
    });

    it('DELETE /api/pedido/:id elimina un pedido', async () => {
      await request(app.getHttpServer()).delete('/api/pedido/8').expect(200);

      expect(pedidoServiceMock.remove).toHaveBeenCalledWith(8);
    });

    it('POST /api/pedido/:id/asociar-pago asocia un pago', async () => {
      await request(app.getHttpServer())
        .post('/api/pedido/8/asociar-pago')
        .send({ idPago: 12 })
        .expect(201);

      expect(pedidoServiceMock.asociarPago).toHaveBeenCalledWith(8, 12);
    });
  });

  describe('Clientes', () => {
    it('POST /api/cliente crea un cliente sin requerir teléfono', async () => {
      await request(app.getHttpServer())
        .post('/api/cliente')
        .send(clientePayload)
        .expect(201);

      expect(clienteServiceMock.create).toHaveBeenCalledWith(clientePayload);
    });

    it('GET /api/cliente lista clientes con filtros', async () => {
      await request(app.getHttpServer())
        .get('/api/cliente?limit=25&offset=5&q=Ana')
        .expect(200);

      expect(clienteServiceMock.findAll).toHaveBeenCalledWith({
        limit: 25,
        offset: 5,
        q: 'Ana',
      });
    });

    it('GET /api/cliente/:id obtiene un cliente', async () => {
      await request(app.getHttpServer()).get('/api/cliente/6').expect(200);

      expect(clienteServiceMock.findOne).toHaveBeenCalledWith(6);
    });

    it('PATCH /api/cliente/:id actualiza un cliente', async () => {
      const body = { telefono: '50512345678' };

      await request(app.getHttpServer())
        .patch('/api/cliente/6')
        .send(body)
        .expect(200);

      expect(clienteServiceMock.update).toHaveBeenCalledWith(6, body);
    });

    it('DELETE /api/cliente/:id elimina un cliente', async () => {
      await request(app.getHttpServer()).delete('/api/cliente/6').expect(200);

      expect(clienteServiceMock.remove).toHaveBeenCalledWith(6);
    });
  });

  describe('Validación y rutas inválidas', () => {
    it('rechaza un arreglo sin los campos requeridos', async () => {
      await request(app.getHttpServer())
        .post('/api/arreglos')
        .send({ nombre: 'Ramo de Rosas' })
        .expect(400);

      expect(arregloServiceMock.create).not.toHaveBeenCalled();
    });

    it('rechaza un teléfono de cliente con formato inválido', async () => {
      await request(app.getHttpServer())
        .post('/api/cliente')
        .send({ ...clientePayload, telefono: 'no-es-un-telefono' })
        .expect(400);

      expect(clienteServiceMock.create).not.toHaveBeenCalled();
    });

    it('rechaza un ID que no sea numérico', async () => {
      await request(app.getHttpServer())
        .get('/api/pedido/no-es-id')
        .expect(400);

      expect(pedidoServiceMock.findOne).not.toHaveBeenCalled();
    });

    it('rechaza propiedades no declaradas en el DTO', async () => {
      await request(app.getHttpServer())
        .post('/api/cliente')
        .send({ ...clientePayload, propiedadDesconocida: true })
        .expect(400);

      expect(clienteServiceMock.create).not.toHaveBeenCalled();
    });
  });
});
