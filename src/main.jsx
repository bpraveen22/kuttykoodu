import React, { useEffect, Component } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { Store } from './store';
import { Layout } from './components/Layout';
import { Home } from './pages/Home';
import { Shop, Product, Box } from './pages/Shop';
import { Wishlist, Cart } from './pages/Commerce';
import { Account, Auth, Registry } from './pages/Personal';
import { Help } from './pages/Help';
import { MyJourneyPage as BabyProfile } from './pages/categories/MyJourneyPage';
import { MyEssentialsPage as Essentials } from './pages/categories/MyEssentialsPage';

// Dedicated Category Page Components
import { MaternityPage } from './pages/categories/MaternityPage';
import { NewbornPage } from './pages/categories/NewbornPage';
import { BabyPage } from './pages/categories/BabyPage';
import { KidsPage } from './pages/categories/KidsPage';
import { FeedingPage } from './pages/categories/FeedingPage';
import { BathCarePage } from './pages/categories/BathCarePage';
import { ToysPage } from './pages/categories/ToysPage';
import { TravelPage } from './pages/categories/TravelPage';
import { NurseryPage } from './pages/categories/NurseryPage';
import { GiftSetsPage } from './pages/categories/GiftSetsPage';
import { HospitalPage } from './pages/categories/HospitalPage';
import { WeaningPage } from './pages/categories/WeaningPage';
import { OffersPage } from './pages/categories/OffersPage';

// Admin Portal Components
import { AdminProvider } from './admin/AdminContext';
import { AdminLayout } from './admin/AdminLayout';
import { AdminLogin } from './admin/AdminLogin';

import './styles.css';

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, errorInfo) {
    console.error('KuttyKoodu Caught Error:', error, errorInfo);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: '60px 20px', textAlign: 'center', background: '#fff0f5', minHeight: '60vh' }}>
          <h2 style={{ color: '#e85d88', marginBottom: '14px' }}>Something went gently off track</h2>
          <p style={{ color: '#634352', marginBottom: '24px' }}>
            {this.state.error?.message || 'We ran into a little hiccup loading this page.'}
          </p>
          <button
            onClick={() => { this.setState({ hasError: false }); window.location.href = '/'; }}
            style={{
              background: '#e85d88',
              color: 'white',
              border: 0,
              padding: '12px 24px',
              borderRadius: '25px',
              fontWeight: 'bold',
              cursor: 'pointer'
            }}
          >
            Return to Nest Home
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    try {
      window.scrollTo(0, 0);
    } catch {}
  }, [pathname]);
  return null;
}

function App() {
  return (
    <Store>
      <AdminProvider>
        <BrowserRouter>
          <ScrollToTop />
          <ErrorBoundary>
            <Routes>
              {/* Admin Portal Routes */}
              <Route path="/admin/login" element={<AdminLogin />} />
              <Route path="/admin" element={<AdminLayout />} />
              <Route path="/admin/:tab" element={<AdminLayout />} />

              {/* Customer Facing Store Routes */}
              <Route element={<Layout />}>
                <Route index element={<Home />} />

                {/* General Shop, Search & Stage */}
                <Route path="shop" element={<Shop />} />
                <Route path="search" element={<Shop />} />
                <Route path="stage/:stage" element={<Shop />} />

                {/* Dedicated Category Pages */}
                <Route path="maternity" element={<MaternityPage />} />
                <Route path="newborn" element={<NewbornPage />} />
                <Route path="baby" element={<BabyPage />} />
                <Route path="kids" element={<KidsPage />} />
                <Route path="feeding" element={<FeedingPage />} />
                <Route path="bath-care" element={<BathCarePage />} />
                <Route path="toys" element={<ToysPage />} />
                <Route path="travel" element={<TravelPage />} />
                <Route path="nursery" element={<NurseryPage />} />
                <Route path="gift-sets" element={<GiftSetsPage />} />
                <Route path="hospital" element={<HospitalPage />} />
                <Route path="weaning" element={<WeaningPage />} />
                <Route path="offers" element={<OffersPage />} />

                {/* Product & Box Details */}
                <Route path="product/:id" element={<Product />} />
                <Route path="box/:id" element={<Box />} />

                {/* Commerce Pages */}
                <Route path="wishlist" element={<Wishlist />} />
                <Route path="cart" element={<Cart />} />
                <Route path="checkout" element={<Cart checkout />} />

                {/* Personal / Account */}
                <Route path="baby-profile" element={<BabyProfile />} />
                <Route path="my-journey" element={<BabyProfile />} />
                <Route path="profile" element={<Account />} />
                <Route path="essentials" element={<Essentials />} />
                <Route path="registry" element={<Registry />} />
                <Route path="login" element={<Auth />} />
                <Route path="signup" element={<Auth signup />} />

                {/* Help & 404 */}
                <Route path="help/:slug" element={<Help />} />
                <Route path="*" element={<Help />} />
              </Route>
            </Routes>
           </ErrorBoundary>
        </BrowserRouter>
      </AdminProvider>
    </Store>
  );
} 

createRoot(document.getElementById('root')).render(<App />);

