import React, { useState } from 'react';
import { TrendingUp } from 'lucide-react';
import { initialRevenueChartData } from '../adminData';

export function RevenueChart() {
  const [timeframe, setTimeframe] = useState('30days');
  const [hoveredPoint, setHoveredPoint] = useState(null);

  const points = [
    { x: 30, y: 155, label: 'Nov 1', val: '₹35,000' },
    { x: 105, y: 125, label: 'Nov 5', val: '₹56,000' },
    { x: 180, y: 135, label: 'Nov 10', val: '₹48,000' },
    { x: 255, y: 75, label: 'Nov 15', val: '₹92,000' },
    { x: 330, y: 95, label: 'Nov 20', val: '₹78,000' },
    { x: 405, y: 45, label: 'Nov 25', val: '₹1,15,000' },
    { x: 480, y: 22, label: 'Nov 30', val: '₹1,38,000' },
  ];

  // SVG curved path using cubic beziers
  const pathD = `M 30,155 C 65,145 75,128 105,125 C 135,122 155,140 180,135 C 215,125 225,82 255,75 C 285,68 305,102 330,95 C 360,86 375,52 405,45 C 435,38 455,25 480,22`;
  const areaD = `${pathD} L 480,175 L 30,175 Z`;

  return (
    <div className="admin-chart-card">
      <div className="admin-chart-header">
        <h3 className="admin-chart-title">
          <TrendingUp />
          Revenue Overview
        </h3>
        <select
          className="admin-chart-select"
          value={timeframe}
          onChange={(e) => setTimeframe(e.target.value)}
          aria-label="Filter Revenue Overview timeframe"
        >
          <option value="7days">Last 7 Days</option>
          <option value="30days">Last 30 Days</option>
          <option value="90days">Last 3 Months</option>
          <option value="year">This Year</option>
        </select>
      </div>

      <div className="admin-revenue-chart-wrap">
        <svg viewBox="0 0 510 195" className="admin-revenue-svg">
          <defs>
            <linearGradient id="revenueGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f43f5e" stopOpacity="0.28" />
              <stop offset="60%" stopColor="#fb7185" stopOpacity="0.10" />
              <stop offset="100%" stopColor="#ffe4e6" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Grid lines and Y labels */}
          <line x1="25" y1="20" x2="490" y2="20" stroke="#f1f3f7" strokeWidth="1" strokeDasharray="3 3" />
          <text x="2" y="24" fill="#9ca3af" fontSize="9" fontWeight="600">₹1.5L</text>

          <line x1="25" y1="70" x2="490" y2="70" stroke="#f1f3f7" strokeWidth="1" strokeDasharray="3 3" />
          <text x="2" y="74" fill="#9ca3af" fontSize="9" fontWeight="600">₹1L</text>

          <line x1="25" y1="120" x2="490" y2="120" stroke="#f1f3f7" strokeWidth="1" strokeDasharray="3 3" />
          <text x="2" y="124" fill="#9ca3af" fontSize="9" fontWeight="600">₹50K</text>

          <line x1="25" y1="170" x2="490" y2="170" stroke="#edf0f5" strokeWidth="1" />
          <text x="12" y="174" fill="#9ca3af" fontSize="9" fontWeight="600">0</text>

          {/* Fill Area Gradient */}
          <path d={areaD} fill="url(#revenueGrad)" />

          {/* Spline Path */}
          <path
            d={pathD}
            fill="none"
            stroke="#e85d88"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Data Points */}
          {points.map((pt, idx) => (
            <g key={idx} onMouseEnter={() => setHoveredPoint(pt)} onMouseLeave={() => setHoveredPoint(null)}>
              <circle
                cx={pt.x}
                cy={pt.y}
                r={hoveredPoint?.label === pt.label ? 6 : 4}
                fill="#ffffff"
                stroke="#e85d88"
                strokeWidth="2.8"
                style={{ cursor: 'pointer', transition: 'all 0.15s ease' }}
              />
              {/* X Axis Label */}
              <text
                x={pt.x}
                y="190"
                textAnchor="middle"
                fill="#8f9cae"
                fontSize="9.5"
                fontWeight="600"
              >
                {pt.label}
              </text>
            </g>
          ))}

          {/* Tooltip on hover */}
          {hoveredPoint && (
            <g transform={`translate(${hoveredPoint.x - 40}, ${hoveredPoint.y - 36})`}>
              <rect width="80" height="26" rx="6" fill="#1e293b" />
              <text x="40" y="17" fill="#ffffff" fontSize="10" fontWeight="700" textAnchor="middle">
                {hoveredPoint.val}
              </text>
            </g>
          )}
        </svg>
      </div>
    </div>
  );
}

