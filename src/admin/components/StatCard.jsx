import React from 'react';
import { ArrowUpRight, ArrowDownRight } from 'lucide-react';

export function StatCard({ title, value, trend, isPositive = true, color = 'pink', icon: Icon }) {
  return (
    <div className="admin-stat-card">
      <div className={`admin-stat-icon-wrap ${color}`}>
        <Icon size={26} strokeWidth={2.2} />
      </div>
      <div className="admin-stat-body">
        <span className="admin-stat-label">{title}</span>
        <span className="admin-stat-value">{value}</span>
        <span className={`admin-stat-trend ${isPositive ? 'positive' : 'negative'}`}>
          {isPositive ? <ArrowUpRight size={14} strokeWidth={2.5} /> : <ArrowDownRight size={14} strokeWidth={2.5} />}
          {trend}
        </span>
      </div>
    </div>
  );
}

