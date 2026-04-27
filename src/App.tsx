import { Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import ClientesLista from './pages/ClientesLista';
import ClienteForm from './pages/ClienteForm';
import ClienteDetalle from './pages/ClienteDetalle';
import OportunidadesLista from './pages/OportunidadesLista';
import OportunidadForm from './pages/OportunidadForm';
import OportunidadDetalle from './pages/OportunidadDetalle';
import SalonesLista from './pages/SalonesLista';
import ItemsLista from './pages/ItemsLista';
import UsuariosLista from './pages/UsuariosLista';
import Configuracion from './pages/Configuracion';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<Dashboard />} />

        <Route path="clientes" element={<ClientesLista />} />
        <Route path="clientes/nuevo" element={<ClienteForm />} />
        <Route path="clientes/:id" element={<ClienteDetalle />} />
        <Route path="clientes/:id/editar" element={<ClienteForm />} />

        <Route path="oportunidades" element={<OportunidadesLista />} />
        <Route path="oportunidades/nueva" element={<OportunidadForm />} />
        <Route path="oportunidades/:id" element={<OportunidadDetalle />} />
        <Route path="oportunidades/:id/editar" element={<OportunidadForm />} />

        <Route path="salones" element={<SalonesLista />} />
        <Route path="items" element={<ItemsLista />} />
        <Route path="usuarios" element={<UsuariosLista />} />
        <Route path="configuracion" element={<Configuracion />} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
