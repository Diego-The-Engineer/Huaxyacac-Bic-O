import { Route, Routes } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import ProtectedRoute from './auth/ProtectedRoute.jsx';
import Home from './pages/Home.jsx';
import Catalogo from './pages/Catalogo.jsx';
import Sucursales from './pages/Sucursales.jsx';
import Login from './pages/Login.jsx';
import { NotFound, Prohibido } from './pages/NotFound.jsx';
import Politicas from './pages/Politicas.jsx';
import Registro from './pages/Registro.jsx';
import Perfil from './pages/Perfil.jsx';
import Reservar from './pages/Reservar.jsx';
import PagoSimulado from './pages/PagoSimulado.jsx';
import MisReservas from './pages/MisReservas.jsx';
import Mostrador from './pages/Mostrador.jsx';
import Taller from './pages/Taller.jsx';
import Admin from './pages/Admin.jsx';
import Reportes from './pages/Reportes.jsx';

const CLIENTE = ['CLIENTE'];
const PERSONAL = ['EMPLEADO', 'ADMINISTRADOR'];
const ADMIN = ['ADMINISTRADOR'];
const TODOS = ['CLIENTE', 'EMPLEADO', 'ADMINISTRADOR'];

// Rutas protegidas por rol (el backend TAMBIÉN las protege: esta capa es solo de experiencia de usuario).
const protegida = (roles, el) => <ProtectedRoute roles={roles}>{el}</ProtectedRoute>;

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="catalogo" element={<Catalogo />} />
        <Route path="sucursales" element={<Sucursales />} />
        <Route path="politicas" element={<Politicas />} />
        <Route path="login" element={<Login />} />
        <Route path="registro" element={<Registro />} />

        <Route path="perfil" element={protegida(TODOS, <Perfil />)} />
        <Route path="reservar" element={protegida(CLIENTE, <Reservar />)} />
        <Route path="pago/:folio" element={protegida(CLIENTE, <PagoSimulado />)} />
        <Route path="mis-reservas" element={protegida(CLIENTE, <MisReservas />)} />

        <Route path="mostrador" element={protegida(PERSONAL, <Mostrador />)} />
        <Route path="taller" element={protegida(PERSONAL, <Taller />)} />
        <Route path="admin" element={protegida(ADMIN, <Admin />)} />
        <Route path="reportes" element={protegida(ADMIN, <Reportes />)} />

        <Route path="prohibido" element={<Prohibido />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
