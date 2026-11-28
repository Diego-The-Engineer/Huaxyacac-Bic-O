Huaxyacac Bic-O — Sistema de Reservas de Bicicletas en Oaxaca

Movilidad · Raíz · Cultura

Portal web y base de datos en Oracle para la gestión integral de reservas, renta, inventario, revisiones mecánicas, taller y administración de bicicletas en Oaxaca.

1. Descripción del proyecto

Huaxyacac Bic-O es un sistema full-stack diseñado para resolver la operación de renta de bicicletas en Oaxaca de Juárez y la región de la Costa. Permite a visitantes y clientes consultar el catálogo con tarifas y disponibilidad real, cotizar en línea considerando temporadas altas, confirmar reservas con anticipo simulado y dar seguimiento a sus folios. Para el personal de mostrador, taller y administración, centraliza entregas, devoluciones con checklist mecánico, órdenes de mantenimiento, reportes operativos y catálogos.

Identidad visual

Nombre comercial: Huaxyacac Bic-O

Eslogan: Movilidad · Raíz · Cultura

Paleta institucional:

Vino: #6E1922

Ocre: #E0901A

Agave: #1B5E5A

Crema: #FAF5EA / #F3E8D2

Tipografías: Cinzel (encabezados) e Inter (cuerpo y controles).

2. Stack tecnológico

Capa

Tecnologías

Base de datos

Oracle Database 19c+ (PDB, AL32UTF8, America/Mexico_City, PL/SQL: vistas, funciones, procedimientos y triggers)

Backend

Java 17+, Spring Boot 3, Spring Security (JWT + BCrypt), Spring JDBC (JdbcTemplate), Bean Validation, OJDBC

Frontend

React 18, Vite, React Router DOM, TanStack React Query, CSS personalizado responsivo

Despliegue / Contenedores

Docker, Docker Compose, Nginx, Render (render.yaml), Vercel (vercel.json)

3. Estructura del repositorio

bico-app/
├── backend/                  # API REST en Spring Boot (mx.huaxyacac.bico)
│   ├── src/main/java/mx/huaxyacac/bico/
│   │   ├── auth/             # Registro, login y perfil de usuario
│   │   ├── catalogo/         # Endpoints públicos (tipos, tarifas, sucursales, temporadas)
│   │   ├── common/           # Manejo global de errores y traducción de ORA-20xxx
│   │   ├── config/           # Propiedades y seeder de contraseñas en desarrollo
│   │   ├── db/               # Contexto de sesión Oracle (DbContext)
│   │   ├── operacion/        # Administración, Regiones, Mostrador, Taller y Reportes
│   │   ├── reservas/         # Disponibilidad, cotización y ciclo de vida de reservas
│   │   └── security/         # Configuración JWT, filtros y roles
│   ├── src/main/resources/application.yml
│   ├── Dockerfile
│   └── pom.xml
├── frontend/                 # SPA en React + Vite
│   ├── public/bicicletas/    # Imágenes locales de respaldo para el catálogo
│   ├── src/
│   │   ├── api/              # Cliente HTTP (client.js) y endpoints (endpoints.js)
│   │   ├── auth/             # Contexto de autenticación y protección de rutas
│   │   ├── components/       # UI reutilizable, ScrollReveal, ResumenPestana y módulos admin
│   │   ├── lib/              # Formateadores de moneda y fechas
│   │   ├── pages/            # Pantallas públicas, cliente, mostrador, taller, admin y reportes
│   │   └── styles/           # theme.css y scrollReveal.css
│   ├── Dockerfile
│   ├── nginx.conf
│   └── vite.config.js
├── docs/
│   ├── ARQUITECTURA.md       # Documentación técnica de arquitectura y módulos
│   └── DESPLIEGUE.md         # Guía de despliegue
├── docker-compose.yml
├── .env.example
├── render.yaml
├── requests.http
└── README.md


4. Módulos y funcionalidades implementadas

Portal público y experiencia de usuario

Inicio (Home.jsx):

Hero responsivo a dos columnas con ilustración institucional (HeroArt).

Animaciones de aparición suave al hacer scroll mediante ScrollReveal (IntersectionObserver) con soporte para prefers-reduced-motion.

Sección de 4 pilares del servicio, incluyendo Apoyo a negocios de raíz.

