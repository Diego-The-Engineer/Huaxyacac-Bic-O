Arquitectura del Proyecto — Huaxyacac Bic-O

Este documento describe la arquitectura técnica de Huaxyacac Bic-O, detallando la organización por capas, los módulos implementados en el backend (Spring Boot), el frontend (React + Vite), el acceso a datos en Oracle Autonomous Database (OCI) y la topología de despliegue en la nube.

1. Visión general de la arquitectura

El sistema sigue una arquitectura cliente-servidor desacoplada en tres capas con comunicación REST/JSON sobre HTTPS y autenticación stateless mediante JWT:

+-------------------------------------------------------------------+
|                     CAPA DE PRESENTACIÓN (SPA)                    |
|        React 18 + Vite + React Router + React Query (Vercel)      |
|   Público · Cliente · Mostrador · Taller · Admin · Reportes       |
+---------------------------------+---------------------------------+
                                  | HTTPS / REST (JSON + Bearer JWT)
                                  v
+-------------------------------------------------------------------+
|                   CAPA DE APLICACIÓN (API REST)                   |
|             Spring Boot 3 + Spring Security (Render)              |
|   Controllers -> Services (@Transactional) -> Repositories        |
|   DbContext (contexto de usuario Oracle) · GlobalExceptionHandler |
+---------------------------------+---------------------------------+
                                  | JDBC TLS / TCPS sin Wallet (OJDBC)
                                  v
+-------------------------------------------------------------------+
|                      CAPA DE DATOS (ORACLE OCI)                   |
|    Oracle Autonomous Database (AL32UTF8 · America/Mexico_City)    |
|   Esquemas: BICI_OWNER (objetos) / BICI_APP (mínimo privilegio)   |
|   Tablas 3FN · Vistas · fn_calcular_costo · sp_crear_reserva      |
|   sp_cambiar_estado_bicicleta · sp_cambiar_tarifa · Triggers      |
+-------------------------------------------------------------------+


Entorno de producción desplegado

Frontend (Vercel): https://huaxyacac-bic-o.vercel.app (consumiendo la API mediante VITE_API_URL / VITE_API_BASE_URL).

Backend (Render): https://huaxyacac-bic-o.onrender.com (servicio contenedorizado con pool HikariCP y control de orígenes mediante CORS_ORIGINS).

Base de datos (OCI): Oracle Autonomous Database en región mx-queretaro-1, con zona horaria configurada en America/Mexico_City y conexión cifrada TCPS (TLS sin Wallet).

2. Arquitectura del Backend (backend/)

El backend está organizado por dominio funcional bajo mx.huaxyacac.bico, aplicando el patrón Controller -> Service -> Repository con JdbcTemplate y consultas parametrizadas (bind variables) para prevenir inyección SQL.

2.1 Mapa de paquetes y responsabilidades

Paquete

Clases principales

Responsabilidad

auth

AuthController, AuthService, PerfilController, PerfilService, PerfilRepository, PerfilDtos, ClienteRepository, UsuarioRepository, RegistroClienteRequest

Registro de clientes, autenticación, gestión de perfil personal y contacto de emergencia.

catalogo

CatalogoController, CatalogoRepository

