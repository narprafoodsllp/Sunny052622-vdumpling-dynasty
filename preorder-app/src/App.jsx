import OrderPage from './OrderPage.jsx';
import StatusPage from './StatusPage.jsx';
import KitchenPage from './KitchenPage.jsx';

export default function App() {
  const path = window.location.pathname;
  if (path.startsWith('/status')) return <StatusPage />;
  if (path.startsWith('/kitchen')) return <KitchenPage />;
  return <OrderPage />;
}