Componente ResumenPestana con acceso rápido a cada sección del portal según la sesión activa.

Banda inferior dinámica según rol:

Visitante: botón Crear mi cuenta (/registro).

Cliente: botones Revisar mis reservas (/mis-reservas) y Ver perfil (/perfil).

Empleado / Administrador: botón Checar reservas (/mostrador).

Catálogo (Catalogo.jsx): consulta /api/catalogo/tipos trayendo tarifas vigentes, depósito, edad/estatura recomendada y la fotografía representativa de cada tipo directamente desde Oracle (BICICLETA.FOTOGRAFIA), con respaldo local en public/bicicletas/.

Sucursales (Sucursales.jsx): listado de sucursales activas en Valles Centrales y Costa con dirección, teléfono y horarios por día.

Políticas (Politicas.jsx): documentación completa de las 17 Reglas de Negocio (RN-01 a RN-17) agrupadas por tema y tabla dinámica de temporadas altas vigentes (RN-07).

Cliente

Registro con validaciones, inicio/cierre de sesión con JWT, edición de perfil y contacto de emergencia (Perfil.jsx).

Flujo de reserva en 4 pasos (Reservar.jsx): búsqueda de disponibilidad sin traslapes, selección de 1 a 5 bicicletas, elección de sucursal de devolución y cotización desglosada (fn_calcular_costo + sp_crear_reserva).

Pago simulado de anticipo del 30 % (PagoAnticipo.jsx / PagoSimulado.jsx) y gestión de reservas con cancelación aplicando RN-10 (MisReservas.jsx).

Mostrador y Taller

Mostrador (Mostrador.jsx): agenda diaria, entrega con validación de identidad, cobro de saldo y depósito, checklist mecánico de entrega/devolución, cálculo de retrasos (RN-12), daños y actualización automática de sucursal (RN-16).

Taller (Taller.jsx): gestión de unidades enviadas automáticamente a mantenimiento tras falla en checklist (RN-14), órdenes de trabajo y retorno a estado Disponible.

Panel de Administración y Reportes

16a · Bicicletas (AdminBicicletas.jsx): CRUD completo de flotilla, especificaciones eléctricas, gestión de fotografías (URL o archivo) y cambio de estado con historial.

16b · Tarifas (AdminTarifas.jsx): registro de nuevas tarifas conservando el historial sin sobrescribir rentas previas (RN-17).

16c · Temporadas, Tipos y Sucursales (AdminCatalogos.jsx): administración de temporadas altas, categorías de bicicleta, sucursales y horarios.

16d · Usuarios y Empleados (AdminUsuarios.jsx): alta de empleados asignados a sucursal y bloqueo/activación de cuentas.

16e · Regiones (AdminRegiones.jsx): CRUD completo de regiones de Oaxaca (/api/admin/regiones), conteo de sucursales por región y validación de integridad antes de eliminar.

Reportes (Reportes.jsx): métricas de ingresos, ocupación, fallas, costos de mantenimiento y alerta de unidades con más de 15 días sin revisión periódica (RN-15).

5. Reglas de negocio cubiertas (RN-01 a RN-17)

Código

Regla

RN-01

Titular mayor de 18 años con cuenta activa.

RN-02

Prohibición de traslape de horarios para una misma bicicleta en reservas activas.

RN-03

Solo bicicletas en estado Disponible (o sin traslape) pueden reservarse.

RN-04

Duración mínima de 1 hora, máxima de 7 días y anticipación máxima de 60 días.

RN-05

Recogida y devolución dentro del horario de atención de cada sucursal.

RN-06

Bloques de 24 h a tarifa por día; fracción > 15 min cuenta como hora completa; tope diario automático.

RN-07

Incremento porcentual automático cuando la fecha de inicio cae en temporada alta.

RN-08

Anticipo del 30 % para confirmar; saldo del 70 % al recoger.

RN-09

Cobro de depósito en garantía por categoría y devolución menos cargos aplicables.

RN-10

Cancelación ≥ 24 h reembolsa 100 % del anticipo; < 24 h retiene el 50 %.

RN-11

Tolerancia de 60 min para recogida; vencido el plazo pasa a No presentada con retención del anticipo.

RN-12

