Huaxyacac Bic-O — Sistema de Reservas de Bicicletas en Oaxaca

Movilidad · Raíz · Cultura

Portal web full-stack y base de datos en Oracle Cloud para la gestión integral de reservas, renta, inventario, revisiones mecánicas, taller y administración de bicicletas en Oaxaca.

Aplicación en producción (Vercel): https://huaxyacac-bic-o.vercel.app

API REST en producción (Render): https://huaxyacac-bic-o.onrender.com

1. Descripción del proyecto

Huaxyacac Bic-O es un sistema full-stack diseñado para resolver la operación de renta de bicicletas en Oaxaca de Juárez (Valles Centrales) y la región de la Costa. Permite a visitantes y clientes consultar el catálogo con tarifas y disponibilidad real, cotizar en línea considerando temporadas altas, confirmar reservas con anticipo simulado del 30 % y dar seguimiento a sus folios. Para el personal de mostrador, taller y administración, centraliza entregas, devoluciones con checklist mecánico, órdenes de mantenimiento, reportes operativos y catálogos.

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

Oracle Autonomous Database / Oracle Database 19c+ (AL32UTF8, America/Mexico_City, esquemas BICI_OWNER y BICI_APP, PL/SQL: vistas, funciones, procedimientos y triggers)

Backend

Java 17+, Spring Boot 3, Spring Security (JWT + BCrypt), Spring JDBC (JdbcTemplate), HikariCP, Bean Validation, OJDBC (TLS/TCPS sin Wallet)

Frontend

React 18, Vite, React Router DOM, TanStack React Query, CSS personalizado responsivo

Despliegue / Nube

Oracle Cloud Infrastructure (OCI), Render (render.yaml), Vercel (vercel.json), Docker & Docker Compose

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
│   │   └── security/         # Configuración JWT, CORS, filtros y roles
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
│   ├── vercel.json
│   └── vite.config.js
├── docs/
│   ├── ARQUITECTURA.md       # Documentación técnica de arquitectura y módulos
│   └── DESPLIEGUE.md         # Guía de despliegue en OCI, Render, Vercel y Docker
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

Mostrador (Mostrador.jsx): agenda diaria, entrega con validación de identidad, cobro de saldo (70 %) y depósito, checklist mecánico de entrega/devolución, cálculo de retrasos (RN-12), daños y actualización automática de sucursal (RN-16).

Taller (Taller.jsx): gestión de unidades enviadas automáticamente a mantenimiento tras falla en checklist (RN-14), órdenes de trabajo y retorno a estado Disponible.

Panel de Administración y Reportes

Bicicletas (AdminBicicletas.jsx): CRUD completo de flotilla, especificaciones eléctricas, gestión de fotografías (URL o archivo) y cambio de estado con historial (TRG_BICICLETA_HISTORIAL).

Tarifas (AdminTarifas.jsx): registro de nuevas tarifas conservando el historial sin sobrescribir rentas previas (RN-17).

Temporadas, Tipos y Sucursales (AdminCatalogos.jsx): administración de temporadas altas, categorías de bicicleta, sucursales y horarios.

Usuarios y Empleados (AdminUsuarios.jsx): alta de empleados asignados a sucursal y bloqueo/activación de cuentas.

Regiones (AdminRegiones.jsx): CRUD completo de regiones de Oaxaca (/api/admin/regiones), conteo de sucursales por región y validación de integridad antes de eliminar.

Reportes (Reportes.jsx): métricas de ingresos, ocupación, fallas, costos de mantenimiento y alerta de unidades con más de 15 días sin revisión periódica (RN-15).

Módulo de Despliegue e Integración en la Nube

Base de datos en Oracle Cloud Infrastructure (OCI): instancia Autonomous Database (mx-queretaro-1) con aislamiento de privilegios entre BICI_OWNER (esquema propietario de 28 tablas 3FN, secuencias IDENTITY, vistas, paquetes PL/SQL y triggers) y BICI_APP (usuario exclusivo de la API), con zona horaria America/Mexico_City y validaciones temporales basadas en CURRENT_DATE.

API en Render: contenedor Spring Boot conectado a OCI mediante JDBC Thin sobre tcps (TLS sin Wallet), pool HikariCP y control de orígenes cruzados (CORS_ORIGINS).

Frontend en Vercel: despliegue continuo de la SPA en React + Vite con enrutamiento client-side (vercel.json) y enlace al backend mediante VITE_API_URL / VITE_API_BASE_URL.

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

Anticipo del 30 % para confirmar en línea; saldo del 70 % al recoger en sucursal.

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


7. Instalación, ejecución local y variables en la nube

Requisitos previos

Oracle Autonomous Database (OCI) o Oracle Database 19c+ (con esquema BICI_OWNER y usuario de aplicación BICI_APP configurados en zona horaria America/Mexico_City).

Java 17+ y Maven 3.9+.

Node.js 18+ y npm.

1. Variables de entorno

Copia .env.example a .env para desarrollo local, o configúralas directamente en los paneles de Render (backend) y Vercel (frontend):

Backend (Render):

DB_URL: cadena JDBC Thin TLS hacia Oracle Autonomous Database (jdbc:oracle:thin:@(description=...)).

DB_USERNAME / DB_USER: BICI_APP

DB_PASSWORD: contraseña del usuario BICI_APP en OCI.

CORS_ORIGINS: orígenes permitidos separados por coma sin espacios (ej. https://huaxyacac-bic-o.vercel.app,http://localhost:5173).

JWT_SECRET: clave secreta de firma de tokens JWT.

Frontend (Vercel):

VITE_API_URL / VITE_API_BASE_URL: URL base del backend en Render (https://huaxyacac-bic-o.onrender.com).

2. Backend (Spring Boot)

cd backend
mvn spring-boot:run


La API queda disponible por defecto en http://localhost:8080/api.

3. Frontend (React + Vite)

cd frontend
npm install
npm run dev


El portal web queda disponible en http://localhost:5173.

4. Ejecución con Docker Compose

docker compose up --build


8. Documentación complementaria

docs/ARQUITECTURA.md: arquitectura por capas, mapa de paquetes del backend, estructura del frontend, seguridad en OCI y ciclo de vida de reservas.

docs/DESPLIEGUE.md: instrucciones detalladas de despliegue en Oracle Cloud Infrastructure (OCI), Render, Vercel y contenedores.