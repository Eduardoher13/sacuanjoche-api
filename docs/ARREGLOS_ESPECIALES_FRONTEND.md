# Arreglos especiales - guía para frontend

Los arreglos especiales son registros internos que el personal puede agregar a
un pedido manual. Se guardan como arreglos normales para reutilizar el flujo de
pedidos y facturación, pero no aparecen en el catálogo público ni se pueden
agregar al carrito web.

## Configuración

```javascript
const API_BASE_URL = 'http://localhost:3000/api';
const token = 'JWT_DEL_USUARIO';
```

Los endpoints de arreglos especiales requieren autenticación JWT y los roles
`admin` o `vendedor`. Envíe el token en el encabezado:

```http
Authorization: Bearer <token>
Content-Type: application/json
```

## Listar arreglos especiales

**GET** `/arreglos/especiales`

Parámetros opcionales:

| Parámetro | Descripción | Valor predeterminado |
|---|---|---:|
| `limit` | Cantidad máxima de resultados | `10` |
| `offset` | Registros a omitir | `0` |
| `q` | Búsqueda por nombre, descripción o forma | — |

La respuesta es un arreglo JSON, no un objeto paginado:

```javascript
const response = await fetch(
  `${API_BASE_URL}/arreglos/especiales?limit=20&offset=0&q=personalizado`,
  {
    headers: { Authorization: `Bearer ${token}` },
  },
);

if (!response.ok) {
  throw new Error(`No se pudieron cargar los arreglos especiales (${response.status})`);
}

const especiales = await response.json();
```

Cada elemento incluye `idArreglo`, `nombre`, `descripcion`, `url`,
`precioUnitario`, `estado`, `esEspecial`, `fechaCreacion`, `formaArreglo` y
`media`. `formaArreglo` corresponde a la forma asociada y `media` puede ser un
arreglo vacío. `precioUnitario` puede venir como texto decimal; conviértalo con
`Number(...)` antes de usarlo en cálculos.

## Crear un arreglo especial

**POST** `/arreglos/especiales`

Body JSON:

```json
{
  "idFormaArreglo": 1,
  "nombre": "Arreglo personalizado para aniversario",
  "descripcion": "Diseño solicitado por el cliente",
  "url": "https://example.com/arreglo-personalizado.jpg",
  "precioUnitario": 125.5,
  "estado": "activo"
}
```

Campos:

| Campo | Requerido | Notas |
|---|---|---|
| `idFormaArreglo` | Sí | Debe corresponder a una forma existente. |
| `nombre` | Sí | Máximo 200 caracteres. |
| `descripcion` | No | Descripción del arreglo. |
| `url` | No | URL válida; puede omitirse o ser `null`. |
| `precioUnitario` | Sí | Precio unitario del arreglo. |
| `estado` | No | `activo` o `inactivo`; por defecto `activo`. |

No enviar `flores` ni `accesorios`; el endpoint los rechaza. Tampoco es
necesario enviar `esEspecial` ni `fechaCreacion`: el servidor marca el registro
como especial y genera la fecha.

```javascript
const response = await fetch(`${API_BASE_URL}/arreglos/especiales`, {
  method: 'POST',
  headers: {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    idFormaArreglo: 1,
    nombre: 'Arreglo personalizado para aniversario',
    descripcion: 'Diseño solicitado por el cliente',
    url: 'https://example.com/arreglo-personalizado.jpg',
    precioUnitario: 125.5,
    estado: 'activo',
  }),
});

if (!response.ok) {
  const error = await response.json();
  throw new Error(error.message ?? 'No se pudo crear el arreglo especial');
}

const especialCreado = await response.json();
// especialCreado.idArreglo sirve para agregarlo al pedido.
```

La respuesta exitosa es el arreglo creado e incluye su `idArreglo`. Un `400`
indica datos inválidos; un `404` puede indicar que `idFormaArreglo` no existe.

## Agregarlo a un pedido manual

Después de crear o seleccionar un pedido interno, agregue el especial como una
línea normal usando **POST** `/detalle-pedido`. Envíe el `idArreglo` recibido
del listado o de la creación:

```javascript
const cantidad = 1;
const precioUnitario = Number(especialCreado.precioUnitario);

const response = await fetch(`${API_BASE_URL}/detalle-pedido`, {
  method: 'POST',
  headers: {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    idPedido,
    idArreglo: especialCreado.idArreglo,
    cantidad,
    precioUnitario,
    subtotal: cantidad * precioUnitario,
  }),
});

if (!response.ok) {
  const error = await response.json();
  throw new Error(error.message ?? 'No se pudo agregar al pedido');
}

const detalleCreado = await response.json();
```

`subtotal` forma parte del body requerido; el servidor lo vuelve a calcular al
guardar el detalle y actualiza los totales del pedido. El detalle conserva el
`precioUnitario` enviado, por lo que el frontend debe usar el precio vigente
que recibió al cargar el especial.

## Visibilidad

- `GET /arreglos/especiales`: devuelve solo especiales para el panel interno.
- `GET /arreglos/public`: excluye los especiales.
- Los especiales no se agregan mediante endpoints de carrito; se agregan
  directamente al pedido con `POST /detalle-pedido`.