15 min de tolerancia en devolución; retraso cobrado a tarifa hora + 50 % de recargo.

RN-13

Revisión mecánica obligatoria en entrega y devolución.

RN-14

Cualquier punto de inspección con resultado Falla cambia automáticamente la unidad a En mantenimiento.

RN-15

Alerta administrativa para bicicletas con más de 15 días sin revisión periódica.

RN-16

Al devolver en sucursal distinta, la ubicación actual de la bicicleta se actualiza automáticamente.

RN-17

Las tarifas y precios aplicados nunca se borran ni se sobrescriben.

6. Scripts SQL de expansión territorial y correcciones (Oracle)

6.1 Unificación de regiones (Valles Centrales y Costa) y alta de sucursales

-- 1. Garantizar la región 'Valles Centrales' y unificar sucursales existentes
INSERT INTO region (nombre)
SELECT 'Valles Centrales'
  FROM dual
 WHERE NOT EXISTS (
     SELECT 1 FROM region WHERE UPPER(nombre) = 'VALLES CENTRALES'
 );

UPDATE sucursal
   SET id_region = (
       SELECT MIN(id_region) FROM region WHERE UPPER(nombre) = 'VALLES CENTRALES'
   );

DELETE FROM region
 WHERE id_region <> (
     SELECT MIN(id_region) FROM region WHERE UPPER(nombre) = 'VALLES CENTRALES'
 );

UPDATE region SET nombre = 'Valles Centrales';

-- 2. Insertar región 'Costa'
INSERT INTO region (nombre) VALUES ('Costa');


6.2 Alta de 9 sucursales adicionales en Valles Centrales y 2 en la Costa

-- Valles Centrales
INSERT INTO sucursal (nombre, direccion, colonia, telefono, latitud, longitud, id_region, estado)
VALUES ('Cuilápam de Guerrero', 'Calle Hidalgo s/n, frente al Ex Convento', 'Centro, Cuilápam de Guerrero', '9515101001', 16.992500, -96.778300,
        (SELECT id_region FROM region WHERE nombre = 'Valles Centrales' AND ROWNUM = 1), 'ACTIVA');

INSERT INTO sucursal (nombre, direccion, colonia, telefono, latitud, longitud, id_region, estado)
VALUES ('Privada de Brasil', 'Privada de Brasil #108', 'América Sur', '9515101002', 17.065800, -96.716500,
        (SELECT id_region FROM region WHERE nombre = 'Valles Centrales' AND ROWNUM = 1), 'ACTIVA');

INSERT INTO sucursal (nombre, direccion, colonia, telefono, latitud, longitud, id_region, estado)
VALUES ('El Rosario', 'Av. Ferrocarril #412, Plaza El Rosario', 'El Rosario', '9515101003', 17.043900, -96.697500,
        (SELECT id_region FROM region WHERE nombre = 'Valles Centrales' AND ROWNUM = 1), 'ACTIVA');

INSERT INTO sucursal (nombre, direccion, colonia, telefono, latitud, longitud, id_region, estado)
VALUES ('Col. Reforma', 'Calz. Porfirio Díaz #320', 'Reforma', '9515101004', 17.078900, -96.713600,
        (SELECT id_region FROM region WHERE nombre = 'Valles Centrales' AND ROWNUM = 1), 'ACTIVA');

INSERT INTO sucursal (nombre, direccion, colonia, telefono, latitud, longitud, id_region, estado)
VALUES ('Xoxocotlán', 'Blvd. Guadalupe Hinojosa de Murat #205', 'Centro, Santa Cruz Xoxocotlán', '9515101005', 17.030800, -96.735300,
        (SELECT id_region FROM region WHERE nombre = 'Valles Centrales' AND ROWNUM = 1), 'ACTIVA');

INSERT INTO sucursal (nombre, direccion, colonia, telefono, latitud, longitud, id_region, estado)
VALUES ('San Antonio de la Cal', 'Av. Símbolos Patrios #118', 'San Antonio de la Cal', '9515101006', 17.028600, -96.706900,
        (SELECT id_region FROM region WHERE nombre = 'Valles Centrales' AND ROWNUM = 1), 'ACTIVA');

