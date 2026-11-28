CONTENEDOR_ACTUAL                                                                                                                                                                                                                                               
----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
FREEPDB1


JUEGO_DE_CARACTERES                                             
----------------------------------------------------------------
AL32UTF8


BANNER_FULL                                                                                                                                                                                                                                                       
------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
Oracle AI Database 26ai Free Release 23.26.4.0.0 - Develop, Learn, and Run for Free
Version 23.26.4.0.0



User BICI_OWNER creado.


Grant correcto.


User BICI_APP creado.


Grant correcto.

Cuota asignada en el tablespace USERS

Procedimiento PL/SQL terminado correctamente.

//////////////////////////////////
//////////////////////////////////

Consultas de 01_ddl.sql
Session alterado.


Sequence SEQ_FOLIO_RESERVA creado.


Table ROL creado.


Table USUARIO creado.


Table PAIS creado.


Table TIPO_IDENTIFICACION creado.


Table CLIENTE creado.


Table CONTACTO_EMERGENCIA creado.


Table IDENTIFICACION_CLIENTE creado.


Table REGION creado.


Table SUCURSAL creado.


Table EMPLEADO creado.


Table HORARIO creado.


Table TIPO_BICICLETA creado.


Table ESTADO_BICICLETA creado.


Table TARIFA creado.


Table BICICLETA creado.


Table BICICLETA_ELECTRICA creado.


Table HISTORIAL_BICICLETA creado.


Table TEMPORADA creado.


Table RESERVA creado.


Table DETALLE_RESERVA creado.


Table PUNTO_INSPECCION creado.


Table PUNTO_INSPECCION_TIPO creado.


Table REVISION creado.


Table DETALLE_REVISION creado.


Table ORDEN_MANTENIMIENTO creado.


Table REFACCION_MANTENIMIENTO creado.


Table CARGO creado.


Table CONCEPTO_PAGO creado.


Table PAGO creado.


Index IX_USUARIO_ROL creado.


Index IX_CLIENTE_PAIS creado.


Index IX_SUCURSAL_REGION creado.


Index IX_EMPLEADO_SUCURSAL creado.


Index IX_BICICLETA_SUCURSAL creado.


Index IX_BICICLETA_ESTADO creado.


Index IX_HISTORIAL_EST_ANTERIOR creado.


Index IX_HISTORIAL_EST_NUEVO creado.


Index IX_HISTORIAL_USUARIO creado.


Index IX_RESERVA_CLIENTE creado.


Index IX_RESERVA_SUC_RECOGIDA creado.


Index IX_RESERVA_SUC_DEVOLUCION creado.


Index IX_RESERVA_TEMPORADA creado.


Index IX_RESERVA_SUC_DEV_REAL creado.


Index IX_RESERVA_USUARIO_ENTREGA creado.


Index IX_RESERVA_USUARIO_RECIBE creado.


Index IX_DETALLE_BICICLETA creado.


Index IX_DETALLE_TARIFA creado.


Index IX_PIT_TIPO creado.


Index IX_REVISION_USUARIO creado.


Index IX_REVISION_RESERVA creado.


Index IX_DETALLE_REV_PUNTO creado.


Index IX_ORDEN_BICICLETA creado.


Index IX_ORDEN_REVISION creado.


Index IX_ORDEN_USUARIO creado.


Index IX_REFACCION_ORDEN creado.


Index IX_CARGO_DETALLE_RESERVA creado.


Index IX_CARGO_DETALLE_REVISION creado.


Index IX_PAGO_RESERVA creado.


Index IX_PAGO_CONCEPTO creado.


Index IX_PAGO_USUARIO creado.


INDEX UQ_IDENT_PRINCIPAL creado.


INDEX UQ_TARIFA_VIGENTE creado.


Index IX_BICICLETA_BUSQUEDA creado.


Index IX_HISTORIAL_BICI_FECHA creado.


Index IX_RESERVA_FECHAS creado.


