import OrderPage from './OrderPage.jsx';
import StatusPage from './StatusPage.jsx';
import KitchenPage from './KitchenPage.jsx';
import RiderPage from './RiderPage.jsx';

export default function App() {
  const path = window.location.pathname;
  if (path.startsWith('/status')) return <StatusPage />;
  if (path.startsWith('/kitchen')) return <KitchenPage />;
  if (path.startsWith('/rider')) return <RiderPage />;
  return <OrderPage />;
}