INSERT INTO sucursal (nombre, direccion, colonia, telefono, latitud, longitud, id_region, estado)
VALUES ('San Lorenzo Cacaotepec', 'Calle Independencia #24, junto al Parque Municipal', 'Centro, San Lorenzo Cacaotepec', '9515101007', 17.131900, -96.801400,
        (SELECT id_region FROM region WHERE nombre = 'Valles Centrales' AND ROWNUM = 1), 'ACTIVA');

INSERT INTO sucursal (nombre, direccion, colonia, telefono, latitud, longitud, id_region, estado)
VALUES ('Viguera', 'Carretera Internacional #510', 'Trinidad de Viguera', '9515101008', 17.116700, -96.774400,
        (SELECT id_region FROM region WHERE nombre = 'Valles Centrales' AND ROWNUM = 1), 'ACTIVA');

INSERT INTO sucursal (nombre, direccion, colonia, telefono, latitud, longitud, id_region, estado)
VALUES ('San Agustín Etla', 'Av. Independencia #88, camino al CASA', 'Centro, San Agustín Etla', '9515101009', 17.185600, -96.753600,
        (SELECT id_region FROM region WHERE nombre = 'Valles Centrales' AND ROWNUM = 1), 'ACTIVA');

-- Costa
INSERT INTO sucursal (nombre, direccion, colonia, telefono, latitud, longitud, id_region, estado)
VALUES ('Puerto Escondido', 'Av. Alfonso Pérez Gasga #210, Andador Turístico', 'Centro, Puerto Escondido', '9545821010', 15.862200, -97.070600,
        (SELECT id_region FROM region WHERE nombre = 'Costa' AND ROWNUM = 1), 'ACTIVA');

INSERT INTO sucursal (nombre, direccion, colonia, telefono, latitud, longitud, id_region, estado)
VALUES ('Río Grande', 'Av. Juárez #45, junto al Parque Central', 'Centro, Río Grande', '9545821011', 16.012800, -97.436700,
        (SELECT id_region FROM region WHERE nombre = 'Costa' AND ROWNUM = 1), 'ACTIVA');

-- Asignación de horarios (Lunes a Domingo) para sucursales sin horario
INSERT INTO horario (id_sucursal, dia_semana, hora_apertura, hora_cierre)
SELECT s.id_sucursal,
       d.dia,
       CASE WHEN d.dia IN (6, 7) THEN '08:00' ELSE '08:30' END,
       CASE WHEN d.dia IN (6, 7) THEN '19:00' ELSE '20:00' END
  FROM sucursal s
 CROSS JOIN (SELECT LEVEL AS dia FROM dual CONNECT BY LEVEL <= 7) d
 WHERE s.estado = 'ACTIVA'
   AND NOT EXISTS (
       SELECT 1
         FROM horario h
        WHERE h.id_sucursal = s.id_sucursal
          AND h.dia_semana = d.dia
   );

COMMIT;


6.3 Asociación de categoría Tándem (TAN-001)

UPDATE bicicleta
   SET id_tipo_bicicleta = (
         SELECT id_tipo_bicicleta
           FROM tipo_bicicleta
          WHERE UPPER(nombre) LIKE '%NDEM%'
            AND ROWNUM = 1
       )
 WHERE codigo_interno = 'TAN-001';

COMMIT;


7. Instalación y ejecución local

Requisitos previos

Oracle Database 19c+ (con esquema BICI_OWNER y usuario de aplicación BICI_APP configurados).

Java 17+ y Maven 3.9+.

Node.js 18+ y npm.

1. Variables de entorno

Copia .env.example a .env y ajusta la cadena de conexión a tu PDB de Oracle (host, puerto, servicio), las credenciales de BICI_APP y la clave JWT.

2. Backend (Spring Boot)

cd backend
mvn spring-boot:run


La API queda disponible por defecto en http://localhost:8080/api.

3. Frontend (React + Vite)

cd /bico-app/bico-app/frontend
npm install
npm run dev


El portal web queda disponible en http://localhost:5173.

4. Ejecución con Docker Compose

docker compose up --build


8. Documentación complementaria

docs/ARQUITECTURA.md: arquitectura por capas, mapa de paquetes del backend, estructura del frontend, contratos de API y flujo de datos con Oracle.

docs/DESPLIEGUE.md: instrucciones de despliegue en contenedores y nube.