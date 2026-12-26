import React from 'react';
import { BarChart3 } from 'lucide-react';
import { topCategoriesRevenue } from '../adminData';

export function CategoryBars() {
  return (
    <div className="admin-chart-card">
      <div className="admin-chart-header">
        <h3 className="admin-chart-title">
          <BarChart3 />
          Top Categories by Revenue
        </h3>
      </div>

      <div className="admin-category-bars-list">
        {topCategoriesRevenue.map((cat) => (
          <div key={cat.name} className="admin-cat-bar-item">
            <span className="admin-cat-bar-name">{cat.name}</span>
            <div className="admin-cat-bar-track">
              <div
                className="admin-cat-bar-fill"
                style={{
                  width: `${cat.percentage}%`,
                  backgroundColor: cat.color,
                }}
              />
            </div>
            <span className="admin-cat-bar-amount">{cat.formatted}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