Index IX_RESERVA_ESTADO creado.


Index IX_REVISION_BICI_TIPO_FECHA creado.


INDEX UQ_ORDEN_ABIERTA creado.


Index IX_PAGO_FECHA creado.


Comment creado.


//////////////////////////////////
/////////////////////////////////
Consulta de 02_dml.sql
Session alterado.



Procedimiento PL/SQL terminado correctamente.

Procedimiento PL/SQL terminado correctamente.

Procedimiento PL/SQL terminado correctamente.

Procedimiento PL/SQL terminado correctamente.

Procedimiento PL/SQL terminado correctamente.

Confirmación terminada.



TABLA FILAS

------------------- ----------

reserva 42

detalle_reserva 44

revision 72

detalle_revision 586

orden_mantenimiento 7

pago 137

historial_bicicleta 16



7 filas seleccionadas. 


///TABLAS///
TABLE_NAME                                                                                                                      
--------------------------------------------------------------------------------------------------------------------------------
CONTACTO_EMERGENCIA
IDENTIFICACION_CLIENTE
PUNTO_INSPECCION
PUNTO_INSPECCION_TIPO
CONCEPTO_PAGO
USUARIO
EMPLEADO
CLIENTE
ROL
PAIS
TIPO_IDENTIFICACION

TABLE_NAME                                                                                                                      
--------------------------------------------------------------------------------------------------------------------------------
REGION
SUCURSAL
HORARIO
TIPO_BICICLETA
ESTADO_BICICLETA
TARIFA
TEMPORADA
BICICLETA
BICICLETA_ELECTRICA
HISTORIAL_BICICLETA
RESERVA

TABLE_NAME                                                                                                                      
--------------------------------------------------------------------------------------------------------------------------------
DETALLE_RESERVA
REVISION
DETALLE_REVISION
ORDEN_MANTENIMIENTO
REFACCION_MANTENIMIENTO
CARGO
PAGO

 TABLAS
----------
        29


//////////////////////////
//////////////////////////
Consultas 03_consultas_rutinas.sql
ID_BICICLETA CODIGO_INT TIPO_BICICLETA                           SUCURSAL                                                     ESTADO                         MARCA                                    MODELO                                   RODADA    
------------ ---------- ---------------------------------------- ------------------------------------------------------------ ------------------------------ ---------------------------------------- ---------------------------------------- ----------
           1 URB-001    Urbana                                   Centro Histórico                                             DISPONIBLE                     Benotto                                  Clásica                                  R26       
           2 URB-002    Urbana                                   Centro Histórico                                             DISPONIBLE                     Benotto                                  Clásica                                  R26       
           3 URB-003    Urbana                                   Centro Histórico                                             DISPONIBLE                     Alubike                                  City                                     R26       
           5 URB-005    Urbana                                   Centro Histórico                                             RESERVADA                      Alubike                                  City                                     R26       

no se ha seleccionado ninguna fila

CATEGORIA            CODIGO_INT TIPO_BICICLETA                           TOTAL_RENTAS
-------------------- ---------- ---------------------------------------- ------------
TOP 5 MAS RENTADAS   ELE-001    Eléctrica                                           0
TOP 5 MAS RENTADAS   ELE-002    Eléctrica                                           0
TOP 5 MAS RENTADAS   ELE-003    Eléctrica                                           0
TOP 5 MAS RENTADAS   ELE-004    Eléctrica                                           0
TOP 5 MAS RENTADAS   ELE-005    Eléctrica                                           0

no se ha seleccionado ninguna fila
no se ha seleccionado ninguna fila
no se ha seleccionado ninguna fila

SUCURSAL                                                     BICICLETAS_ACTIVAS HORAS_RENTADAS HORAS_DISPONIBLES PORCENTAJE_OCUPACION
------------------------------------------------------------ ------------------ -------------- ----------------- --------------------
Centro Histórico                                                             13              0              9516                    0
Jalatlaco                                                                     7              0              5124                    0
El Llano                                                                     11              0              8052                    0

