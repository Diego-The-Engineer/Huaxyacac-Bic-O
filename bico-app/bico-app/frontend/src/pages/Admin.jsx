import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import PageHeader from '../components/PageHeader.jsx';
import AdminBicicletas from '../components/admin/AdminBicicletas.jsx';
import AdminTarifas from '../components/admin/AdminTarifas.jsx';
import AdminCatalogos from '../components/admin/AdminCatalogos.jsx';
import AdminUsuarios from '../components/admin/AdminUsuarios.jsx';
import AdminRegiones from '../components/admin/AdminRegiones.jsx';
import { api } from '../api/endpoints.js';

const PESTAÑAS = [
  { id: 'bicicletas', etiqueta: '16a · Bicicletas' },
  { id: 'tarifas', etiqueta: '16b · Tarifas (RN-17)' },
  { id: 'catalogos', etiqueta: '16c · Temporadas, Tipos y Sucursales' },
  { id: 'usuarios', etiqueta: '16d · Usuarios y Empleados' },
  { id: 'regiones', etiqueta: '16e · Regiones' },
];

export default function Admin() {
  const [tab, setTab] = useState('bicicletas');

  const tiposQuery = useQuery({ queryKey: ['admin-tipos'], queryFn: api.adminTipos });
  const sucursalesQuery = useQuery({ queryKey: ['admin-sucursales'], queryFn: api.adminSucursales });
  const catalogosQuery = useQuery({ queryKey: ['admin-catalogos'], queryFn: api.adminCatalogos });

  const tipos = tiposQuery.data || [];
  const sucursales = sucursalesQuery.data || [];
  const estadosBicicleta = catalogosQuery.data?.estadosBicicleta || [];
  const regiones = catalogosQuery.data?.regiones || [];

  return (
    <>
      <style>{`
        .admin-panel label {
          display: block;
          margin-bottom: 0.4rem;
          font-weight: 600;
          font-size: 0.9rem;
        }
        .admin-panel input:not([type="checkbox"]),
        .admin-panel select {
          display: block;
          width: 100%;
          box-sizing: border-box;
        }
        .admin-panel .table {
          width: 100%;
          border-collapse: separate;
          border-spacing: 0;
        }
        .admin-panel .table th {
          text-align: left;
          padding: 0.9rem 1.1rem;
          background-color: #faf6f0;
          border-bottom: 2px solid #d6c7b2;
          white-space: nowrap;
          font-size: 0.9rem;
        }
        .admin-panel .table td {
          padding: 0.95rem 1.1rem;
          border-bottom: 1px solid #eadfce;
          vertical-align: middle;
          line-height: 1.45;
        }
        .admin-panel .table tbody tr:hover {
          background-color: #fcf9f4;
        }
      `}</style>

      <PageHeader
        titulo="Panel de administración"
        subtitulo="Gestión de flotilla, historial de tarifas, temporadas, sucursales, regiones y cuentas."
      />

      <div className="container admin-panel" style={{ maxWidth: '1200px', margin: '0 auto 3rem' }}>
        <div
          style={{
            display: 'flex',
            gap: '0.6rem',
            flexWrap: 'wrap',
            marginBottom: '1.75rem',
            borderBottom: '2px solid #e2d6c5',
            paddingBottom: '0.85rem',
          }}
        >
          {PESTAÑAS.map((p) => (
            <button
              key={p.id}
              type="button"
              className={tab === p.id ? 'btn btn-primary' : 'btn'}
              onClick={() => setTab(p.id)}
            >
              {p.etiqueta}
            </button>
          ))}
        </div>

        {tab === 'bicicletas' && (
          <AdminBicicletas tipos={tipos} sucursales={sucursales} estados={estadosBicicleta} />
        )}
        {tab === 'tarifas' && <AdminTarifas tipos={tipos} />}
        {tab === 'catalogos' && <AdminCatalogos regiones={regiones} />}
        {tab === 'usuarios' && <AdminUsuarios sucursales={sucursales} />}
        {tab === 'regiones' && <AdminRegiones />}
      </div>
    </>
  );
}