import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  Home,
  Heart,
  Baby,
  Shirt,
  Blocks,
  LayoutGrid,
  Sparkles,
  ChevronRight,
  UserRound,
  Compass
} from 'lucide-react';

export const nav = [
  ['/', 'Home'],
  ['/maternity', 'Maternity Wear'],
  ['/baby', 'Baby Dresses'],
  ['/kids', 'Kids Wear'],
  ['/toys', 'Toys & Play'],
  ['/shop', 'All Products'],
  ['/offers', 'Special Offers']
];

const categoryLinks = [
  { to: '/', label: 'Home', Icon: Home, end: true },
  { to: '/maternity', label: 'Maternity Wear', Icon: Heart },
  { to: '/baby', label: 'Baby Dresses', Icon: Baby },
  { to: '/kids', label: 'Kids Wear', Icon: Shirt },
  { to: '/toys', label: 'Toys', Icon: Blocks },
  { to: '/shop', label: 'All Collection', Icon: LayoutGrid }
];

export function CategoryNav({ open = false, onClose = () => {} }) {
  return (
    <nav className={open ? 'navigation open' : 'navigation'} aria-label="Main shopping navigation">
      <div className="mobile-nav-heading">Browse Categories</div>

      <div className="nav-links-group">
        {categoryLinks.map(({ to, label, Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) => (isActive ? 'active' : '')}
            onClick={onClose}
          >
            <span className="nav-link-icon" aria-hidden="true">
              <Icon size={16} />
            </span>
            <span className="nav-link-label">{label}</span>
          </NavLink>
        ))}

        <NavLink
          to="/offers"
          className={({ isActive }) => `nav-pill ${isActive ? 'active' : ''}`}
          onClick={onClose}
        >
          <span className="nav-link-icon" aria-hidden="true">
            <Sparkles size={16} />
          </span>
          <span className="nav-link-label">Offers</span>
          <ChevronRight size={16} className="nav-link-chevron" aria-hidden="true" />
        </NavLink>
      </div>

      <div className="mobile-nav-quick" aria-label="Quick account links">
        <NavLink to="/profile" onClick={onClose}>
          <UserRound size={16} aria-hidden="true" />
          <span>Account</span>
        </NavLink>
        <NavLink to="/wishlist" onClick={onClose}>
          <Heart size={16} aria-hidden="true" />
          <span>Wishlist</span>
        </NavLink>
        <NavLink to="/baby-profile" onClick={onClose}>
          <Compass size={16} aria-hidden="true" />
          <span>My Journey</span>
        </NavLink>
      </div>
    </nav>
  );
}
