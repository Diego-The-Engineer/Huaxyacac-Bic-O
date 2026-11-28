Arquitectura del Proyecto — Huaxyacac Bic-O

Este documento describe la arquitectura técnica de Huaxyacac Bic-O, detallando la organización por capas, los módulos implementados en el backend (Spring Boot), el frontend (React + Vite), el acceso a datos en Oracle Database y las decisiones de diseño aplicadas.

1. Visión general de la arquitectura

El sistema sigue una arquitectura cliente-servidor desacoplada en tres capas con comunicación REST/JSON y autenticación stateless mediante JWT:

+-------------------------------------------------------------------+
|                     CAPA DE PRESENTACIÓN (SPA)                    |
|            React 18 + Vite + React Router + React Query           |
|   Público · Cliente · Mostrador · Taller · Admin · Reportes       |
+---------------------------------+---------------------------------+
                                  | HTTPS / REST (JSON + Bearer JWT)
                                  v
+-------------------------------------------------------------------+
|                   CAPA DE APLICACIÓN (API REST)                   |
|                 Spring Boot 3 + Spring Security                   |
|   Controllers -> Services (@Transactional) -> Repositories        |
|   DbContext (contexto de usuario Oracle) · GlobalExceptionHandler |
+---------------------------------+---------------------------------+
                                  | JDBC (OJDBC + Bind Variables)
                                  v
+-------------------------------------------------------------------+
|                      CAPA DE DATOS (ORACLE)                       |
|       Oracle Database 19c+ (PDB · AL32UTF8 · BICI_APP)            |
|   Tablas 3FN · Vistas · fn_calcular_costo · sp_crear_reserva      |
|   sp_cambiar_estado_bicicleta · sp_cambiar_tarifa · Triggers      |
+-------------------------------------------------------------------+


2. Arquitectura del Backend (backend/)

El backend está organizado por dominio funcional bajo mx.huaxyacac.bico, aplicando el patrón Controller -> Service -> Repository con JdbcTemplate y consultas parametrizadas para prevenir inyección SQL.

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

Búsqueda de unidades disponibles sin traslape (RN-02, RN-03), cotización con fn_calcular_costo (RN-06, RN-07), creación con sp_crear_reserva, pagos simulados y cancelación (RN-10).

operacion

AdminController/Service/Repository/Dtos, AdminRegionController/Repository, MostradorController/Service/Repository/Dtos, TallerController/Service/Repository/Dtos, ReportesController/Service/Repository/Dtos

Operación interna protegida por rol: CRUD de flotilla, historial de tarifas (RN-17), temporadas, tipos, sucursales, horarios, usuarios, CRUD de regiones (/api/admin/regiones), flujo de mostrador (entrega/devolución con checklist), taller y reportes analíticos (RF-09, RN-15).

security

SecurityConfig, JwtAuthFilter, JwtService, UserPrincipal, Roles

Autenticación stateless con JWT, cifrado BCrypt y autorización por rol (CLIENTE, EMPLEADO, ADMIN) con @PreAuthorize.

db

DbContext

Fija el usuario activo y el motivo en el contexto de sesión de Oracle antes de ejecutar operaciones auditables por triggers.

common

ApiError, ApiException, GlobalExceptionHandler, OracleErrors

Interceptación centralizada de excepciones y traducción de códigos ORA-20xxx a respuestas HTTP legibles en español.

config

AppProperties, DevPasswordSeeder

Carga de propiedades de aplicación y sembrado de contraseñas hasheadas en desarrollo.

2.2 Módulo de Administración y CRUD de Regiones

AdminRepository.java: centraliza el acceso JDBC para los módulos 16a–16d:

16a Bicicletas: listado con joins a tipo, sucursal, estado y tabla bicicleta_electrica, inserción con GeneratedKeyHolder, actualización, MERGE para datos eléctricos y llamada al procedimiento sp_cambiar_estado_bicicleta.

16b Tarifas: consulta del historial completo y llamada a sp_cambiar_tarifa para cerrar la vigencia anterior sin sobrescribir datos históricos (RN-17).

16c Catálogos: CRUD de temporada, tipo_bicicleta, sucursal y MERGE de horario por sucursal y día.

16d Usuarios: listado de usuarios con sucursal asignada, alta transaccional de empleados (usuario + empleado) y cambio de estado_cuenta.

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

client.js: instancia http con prefijo base /api, inyección automática del token JWT en encabezados Authorization y manejo uniforme de errores.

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

4. Seguridad y control de acceso

Principio de mínimo privilegio en BD: el backend se conecta exclusivamente con el usuario BICI_APP (permisos limitados sobre tablas, vistas y ejecución de rutinas PL/SQL), nunca con BICI_OWNER, SYSTEM ni SYS.

Autenticación y contraseñas: hashing con BCrypt y emisión de tokens JWT firmados por JwtService.

Protección de rutas en ambos extremos:

Backend: @PreAuthorize y configuración en SecurityConfig.

Frontend: rutas protegidas por rol y renderizado condicional de acciones (como la banda inferior de Home.jsx y el menú principal).

Consultas parametrizadas: todas las sentencias SQL en repositorios utilizan marcadores ? (bind variables).

5. Flujo de datos principal (Ciclo de vida de una reserva)

Consulta y disponibilidad: el cliente consulta /api/catalogo/tipos, /api/catalogo/sucursales y disponibilidad por rango horario.

Cotización: el backend invoca fn_calcular_costo en Oracle aplicando RN-06 y RN-07.

Creación: ReservaService fija el contexto en DbContext e invoca sp_crear_reserva, validando RN-01 a RN-05 y retornando el folio generado.

Confirmación: se registra el pago simulado del 30 % de anticipo (RN-08).

Entrega en mostrador: el empleado cobra saldo y depósito (RN-09) y registra el checklist de entrega (RN-13); las bicicletas pasan a En renta.

Devolución y cierre: se registra el checklist de devolución; si hay retraso se calcula el recargo (RN-12); si hay falla, el trigger cambia la unidad a En mantenimiento (RN-14); si cambia de sucursal, se actualiza su ubicación (RN-16).

Taller y reportes: el cierre de la orden de mantenimiento devuelve la bicicleta a Disponible, y el tablero de administración refleja ingresos y alertas de revisión periódica (RN-15).