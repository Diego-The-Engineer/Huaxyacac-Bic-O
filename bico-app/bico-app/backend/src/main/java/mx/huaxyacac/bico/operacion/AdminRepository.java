package mx.huaxyacac.bico.operacion;

import java.sql.CallableStatement;
import java.sql.Date;
import java.sql.PreparedStatement;
import java.sql.Timestamp;
import java.sql.Types;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import mx.huaxyacac.bico.common.ApiException;
import mx.huaxyacac.bico.operacion.AdminDtos.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;

@Repository
public class AdminRepository {

    private final JdbcTemplate jdbc;

    public AdminRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }


    public List<CatalogoItemDto> listarEstadosBicicleta() {
        String sql = "SELECT id_estado_bicicleta, nombre FROM estado_bicicleta ORDER BY id_estado_bicicleta";
        return jdbc.query(sql, (rs, i) -> new CatalogoItemDto(
                rs.getLong("id_estado_bicicleta"),
                rs.getString("nombre")
        ));
    }

    public List<CatalogoItemDto> listarRegiones() {
        String sql = "SELECT id_region, nombre FROM region ORDER BY id_region";
        return jdbc.query(sql, (rs, i) -> new CatalogoItemDto(
                rs.getLong("id_region"),
                rs.getString("nombre")
        ));
    }

    // ==================== 16a: BICICLETAS ====================

    public List<BicicletaAdminDto> listarBicicletas() {
        String sql = """
                SELECT b.id_bicicleta, b.codigo_interno, b.numero_serie,
                       b.id_tipo_bicicleta, t.nombre AS tipo_nombre, t.es_electrica,
                       b.id_sucursal_actual, s.nombre AS sucursal_nombre,
                       b.id_estado_bicicleta, e.nombre AS estado_nombre,
                       b.marca, b.modelo, b.rodada, b.talla_cuadro, b.color,
                       b.anio, b.fecha_adquisicion, b.costo_adquisicion, b.fotografia,
                       be.autonomia_km, be.capacidad_bateria_wh
                  FROM bicicleta b
                  JOIN tipo_bicicleta t ON t.id_tipo_bicicleta = b.id_tipo_bicicleta
                  JOIN sucursal s ON s.id_sucursal = b.id_sucursal_actual
                  JOIN estado_bicicleta e ON e.id_estado_bicicleta = b.id_estado_bicicleta
                  LEFT JOIN bicicleta_electrica be ON be.id_bicicleta = b.id_bicicleta
                 ORDER BY b.id_bicicleta DESC
                """;
        return jdbc.query(sql, (rs, i) -> new BicicletaAdminDto(
                rs.getLong("id_bicicleta"),
                rs.getString("codigo_interno"),
                rs.getString("numero_serie"),
                rs.getLong("id_tipo_bicicleta"),
                rs.getString("tipo_nombre"),
                "S".equals(rs.getString("es_electrica")),
                rs.getLong("id_sucursal_actual"),
                rs.getString("sucursal_nombre"),
                rs.getLong("id_estado_bicicleta"),
                rs.getString("estado_nombre"),
                rs.getString("marca"),
                rs.getString("modelo"),
                rs.getString("rodada"),
                rs.getString("talla_cuadro"),
                rs.getString("color"),
                rs.getObject("anio", Integer.class),
                toLocalDate(rs.getTimestamp("fecha_adquisicion")),
                rs.getBigDecimal("costo_adquisicion"),
                rs.getString("fotografia"),
                rs.getObject("autonomia_km", Integer.class),
                rs.getObject("capacidad_bateria_wh", Integer.class)
        ));
    }

    public boolean tipoEsElectrica(Long idTipoBicicleta) {
        String val = jdbc.queryForObject(
                "SELECT es_electrica FROM tipo_bicicleta WHERE id_tipo_bicicleta = ?",
                String.class,
                idTipoBicicleta
        );
        return "S".equalsIgnoreCase(val);
    }

    public Long obtenerIdEstadoDisponible() {
        return jdbc.queryForObject(
                "SELECT id_estado_bicicleta FROM estado_bicicleta WHERE UPPER(nombre) = 'DISPONIBLE' AND ROWNUM = 1",
                Long.class
        );
    }

    public Long insertarBicicleta(GuardarBicicletaRequest req, Long idEstado) {
        String sql = """
                INSERT INTO bicicleta (
                    codigo_interno, numero_serie, id_tipo_bicicleta, id_sucursal_actual,
                    id_estado_bicicleta, marca, modelo, rodada, talla_cuadro, color,
                    anio, fecha_adquisicion, costo_adquisicion, fotografia
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """;
        KeyHolder kh = new GeneratedKeyHolder();
        jdbc.update(con -> {
            PreparedStatement ps = con.prepareStatement(sql, new String[]{"id_bicicleta"});
            ps.setString(1, req.codigoInterno().trim().toUpperCase());
            ps.setString(2, req.numeroSerie().trim());
            ps.setLong(3, req.idTipoBicicleta());
            ps.setLong(4, req.idSucursalActual());
            ps.setLong(5, idEstado);
            ps.setString(6, req.marca().trim());
            ps.setString(7, req.modelo().trim());
            ps.setString(8, req.rodada().trim());
            ps.setString(9, req.tallaCuadro().trim());
            ps.setString(10, req.color().trim());
            ps.setInt(11, req.anio());
            ps.setDate(12, Date.valueOf(req.fechaAdquisicion()));
            ps.setBigDecimal(13, req.costoAdquisicion());
            ps.setString(14, blankToNull(req.fotografia()));
            return ps;
        }, kh);
        Number key = kh.getKey();
        return key != null ? key.longValue() : null;
    }

    public void actualizarBicicleta(Long idBicicleta, GuardarBicicletaRequest req) {
        String sql = """
                UPDATE bicicleta
                   SET codigo_interno = ?,
                       numero_serie = ?,
                       id_tipo_bicicleta = ?,
                       id_sucursal_actual = ?,
                       marca = ?,
                       modelo = ?,
                       rodada = ?,
                       talla_cuadro = ?,
                       color = ?,
                       anio = ?,
                       fecha_adquisicion = ?,
                       costo_adquisicion = ?,
                       fotografia = ?
                 WHERE id_bicicleta = ?
                """;
        jdbc.update(sql,
                req.codigoInterno().trim().toUpperCase(),
                req.numeroSerie().trim(),
                req.idTipoBicicleta(),
                req.idSucursalActual(),
                req.marca().trim(),
                req.modelo().trim(),
                req.rodada().trim(),
                req.tallaCuadro().trim(),
                req.color().trim(),
                req.anio(),
                Date.valueOf(req.fechaAdquisicion()),
                req.costoAdquisicion(),
                blankToNull(req.fotografia()),
                idBicicleta
        );
    }

    public void guardarDatosElectrica(Long idBicicleta, Integer autonomiaKm, Integer capacidadBateriaWh) {
        String sql = """
                MERGE INTO bicicleta_electrica dst
                USING (SELECT ? AS id_bicicleta, ? AS autonomia_km, ? AS capacidad_bateria_wh FROM dual) src
                   ON (dst.id_bicicleta = src.id_bicicleta)
                 WHEN MATCHED THEN
                   UPDATE SET dst.autonomia_km = src.autonomia_km,
                              dst.capacidad_bateria_wh = src.capacidad_bateria_wh
                 WHEN NOT MATCHED THEN
                   INSERT (id_bicicleta, autonomia_km, capacidad_bateria_wh)
                   VALUES (src.id_bicicleta, src.autonomia_km, src.capacidad_bateria_wh)
                """;
        jdbc.update(sql, idBicicleta, autonomiaKm, capacidadBateriaWh);
    }

    public void eliminarDatosElectrica(Long idBicicleta) {
        jdbc.update("DELETE FROM bicicleta_electrica WHERE id_bicicleta = ?", idBicicleta);
    }

    public void llamarSpCambiarEstadoBicicleta(Long idBicicleta, Long idEstadoNuevo, Long idUsuario, String motivo) {
        jdbc.execute((java.sql.Connection con) -> {
            try (CallableStatement cs = con.prepareCall("{call sp_cambiar_estado_bicicleta(?, ?, ?, ?)}")) {
                cs.setLong(1, idBicicleta);
                cs.setLong(2, idEstadoNuevo);
                cs.setLong(3, idUsuario);
                cs.setString(4, motivo.trim());
                cs.execute();
                return null;
            }
        });
    }

    // ==================== 16b: TARIFAS ====================

    public List<TarifaHistorialDto> listarTarifas() {
        String sql = """
                SELECT f.id_tarifa, f.id_tipo_bicicleta, t.nombre AS tipo_nombre,
                       f.precio_hora, f.precio_dia, f.vigente_desde, f.vigente_hasta
                  FROM tarifa f
                  JOIN tipo_bicicleta t ON t.id_tipo_bicicleta = f.id_tipo_bicicleta
                 ORDER BY t.id_tipo_bicicleta, f.vigente_desde DESC, f.id_tarifa DESC
                """;
        return jdbc.query(sql, (rs, i) -> {
            LocalDate hasta = toLocalDate(rs.getTimestamp("vigente_hasta"));
            return new TarifaHistorialDto(
                    rs.getLong("id_tarifa"),
                    rs.getLong("id_tipo_bicicleta"),
                    rs.getString("tipo_nombre"),
                    rs.getBigDecimal("precio_hora"),
                    rs.getBigDecimal("precio_dia"),
                    toLocalDate(rs.getTimestamp("vigente_desde")),
                    hasta,
                    hasta == null
            );
        });
    }

    public Long llamarSpCambiarTarifa(CambiarTarifaRequest req) {
        return jdbc.execute((java.sql.Connection con) -> {
            try (CallableStatement cs = con.prepareCall("{call sp_cambiar_tarifa(?, ?, ?, ?, ?)}")) {
                cs.setLong(1, req.idTipoBicicleta());
                cs.setBigDecimal(2, req.precioHora());
                cs.setBigDecimal(3, req.precioDia());
                cs.setDate(4, Date.valueOf(req.vigenteDesde()));
                cs.registerOutParameter(5, Types.NUMERIC);
                cs.execute();
                long id = cs.getLong(5);
                return cs.wasNull() ? null : id;
            }
        });
    }

    // ==================== 16c: TEMPORADAS, TIPOS, SUCURSALES ====================

    public List<TemporadaAdminDto> listarTemporadas() {
        String sql = """
                SELECT id_temporada, nombre, fecha_inicio, fecha_fin, porcentaje_incremento
                  FROM temporada
                 ORDER BY fecha_inicio DESC
                """;
        return jdbc.query(sql, (rs, i) -> new TemporadaAdminDto(
                rs.getLong("id_temporada"),
                rs.getString("nombre"),
                toLocalDate(rs.getTimestamp("fecha_inicio")),
                toLocalDate(rs.getTimestamp("fecha_fin")),
                rs.getBigDecimal("porcentaje_incremento")
        ));
    }

    public void crearTemporada(GuardarTemporadaRequest req) {
        jdbc.update(
                "INSERT INTO temporada (nombre, fecha_inicio, fecha_fin, porcentaje_incremento) VALUES (?, ?, ?, ?)",
                req.nombre().trim(),
                Date.valueOf(req.fechaInicio()),
                Date.valueOf(req.fechaFin()),
                req.porcentajeIncremento()
        );
    }

    public void actualizarTemporada(Long id, GuardarTemporadaRequest req) {
        jdbc.update(
                "UPDATE temporada SET nombre = ?, fecha_inicio = ?, fecha_fin = ?, porcentaje_incremento = ? WHERE id_temporada = ?",
                req.nombre().trim(),
                Date.valueOf(req.fechaInicio()),
                Date.valueOf(req.fechaFin()),
                req.porcentajeIncremento(),
                id
        );
    }

    public void eliminarTemporada(Long id) {
        jdbc.update("DELETE FROM temporada WHERE id_temporada = ?", id);
    }

    public List<TipoBicicletaAdminDto> listarTiposBicicleta() {
        String sql = """
                SELECT id_tipo_bicicleta, nombre, descripcion, deposito_garantia,
                       edad_recomendada, estatura_recomendada_cm, es_electrica
                  FROM tipo_bicicleta
                 ORDER BY id_tipo_bicicleta
                """;
        return jdbc.query(sql, (rs, i) -> new TipoBicicletaAdminDto(
                rs.getLong("id_tipo_bicicleta"),
                rs.getString("nombre"),
                rs.getString("descripcion"),
                rs.getBigDecimal("deposito_garantia"),
                rs.getObject("edad_recomendada", Integer.class),
                rs.getObject("estatura_recomendada_cm", Integer.class),
                "S".equals(rs.getString("es_electrica"))
        ));
    }

    public void crearTipoBicicleta(GuardarTipoBicicletaRequest req) {
        String sql = """
                INSERT INTO tipo_bicicleta (
                    nombre, descripcion, deposito_garantia, edad_recomendada,
                    estatura_recomendada_cm, es_electrica
                ) VALUES (?, ?, ?, ?, ?, ?)
                """;
        jdbc.update(sql,
                req.nombre().trim(),
                blankToNull(req.descripcion()),
                req.depositoGarantia(),
                req.edadRecomendada(),
                req.estaturaRecomendadaCm(),
                req.esElectrica() ? "S" : "N"
        );
    }

    public void actualizarTipoBicicleta(Long id, GuardarTipoBicicletaRequest req) {
        String sql = """
                UPDATE tipo_bicicleta
                   SET nombre = ?,
                       descripcion = ?,
                       deposito_garantia = ?,
                       edad_recomendada = ?,
                       estatura_recomendada_cm = ?,
                       es_electrica = ?
                 WHERE id_tipo_bicicleta = ?
                """;
        jdbc.update(sql,
                req.nombre().trim(),
                blankToNull(req.descripcion()),
                req.depositoGarantia(),
                req.edadRecomendada(),
                req.estaturaRecomendadaCm(),
                req.esElectrica() ? "S" : "N",
                id
        );
    }

    public List<SucursalAdminDto> listarSucursales() {
        String sql = """
                SELECT s.id_sucursal, s.nombre, s.direccion, s.colonia, s.telefono,
                       s.latitud, s.longitud, s.estado, s.id_region, r.nombre AS region_nombre
                  FROM sucursal s
                  JOIN region r ON r.id_region = s.id_region
                 ORDER BY s.id_sucursal
                """;
        return jdbc.query(sql, (rs, i) -> new SucursalAdminDto(
                rs.getLong("id_sucursal"),
                rs.getString("nombre"),
                rs.getString("direccion"),
                rs.getString("colonia"),
                rs.getString("telefono"),
                rs.getBigDecimal("latitud"),
                rs.getBigDecimal("longitud"),
                rs.getString("estado"),
                rs.getLong("id_region"),
                rs.getString("region_nombre")
        ));
    }

    public void crearSucursal(GuardarSucursalRequest req) {
        String sql = """
                INSERT INTO sucursal (nombre, direccion, colonia, telefono, latitud, longitud, estado, id_region)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """;
        jdbc.update(sql,
                req.nombre().trim(),
                req.direccion().trim(),
                req.colonia().trim(),
                req.telefono().trim(),
                req.latitud(),
                req.longitud(),
                req.estado().trim().toUpperCase(),
                req.idRegion()
        );
    }

    public void actualizarSucursal(Long id, GuardarSucursalRequest req) {
        String sql = """
                UPDATE sucursal
                   SET nombre = ?,
                       direccion = ?,
                       colonia = ?,
                       telefono = ?,
                       latitud = ?,
                       longitud = ?,
                       estado = ?,
                       id_region = ?
                 WHERE id_sucursal = ?
                """;
        jdbc.update(sql,
                req.nombre().trim(),
                req.direccion().trim(),
                req.colonia().trim(),
                req.telefono().trim(),
                req.latitud(),
                req.longitud(),
                req.estado().trim().toUpperCase(),
                req.idRegion(),
                id
        );
    }

    public List<HorarioDto> listarHorariosSucursal(Long idSucursal) {
        String sql = """
                SELECT id_horario, id_sucursal, dia_semana, hora_apertura, hora_cierre
                  FROM horario
                 WHERE id_sucursal = ?
                 ORDER BY dia_semana
                """;
        return jdbc.query(sql, (rs, i) -> new HorarioDto(
                rs.getLong("id_horario"),
                rs.getLong("id_sucursal"),
                rs.getInt("dia_semana"),
                rs.getString("hora_apertura"),
                rs.getString("hora_cierre")
        ), idSucursal);
    }

    public void guardarHorario(Long idSucursal, GuardarHorarioRequest req) {
        String sql = """
                MERGE INTO horario dst
                USING (SELECT ? AS id_sucursal, ? AS dia_semana, ? AS hora_apertura, ? AS hora_cierre FROM dual) src
                   ON (dst.id_sucursal = src.id_sucursal AND dst.dia_semana = src.dia_semana)
                 WHEN MATCHED THEN
                   UPDATE SET dst.hora_apertura = src.hora_apertura,
                              dst.hora_cierre = src.hora_cierre
                 WHEN NOT MATCHED THEN
                   INSERT (id_sucursal, dia_semana, hora_apertura, hora_cierre)
                   VALUES (src.id_sucursal, src.dia_semana, src.hora_apertura, src.hora_cierre)
                """;
        jdbc.update(sql, idSucursal, req.diaSemana(), req.horaApertura(), req.horaCierre());
    }

    public void eliminarHorario(Long idHorario) {
        jdbc.update("DELETE FROM horario WHERE id_horario = ?", idHorario);
    }

    // ==================== 16d: USUARIOS Y EMPLEADOS ====================

    public List<UsuarioAdminDto> listarUsuarios() {
        String sql = """
                SELECT u.id_usuario, u.nombres, u.apellidos, u.correo, u.telefono,
                       r.nombre AS rol, u.estado_cuenta, u.fecha_alta,
                       e.id_sucursal, s.nombre AS sucursal_nombre
                  FROM usuario u
                  JOIN rol r ON r.id_rol = u.id_rol
                  LEFT JOIN empleado e ON e.id_usuario = u.id_usuario
                  LEFT JOIN sucursal s ON s.id_sucursal = e.id_sucursal
                 ORDER BY u.id_usuario DESC
                """;
        return jdbc.query(sql, (rs, i) -> new UsuarioAdminDto(
                rs.getLong("id_usuario"),
                rs.getString("nombres"),
                rs.getString("apellidos"),
                rs.getString("correo"),
                rs.getString("telefono"),
                rs.getString("rol"),
                rs.getString("estado_cuenta"),
                toLocalDateTime(rs.getTimestamp("fecha_alta")),
                rs.getObject("id_sucursal", Long.class),
                rs.getString("sucursal_nombre")
        ));
    }

    public boolean existeCorreo(String correo) {
        Integer count = jdbc.queryForObject(
                "SELECT COUNT(*) FROM usuario WHERE LOWER(correo) = LOWER(?)",
                Integer.class,
                correo.trim()
        );
        return count != null && count > 0;
    }

    public Long obtenerIdRolEmpleado() {
        return jdbc.queryForObject(
                "SELECT id_rol FROM rol WHERE UPPER(nombre) = 'EMPLEADO' AND ROWNUM = 1",
                Long.class
        );
    }

    public void crearEmpleado(CrearEmpleadoRequest req, String hash, Long idRolEmpleado) {
        String sqlUsuario = """
                INSERT INTO usuario (nombres, apellidos, correo, telefono, password_hash, id_rol, estado_cuenta)
                VALUES (?, ?, ?, ?, ?, ?, 'ACTIVA')
                """;
        KeyHolder kh = new GeneratedKeyHolder();
        jdbc.update(con -> {
            PreparedStatement ps = con.prepareStatement(sqlUsuario, new String[]{"id_usuario"});
            ps.setString(1, req.nombres().trim());
            ps.setString(2, req.apellidos().trim());
            ps.setString(3, req.correo().trim().toLowerCase());
            ps.setString(4, req.telefono().trim());
            ps.setString(5, hash);
            ps.setLong(6, idRolEmpleado);
            return ps;
        }, kh);

        Number key = kh.getKey();
        if (key == null) {
            throw ApiException.reglaNegocio("No se pudo obtener el identificador del nuevo empleado.");
        }
        jdbc.update(
                "INSERT INTO empleado (id_usuario, id_sucursal) VALUES (?, ?)",
                key.longValue(),
                req.idSucursal()
        );
    }

    public void actualizarEstadoCuenta(Long idUsuario, String estadoCuenta) {
        jdbc.update("UPDATE usuario SET estado_cuenta = ? WHERE id_usuario = ?", estadoCuenta, idUsuario);
    }



    private LocalDate toLocalDate(Timestamp ts) {
        return ts == null ? null : ts.toLocalDateTime().toLocalDate();
    }

    private LocalDateTime toLocalDateTime(Timestamp ts) {
        return ts == null ? null : ts.toLocalDateTime();
    }

    private String blankToNull(String value) {
        return (value == null || value.trim().isEmpty()) ? null : value.trim();
    }
}