no se ha seleccionado ninguna fila

CODIGO_INT TIPO_BICICLETA                           SUCURSAL_ACTUAL                                              ESTADO                         ULTIMA_R DIAS_SIN_REVISION
---------- ---------------------------------------- ------------------------------------------------------------ ------------------------------ -------- -----------------
URB-001    Urbana                                   Centro Histórico                                             DISPONIBLE                                            985
URB-002    Urbana                                   Centro Histórico                                             DISPONIBLE                                            985
RUT-004    Ruta                                     Centro Histórico                                             EN_MANTENIMIENTO                                      942
TAN-001    Tándem                                   Centro Histórico                                             DISPONIBLE                                            933
TAN-002    Tándem                                   Jalatlaco                                                    EN_RENTA                                              933
URB-003    Urbana                                   Centro Histórico                                             DISPONIBLE                                            919
URB-004    Urbana                                   El Llano                                                     DISPONIBLE                                            919
INF-001    Infantil                                 Centro Histórico                                             DISPONIBLE                                            902
URB-011    Urbana                                   El Llano                                                     EN_MANTENIMIENTO                                      885
MNT-001    Montaña                                  Centro Histórico                                             DISPONIBLE                                            872
RUT-001    Ruta                                     Centro Histórico                                             DISPONIBLE                                            828

CODIGO_INT TIPO_BICICLETA                           SUCURSAL_ACTUAL                                              ESTADO                         ULTIMA_R DIAS_SIN_REVISION
---------- ---------------------------------------- ------------------------------------------------------------ ------------------------------ -------- -----------------
MNT-005    Montaña                                  Jalatlaco                                                    DISPONIBLE                                            802
ELE-001    Eléctrica                                Centro Histórico                                             DISPONIBLE                                            679
ELE-002    Eléctrica                                El Llano                                                     DISPONIBLE                                            679
MNT-002    Montaña                                  El Llano                                                     EN_RENTA                                              674
URB-005    Urbana                                   Centro Histórico                                             RESERVADA                                             669
URB-006    Urbana                                   Centro Histórico                                             EN_RENTA                                              669
RUT-002    Ruta                                     El Llano                                                     DISPONIBLE                                            661
TAN-003    Tándem                                   El Llano                                                     DISPONIBLE                                            656
URB-007    Urbana                                   El Llano                                                     DISPONIBLE                                            646
URB-008    Urbana                                   El Llano                                                     DISPONIBLE                                            646
INF-002    Infantil                                 El Llano                                                     DISPONIBLE                                            644

CODIGO_INT TIPO_BICICLETA                           SUCURSAL_ACTUAL                                              ESTADO                         ULTIMA_R DIAS_SIN_REVISION
---------- ---------------------------------------- ------------------------------------------------------------ ------------------------------ -------- -----------------
MNT-003    Montaña                                  Jalatlaco                                                    DISPONIBLE                                            638
RUT-003    Ruta                                     Jalatlaco                                                    DISPONIBLE                                            626
MNT-004    Montaña                                  El Llano                                                     EN_REVISION                                           619
ELE-003    Eléctrica                                Centro Histórico                                             EN_RENTA                                              612
URB-009    Urbana                                   Jalatlaco                                                    DISPONIBLE                                            594
URB-010    Urbana                                   Jalatlaco                                                    RESERVADA                                             594
ELE-004    Eléctrica                                Jalatlaco                                                    DISPONIBLE                                            574
ELE-005    Eléctrica                                El Llano                                                     RESERVADA                                             309

30 filas seleccionadas. 

no se ha seleccionado ninguna fila

CASO                                       RESULTADO
----------------------------------------- ----------
Caso 1 Urbana 3h40m                              200
Caso 2 Urbana 3h10m                              150
Caso 3 Montaña 8h                                450
Caso 4 Eléctrica 2d 3h                          1860
Caso 5 Eléctrica 2d 3h Guelaguetza (+20%)       2232
Caso 6 Recargo 50 min Urbana                      75

