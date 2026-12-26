import React, { useEffect, useState } from 'react';
import { NavLink, Link, useNavigate, Outlet, useLocation } from 'react-router-dom';
import {
  Heart,
  ShoppingBag,
  UserRound,
  Menu,
  X,
  Sparkles,
  MapPin,
  Phone,
  Mail,
  Home as HomeIcon,
  LayoutGrid,
  Compass,
  Instagram,
  Facebook,
  Youtube,
  Twitter,
  MessageCircle
} from 'lucide-react';
import { useStore } from '../store';
import { products, categories } from '../data/products';
import { matchesSearch, searchStages } from '../data/journey';

import { CategoryNav, nav } from './CategoryNav';

export function Layout() {
  const { state } = useStore();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const go = useNavigate();
  const location = useLocation();
  const isHome = location.pathname === '/';

  const suggestions = q.trim()
    ? products
        .filter(p => matchesSearch(p,q))
        .slice(0, 4)
    : [];

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!open) return;
    const html = document.documentElement;
    const body = document.body;
    const prevHtmlOverflow = html.style.overflow;
    const prevBodyOverflow = body.style.overflow;
    const prevHtmlOverscroll = html.style.overscrollBehavior;
    const prevBodyOverscroll = body.style.overscrollBehavior;

    html.classList.add('mobile-nav-open');
    body.classList.add('mobile-nav-open');
    html.style.overflow = 'hidden';
    body.style.overflow = 'hidden';
    html.style.overscrollBehavior = 'none';
    body.style.overscrollBehavior = 'none';

    const onKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const preventScroll = (e) => {
      if (e.target && e.target.closest && e.target.closest('.suggestions')) return;
      e.preventDefault();
    };

    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('touchmove', preventScroll, { passive: false });
    document.addEventListener('wheel', preventScroll, { passive: false });

    return () => {
      html.classList.remove('mobile-nav-open');
      body.classList.remove('mobile-nav-open');
      html.style.overflow = prevHtmlOverflow;
      body.style.overflow = prevBodyOverflow;
      html.style.overscrollBehavior = prevHtmlOverscroll;
      body.style.overscrollBehavior = prevBodyOverscroll;
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('touchmove', preventScroll);
      document.removeEventListener('wheel', preventScroll);
    };
  }, [open]);

  function search(e) {
    e.preventDefault();
    if (q.trim()) {
      go('/search?q=' + encodeURIComponent(q.trim()));
      setQ('');
      setOpen(false);
    }
  }

  return (
    <div className={`site-wrapper ${isHome ? 'home-single-screen' : ''}`}>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <div className="announcement">
        <Sparkles size={14} style={{ display: 'inline', verticalAlign: '-2px', marginRight: '6px' }} />
        Special maternity wear, baby dresses & toys. Free shipping on orders over ₹999.
        <Link to="/offers">Explore Offers</Link>
      </div>

      <header>
        <div className="header-main">
          <button
            className="mobile-menu icon-button"
            aria-label="Toggle navigation menu"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>

          <Link to="/" className="brand" aria-label="KuttyKoodu Home">
            <img
              src="/images/kuttykoodu-logo.png"
              alt="KuttyKoodu"
              className="brand-logo-img"
            />
          </Link>

          <form className="search" onSubmit={search} role="search">
            <input
              type="search"
              className="search-input"
              aria-label="Search products"
              placeholder="Search dresses, baby wear, toys..."
              autoComplete="off"
              enterKeyHint="search"
              value={q}
              onChange={e => setQ(e.target.value)}
              onKeyDown={e => {if(e.key==='Escape')setQ('');}}
            />
            {q && (
              <button
                type="button"
                className="search-clear-btn"
                aria-label="Clear search"
                onClick={() => setQ('')}
              >
                <X size={15} />
              </button>
            )}
            {q && (
              <div className="suggestions">
                {searchStages(q).map(([id,label])=><Link key={id} to={'/stage/'+id} onClick={()=>setQ('')}>Stage · {label}</Link>)}
                {categories.filter(([id,label])=>(id+' '+label).toLowerCase().includes(q.trim().toLowerCase())).slice(0,3).map(([id,label])=><Link key={id} to={'/'+id} onClick={()=>setQ('')}>Category · {label}</Link>)}
                {suggestions.map(p => (
                  <Link key={p.id} to={'/product/' + p.id} onClick={() => setQ('')}>
                    {p.name}
                  </Link>
                ))}
                <button type="submit">Search all results</button>
              </div>
            )}
          </form>

          <div className="header-actions">
            <Link to="/profile" aria-label="Account">
              <UserRound />
              <span>Account</span>
            </Link>
            <Link to="/wishlist" aria-label="Wishlist">
              <Heart />
              <span>Wishlist</span>
              {Array.isArray(state?.wishlist) && state.wishlist.length > 0 && <b>{state.wishlist.length}</b>}
            </Link>
            <Link to="/cart" aria-label="Cart">
              <ShoppingBag />
              <span>Cart</span>
              {Array.isArray(state?.cart) && state.cart.length > 0 && (
                <b>{state.cart.reduce((n, x) => n + (x?.qty || 1), 0)}</b>
              )}
            </Link>
          </div>
        </div>

        <CategoryNav open={open} onClose={() => setOpen(false)} />
      </header>
      {open && <div className="nav-backdrop" onClick={() => setOpen(false)} aria-hidden="true" />}

      <main id="main-content" tabIndex={-1}>
        <Outlet />
      </main>

      <footer>
        <div className="simple-footer-container">
          {/* Left: Copyrights & tagline */}
          <div className="simple-footer-left">
            <p className="footer-copy-text">© {new Date().getFullYear()} KuttyKoodu. All rights reserved.</p>
            <small className="footer-tagline">A curated parenting & baby haven</small>
          </div>

          {/* Center: Social Media Symbol Handles */}
          <div className="simple-footer-center">
            <div className="footer-social-symbols" aria-label="Social media links">
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noopener noreferrer"
                className="social-icon-btn"
                aria-label="Instagram"
                title="Instagram"
              >
                <Instagram size={18} />
              </a>
              <a
                href="https://facebook.com"
                target="_blank"
                rel="noopener noreferrer"
                className="social-icon-btn"
                aria-label="Facebook"
                title="Facebook"
              >
                <Facebook size={18} />
              </a>
              <a
                href="https://youtube.com"
                target="_blank"
                rel="noopener noreferrer"
                className="social-icon-btn"
                aria-label="YouTube"
                title="YouTube"
              >
                <Youtube size={18} />
              </a>
              <a
                href="https://twitter.com"
                target="_blank"
                rel="noopener noreferrer"
                className="social-icon-btn"
                aria-label="Twitter / X"
                title="Twitter / X"
              >
                <Twitter size={18} />
              </a>
              <a
                href="https://wa.me/919876543210"
                target="_blank"
                rel="noopener noreferrer"
                className="social-icon-btn"
                aria-label="WhatsApp"
                title="WhatsApp"
              >
                <MessageCircle size={18} />
              </a>
            </div>
          </div>

          {/* Right: Modern Contact & Boutique Info Card */}
          <div className="simple-footer-right">
            <div className="footer-contact-card">
              <div className="footer-contact-location">
                <span className="contact-icon-bubble">
                  <MapPin size={13} />
                </span>
                <span className="footer-address-text">
                  12, Nest Avenue, Anna Nagar, Chennai 600040
                </span>
              </div>
              <div className="footer-contact-pills">
                <a href="tel:+919876543210" className="contact-pill-btn" aria-label="Call Store">
                  <Phone size={12} />
                  <span>+91 98765 43210</span>
                </a>
                <a href="mailto:care@kuttykoodu.com" className="contact-pill-btn" aria-label="Email Store">
                  <Mail size={12} />
                  <span>care@kuttykoodu.com</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </footer>
      <nav className="bottom-nav" aria-label="Mobile navigation">
        {[
          ['/', 'Home', HomeIcon],
          ['/shop', 'Categories', LayoutGrid],
          ['/baby-profile', 'My Journey', Compass],
          ['/wishlist', 'Wishlist', Heart],
          ['/cart', 'Cart', ShoppingBag]
        ].map(([url, label, IconComponent]) => (
          <NavLink key={url} to={url} end={url === '/'}>
            <IconComponent size={20} className="bottom-nav-icon" />
            <span>{label}</span>
            {url === '/cart' && Array.isArray(state?.cart) && state.cart.length > 0 && (
              <small>{state.cart.reduce((n, x) => n + (x?.qty || 1), 0)}</small>
            )}
            {url === '/wishlist' && Array.isArray(state?.wishlist) && state.wishlist.length > 0 && (
              <small>{state.wishlist.length}</small>
            )}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