Endpoints públicos (/api/catalogo/**): tipos de bicicleta con tarifa vigente y fotografía representativa desde BICICLETA, sucursales activas con horarios, temporadas vigentes/próximas, países e identificaciones.

reservas

DisponibilidadController/Service/Repository, ReservaController/Service/Repository, ReservaDtos

Búsqueda de unidades disponibles sin traslape (RN-02, RN-03), cotización con fn_calcular_costo (RN-06, RN-07), creación con sp_crear_reserva, pagos simulados de anticipo del 30 % (RN-08) y cancelación (RN-10).

operacion

AdminController/Service/Repository/Dtos, AdminRegionController/Repository, MostradorController/Service/Repository/Dtos, TallerController/Service/Repository/Dtos, ReportesController/Service/Repository/Dtos

Operación interna protegida por rol: CRUD de flotilla, historial de tarifas (RN-17), temporadas, tipos, sucursales, horarios, usuarios, CRUD de regiones (/api/admin/regiones), flujo de mostrador (entrega/devolución con checklist), taller y reportes analíticos (RF-09, RN-15).

security

SecurityConfig, JwtAuthFilter, JwtService, UserPrincipal, Roles

Autenticación stateless con JWT, cifrado BCrypt, configuración CORS dinámica (CORS_ORIGINS) y autorización por rol (CLIENTE, EMPLEADO, ADMIN) con @PreAuthorize.

db

DbContext

Fija el usuario activo y el motivo en el contexto de sesión de Oracle antes de ejecutar operaciones auditables por triggers.

common

ApiError, ApiException, GlobalExceptionHandler, OracleErrors

Interceptación centralizada de excepciones y traducción de códigos ORA-20xxx a respuestas HTTP legibles en español.

config

AppProperties, DevPasswordSeeder

Carga de propiedades de aplicación y sembrado condicional de contraseñas hasheadas en desarrollo.

2.2 Módulo de Administración y CRUD de Regiones

AdminRepository.java: centraliza el acceso JDBC para los módulos administrativos:

Bicicletas: listado con joins a tipo, sucursal, estado y tabla bicicleta_electrica, inserción con GeneratedKeyHolder, actualización, MERGE para datos eléctricos y llamada al procedimiento sp_cambiar_estado_bicicleta.

Tarifas: consulta del historial completo y llamada a sp_cambiar_tarifa para cerrar la vigencia anterior sin sobrescribir datos históricos (RN-17).

Catálogos: CRUD de temporada, tipo_bicicleta, sucursal y MERGE de horario por sucursal y día.

Usuarios: listado de usuarios con sucursal asignada, alta transaccional de empleados (usuario + empleado) y cambio de estado_cuenta.

AdminRegionRepository.java y AdminRegionController.java:

Expone /api/admin/regiones protegido con @PreAuthorize("hasRole('ADMIN')").

GET /api/admin/regiones: lista regiones con el conteo real de sucursales asociadas (LEFT JOIN sucursal).

POST /api/admin/regiones: valida obligatoriedad, longitud y unicidad insensible a mayúsculas antes de insertar.

PUT /api/admin/regiones/{id}: valida existencia y evita duplicados contra otras regiones.

DELETE /api/admin/regiones/{id}: impide la eliminación (409 Conflict) si existen sucursales vinculadas, preservando la integridad referencial.

2.3 Integración de fotografías en el catálogo público

CatalogoRepository.tipos() resuelve la fotografía representativa de cada categoría directamente en Oracle mediante subconsulta:

SELECT t.id_tipo_bicicleta, t.nombre, t.descripcion, t.deposito_garantia, t.edad_recomendada,
       t.estatura_recomendada_cm, t.es_electrica, f.precio_hora, f.precio_dia,
       (SELECT b.fotografia
          FROM bicicleta b
         WHERE b.id_tipo_bicicleta = t.id_tipo_bicicleta
           AND b.fotografia IS NOT NULL
           AND ROWNUM = 1) AS fotografia
  FROM tipo_bicicleta t
  LEFT JOIN tarifa f ON f.id_tipo_bicicleta = t.id_tipo_bicicleta AND f.vigente_hasta IS NULL
 ORDER BY t.id_tipo_bicicleta


Esto permite que visitantes y clientes visualicen las imágenes administradas en la base de datos sin requerir acceso a endpoints protegidos de /api/admin/**.

3. Arquitectura del Frontend (frontend/)

El frontend es una Single Page Application construida con React + Vite, estructurada en capas de red, estado de sesión, componentes reutilizables, páginas y hojas de estilo.

3.1 Estructura de carpetas

src/api/:

client.js: instancia http configurada con la URL base del backend en producción (VITE_API_URL / VITE_API_BASE_URL en Vercel) o proxy /api en desarrollo, inyección automática del token JWT en encabezados Authorization y manejo uniforme de errores.

endpoints.js: catálogo centralizado de llamadas (api.tipos, api.sucursales, api.temporadas, api.adminRegiones, api.adminCrearRegion, api.adminActualizarRegion, api.adminEliminarRegion, etc.) usando http.get, http.post, http.put y http.delete sobre rutas relativas sin duplicar el prefijo /api.

src/auth/: contexto global de autenticación (AuthContext) que expone el usuario actual, su rol y funciones de login/logout para adaptar la navegación y proteger rutas.

src/components/:

Layout.jsx, BrandMark.jsx, PageHeader.jsx: estructura común, navegación responsiva e identidad visual.

HeroArt.jsx: ilustración SVG proporcional para la portada.

ScrollReveal.jsx: envoltorio basado en IntersectionObserver para animaciones de entrada con retardo configurable (delayMs).

ResumenPestana.jsx: cuadrícula de acceso rápido a las secciones del portal en Home.jsx.

QueryState.jsx: componente estándar para estados de carga, error y lista vacía de React Query.

admin/: AdminBicicletas.jsx, AdminTarifas.jsx, AdminCatalogos.jsx, AdminUsuarios.jsx, AdminRegiones.jsx y Pagination.jsx.

src/pages/:

Públicas: Home.jsx, Catalogo.jsx, Sucursales.jsx, Politicas.jsx, Login.jsx, Registro.jsx, NotFound.jsx.

Cliente: Reservar.jsx, PagoAnticipo.jsx, PagoSimulado.jsx, MisReservas.jsx, Perfil.jsx.

Operación y administración: Mostrador.jsx, Taller.jsx, Admin.jsx, Reportes.jsx.

src/styles/:

theme.css: variables CSS de la paleta institucional, tipografías, botones, tarjetas, tablas y alertas.

scrollReveal.css: reglas de transición de scroll, hero a dos columnas, grilla de 4 pilares y sección de resumen de pestañas.

3.2 Gestión de estado del servidor

Se utiliza TanStack React Query para cacheo, sincronización e invalidación automática entre vistas. Por ejemplo, al crear, editar o eliminar una región en AdminRegiones.jsx, se invalidan simultáneamente las claves ['admin-regiones'], ['admin-catalogos'] y ['sucursales'] para mantener consistentes el panel de administración y la vista pública de sucursales.

4. Seguridad, zonas horarias y control de acceso

Separación de esquemas y mínimo privilegio en OCI:

BICI_OWNER: propietario de las 28 tablas, secuencias IDENTITY, índices, vistas, paquetes/rutinas PL/SQL y triggers (TRG_BICICLETA_HISTORIAL, TRG_DETALLE_REV_FALLA).

BICI_APP: usuario exclusivo de conexión del backend con permisos restringidos (SELECT, INSERT, UPDATE, DELETE y EXECUTE) otorgados explícitamente sobre los objetos de BICI_OWNER, sin privilegios de administración ni acceso directo como ADMIN.

Consistencia temporal (America/Mexico_City): las validaciones de fechas y restricciones CHECK en Oracle utilizan CURRENT_DATE alineado a la zona horaria de México (America/Mexico_City) en lugar de SYSDATE (UTC del servidor en la nube), evitando desfases de horario al crear o validar reservas.

Transporte cifrado (TLS): la conexión entre Render y Oracle Autonomous Database utiliza JDBC Thin sobre tcps (TLS sin necesidad de Wallet físico en el contenedor) y validación de identidad del servidor (ssl_server_dn_match=yes).

Autenticación y CORS: hashing de contraseñas con BCrypt, tokens JWT firmados por JwtService, autorización mediante @PreAuthorize y lista blanca de orígenes cruzados configurable vía CORS_ORIGINS.

Consultas parametrizadas: todas las sentencias SQL en repositorios utilizan marcadores ? (bind variables).

5. Flujo de datos principal (Ciclo de vida de una reserva)

Consulta y disponibilidad: el cliente consulta /api/catalogo/tipos, /api/catalogo/sucursales y disponibilidad por rango horario.

Cotización: el backend invoca fn_calcular_costo en Oracle aplicando RN-06 y RN-07.

Creación: ReservaService fija el contexto en DbContext e invoca sp_crear_reserva, validando RN-01 a RN-05 y retornando el folio generado (ej. R-2026-0100).

Confirmación: se registra el pago simulado del 30 % de anticipo (RN-08), dejando el 70 % restante y el depósito en garantía para cobro en sucursal.

Entrega en mostrador: el empleado cobra saldo y depósito (RN-09) y registra el checklist de entrega (RN-13); las bicicletas pasan a En renta.

Devolución y cierre: se registra el checklist de devolución; si hay retraso se calcula el recargo (RN-12); si hay falla, el trigger TRG_DETALLE_REV_FALLA cambia la unidad a En mantenimiento (RN-14); si cambia de sucursal, se actualiza su ubicación (RN-16).

Taller y reportes: el cierre de la orden de mantenimiento devuelve la bicicleta a Disponible, y el tablero de administración refleja ingresos y alertas de revisión periódica (RN-15).