6 filas seleccionadas. 


OBJECT_NAME                                                                                                                      OBJECT_TYPE             STATUS 
-------------------------------------------------------------------------------------------------------------------------------- ----------------------- -------
FN_CALCULAR_COSTO                                                                                                                FUNCTION                VALID  
FN_CALCULAR_RECARGO                                                                                                              FUNCTION                VALID  
FN_DENTRO_HORARIO                                                                                                                FUNCTION                VALID  
FN_ID_TARIFA_VIGENTE                                                                                                             FUNCTION                VALID  
FN_ID_TEMPORADA                                                                                                                  FUNCTION                VALID  
PKG_CONTEXTO                                                                                                                     PACKAGE                 VALID  
PKG_CONTEXTO                                                                                                                     PACKAGE BODY            VALID  
SP_ABRIR_ORDEN_MANTENIMIENTO                                                                                                     PROCEDURE               VALID  
SP_CAMBIAR_ESTADO_BICICLETA                                                                                                      PROCEDURE               VALID  
SP_CAMBIAR_TARIFA                                                                                                                PROCEDURE               VALID  
SP_CANCELAR_RESERVA                                                                                                              PROCEDURE               VALID  

OBJECT_NAME                                                                                                                      OBJECT_TYPE             STATUS 
-------------------------------------------------------------------------------------------------------------------------------- ----------------------- -------
SP_CERRAR_MANTENIMIENTO                                                                                                          PROCEDURE               VALID  
SP_CREAR_RESERVA                                                                                                                 PROCEDURE               VALID  
SP_MARCAR_NO_PRESENTADAS                                                                                                         PROCEDURE               VALID  
SP_REGISTRAR_ANTICIPO                                                                                                            PROCEDURE               VALID  
SP_REGISTRAR_CARGO_DANO                                                                                                          PROCEDURE               VALID  
SP_REGISTRAR_DEVOLUCION                                                                                                          PROCEDURE               VALID  
SP_REGISTRAR_ENTREGA                                                                                                             PROCEDURE               VALID  
TRG_BICICLETA_HISTORIAL                                                                                                          TRIGGER                 VALID  
TRG_DETALLE_REV_FALLA                                                                                                            TRIGGER                 VALID  
V_ALERTA_REVISION_PERIODICA                                                                                                      VIEW                    VALID  
V_INVENTARIO_ACTUAL                                                                                                              VIEW                    VALID  

OBJECT_NAME                                                                                                                      OBJECT_TYPE             STATUS 
-------------------------------------------------------------------------------------------------------------------------------- ----------------------- -------
V_RESUMEN_RESERVAS                                                                                                               VIEW                    VALID  

23 filas seleccionadas. 

Grant correcto.


Grant correcto.


Grant correcto.


Grant correcto.


Grant correcto.


Grant correcto.


Grant correcto.


Grant correcto.


Grant correcto.


Grant correcto.


Grant correcto.


Grant correcto.


Grant correcto.


Grant correcto.


Grant correcto.


Grant correcto.


Grant correcto.


Grant correcto.


Grant correcto.


Grant correcto.


Grant correcto.


Grant correcto.


Grant correcto.


Grant correcto.


Grant correcto.


Grant correcto.


Grant correcto.


Grant correcto.


Grant correcto.


Grant correcto.


Grant correcto.


Grant correcto.


Grant correcto.


Grant correcto.


Grant correcto.


Grant correcto.


Grant correcto.


Grant correcto.


Grant correcto.


Grant correcto.


Grant correcto.


Grant correcto.


Grant correcto.


Grant correcto.


Grant correcto.


Grant correcto.


Grant correcto.


Grant correcto.


Grant correcto.


Grant correcto.

//////////////////////////////////////
//////////////////////////////////////
Consultas 99_drop.sql
Procedimiento PL/SQL terminado correctamente.

