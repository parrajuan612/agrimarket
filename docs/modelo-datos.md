# Modelo de datos

Base SQLite con 7 tablas. El esquema está en [`server/schema.sql`](../server/schema.sql) y las fechas se guardan en ISO 8601 UTC.

```mermaid
erDiagram
  usuarios ||--o{ sesiones : "inicia"
  usuarios ||--o{ viajes : "publica (productor)"
  usuarios ||--o{ reservas : "hace (consumidor)"
  viajes ||--|{ viaje_productos : "transporta"
  viajes ||--o{ reservas : "recibe"
  reservas ||--|{ reserva_items : "contiene"
  viaje_productos ||--o{ reserva_items : "se reserva en"

  usuarios {
    int id PK
    text rol "productor o consumidor"
    text nombre
    text celular UK
    text correo UK
    text municipio
    text finca
    int verificado
    text creado_en
  }
  codigos_verificacion {
    text destino PK "celular o correo"
    text codigo
    text expira_en
    int intentos
  }
  sesiones {
    text token PK
    int usuario_id FK
    text expira_en
  }
  viajes {
    int id PK
    int productor_id FK
    text origen
    text punto_entrega
    text fecha_llegada
    text estado "en_preparacion, en_ruta, llego, cerrado"
    text creado_en
  }
  viaje_productos {
    int id PK
    int viaje_id FK
    text producto
    real kg_total
    real kg_disponible "nunca menor que 0"
    int precio_kg
    int descuento_pct "0, 10, 20, 30 o 50"
    int imperfecto
  }
  reservas {
    int id PK
    text codigo UK "AGM-2026-NNNN"
    int consumidor_id FK
    int viaje_id FK
    text metodo_pago
    text estado "activa, separada, entregada, cancelada"
    text entrega_tipo "punto o domicilio"
    text punto
    int costo_entrega
    int total
    text creado_en
  }
  reserva_items {
    int id PK
    int reserva_id FK
    int viaje_producto_id FK
    real kg
    int precio_kg_aplicado
    int subtotal
  }
```

`codigos_verificacion` no tiene relaciones: guarda el código temporal antes de que exista la sesión (o el usuario).
