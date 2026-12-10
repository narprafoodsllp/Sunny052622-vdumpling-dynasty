import OrderPage from './OrderPage.jsx';
import StatusPage from './StatusPage.jsx';
import StaffApp from './StaffApp.jsx';

export default function App() {
  const path = window.location.pathname;
  if (path.startsWith('/status')) return <StatusPage />;
  if (/^\/(staff|kitchen|rider|admin)/.test(path)) return <StaffApp />;
  return <OrderPage />;
}
