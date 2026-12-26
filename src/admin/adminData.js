// Admin mock and state baseline data matching KuttyKoodu design

export const initialAdminStats = {
  totalOrders: {
    value: '1,248',
    trend: '+12% vs last month',
    isPositive: true,
  },
  totalRevenue: {
    value: '₹4,58,320',
    trend: '+18% vs last month',
    isPositive: true,
  },
  productsSold: {
    value: '892',
    trend: '+10% vs last month',
    isPositive: true,
  },
  totalCustomers: {
    value: '675',
    trend: '+14% vs last month',
    isPositive: true,
  }
};

export const initialRevenueChartData = [
  { label: 'Nov 1', amount: 35000, display: '₹35K' },
  { label: 'Nov 5', amount: 56000, display: '₹56K' },
  { label: 'Nov 10', amount: 48000, display: '₹48K' },
  { label: 'Nov 15', amount: 92000, display: '₹92K' },
  { label: 'Nov 20', amount: 78000, display: '₹78K' },
  { label: 'Nov 25', amount: 115000, display: '₹1.15L' },
  { label: 'Nov 30', amount: 138000, display: '₹1.38L' },
];

export const orderStatusBreakdown = [
  { status: 'Delivered', count: 849, percentage: 68, color: '#38bdf8' },
  { status: 'Processing', count: 187, percentage: 15, color: '#fb923c' },
  { status: 'Shipped', count: 125, percentage: 10, color: '#facc15' },
  { status: 'Cancelled', count: 62, percentage: 5, color: '#f87171' },
  { status: 'Returned', count: 25, percentage: 2, color: '#fb7185' },
];

export const topCategoriesRevenue = [
  { name: 'Maternity', revenue: 102450, formatted: '₹1,02,450', percentage: 92, color: '#f472b6' },
  { name: 'Newborn', revenue: 86320, formatted: '₹86,320', percentage: 78, color: '#7dd3fc' },
  { name: 'Feeding', revenue: 72900, formatted: '₹72,900', percentage: 66, color: '#fdba74' },
  { name: 'Toys', revenue: 58660, formatted: '₹58,660', percentage: 53, color: '#86efac' },
  { name: 'Kids', revenue: 52300, formatted: '₹52,300', percentage: 47, color: '#c084fc' },
];

export const initialRecentProducts = [
  {
    id: 1,
    sku: 'KK1001',
    name: 'Baby Musical Rattle',
    category: 'Toys',
    price: 599,
    stock: 50,
    status: 'Active',
    image: '/images/catalog/item-3.jpg',
  },
  {
    id: 2,
    sku: 'KK1002',
    name: 'Organic Cotton Onesie',
    category: 'Newborn',
    price: 799,
    stock: 25,
    status: 'Active',
    image: '/images/catalog/item-1.jpg',
  },
  {
    id: 3,
    sku: 'KK1003',
    name: 'Silicone Feeding Set',
    category: 'Feeding',
    price: 1299,
    stock: 40,
    status: 'Active',
    image: '/images/catalog/item-4.jpg',
  },
  {
    id: 4,
    sku: 'KK1004',
    name: 'Maternity Nursing Dress',
    category: 'Maternity',
    price: 1499,
    stock: 15,
    status: 'Active',
    image: '/images/catalog/item-2.jpg',
  },
  {
    id: 5,
    sku: 'KK1005',
    name: 'Baby Bath Tub',
    category: 'Bath & Care',
    price: 2199,
    stock: 12,
    status: 'Active',
    image: '/images/catalog/item-6.jpg',
  },
  {
    id: 6,
    sku: 'KK1006',
    name: 'Maternity Pillow',
    category: 'Maternity',
    price: 1899,
    stock: 8,
    status: 'Active',
    image: '/images/catalog/item-15.jpg',
  },
  {
    id: 7,
    sku: 'KK1007',
    name: 'Silicone Sippy Cup',
    category: 'Feeding',
    price: 499,
    stock: 6,
    status: 'Active',
    image: '/images/catalog/item-14.jpg',
  },
  {
    id: 8,
    sku: 'KK1008',
    name: 'Newborn Swaddle Set',
    category: 'Newborn',
    price: 999,
    stock: 5,
    status: 'Active',
    image: '/images/catalog/item-19.jpg',
  }
];

export const initialLowStockProducts = [
  {
    id: 5,
    name: 'Baby Bath Tub',
    stock: 12,
    threshold: 15,
    image: '/images/catalog/item-6.jpg',
  },
  {
    id: 6,
    name: 'Maternity Pillow',
    stock: 8,
    threshold: 10,
    image: '/images/catalog/item-15.jpg',
  },
  {
    id: 7,
    name: 'Silicone Sippy Cup',
    stock: 6,
    threshold: 10,
    image: '/images/catalog/item-14.jpg',
  },
  {
    id: 8,
    name: 'Newborn Swaddle Set',
    stock: 5,
    threshold: 10,
    image: '/images/catalog/item-19.jpg',
  }
];

export const initialRecentOrders = [
  {
    id: 'KK1248',
    customer: 'Priya S.',
    email: 'priya.s@example.com',
    amount: 2499,
    status: 'Delivered',
    date: '30 Nov 2024, 02:45 PM',
    items: ['Organic Cotton Onesie', 'Silicone Feeding Set'],
    paymentMethod: 'UPI / GPay'
  },
  {
    id: 'KK1247',
    customer: 'Arjun M.',
    email: 'arjun.m@example.com',
    amount: 1299,
    status: 'Processing',
    date: '30 Nov 2024, 11:15 AM',
    items: ['Silicone Feeding Set'],
    paymentMethod: 'Credit Card'
  },
  {
    id: 'KK1246',
    customer: 'Sneha R.',
    email: 'sneha.r@example.com',
    amount: 899,
    status: 'Shipped',
    date: '29 Nov 2024, 05:20 PM',
    items: ['Little Explorer Play Kit'],
    paymentMethod: 'Net Banking'
  },
  {
    id: 'KK1245',
    customer: 'Karthik V.',
    email: 'karthik.v@example.com',
    amount: 3499,
    status: 'Delivered',
    date: '29 Nov 2024, 01:10 PM',
    items: ['Maternity Nursing Dress', 'Baby Bath Tub'],
    paymentMethod: 'Cash on Delivery'
  },
  {
    id: 'KK1244',
    customer: 'Meera K.',
    email: 'meera.k@example.com',
    amount: 1799,
    status: 'Delivered',
    date: '28 Nov 2024, 04:30 PM',
    items: ['Newborn Welcome Gift'],
    paymentMethod: 'UPI'
  }
];

export const initialAdminCategories = [
  { id: 'maternity', name: 'Maternity Wear', productsCount: 18, revenue: '₹1,02,450', status: 'Active', icon: 'Heart' },
  { id: 'newborn', name: 'Newborn Essentials', productsCount: 24, revenue: '₹86,320', status: 'Active', icon: 'Baby' },
  { id: 'feeding', name: 'Feeding & Nursing', productsCount: 16, revenue: '₹72,900', status: 'Active', icon: 'Milk' },
  { id: 'toys', name: 'Toys & Learning', productsCount: 22, revenue: '₹58,660', status: 'Active', icon: 'Smile' },
  { id: 'kids', name: 'Kids Clothing', productsCount: 20, revenue: '₹52,300', status: 'Active', icon: 'Shirt' },
  { id: 'bath-care', name: 'Bath & Care', productsCount: 14, revenue: '₹41,200', status: 'Active', icon: 'Sparkles' },
  { id: 'travel', name: 'Travel & Gear', productsCount: 10, revenue: '₹38,500', status: 'Active', icon: 'Compass' },
  { id: 'nursery', name: 'Nursery Decor', productsCount: 12, revenue: '₹29,800', status: 'Active', icon: 'Home' },
  { id: 'gift-sets', name: 'Gift Hampers', productsCount: 8, revenue: '₹24,500', status: 'Active', icon: 'Gift' },
];

export const initialAdminOffers = [
  { id: 'OFFER1', code: 'NESTLOVE', discount: '15% OFF', type: 'Percentage', minOrder: '₹999', expiry: '31 Dec 2024', status: 'Active', usages: 284 },
  { id: 'OFFER2', code: 'BUMP20', discount: '₹200 Flat', type: 'Flat', minOrder: '₹1499', expiry: '15 Dec 2024', status: 'Active', usages: 142 },
  { id: 'OFFER3', code: 'WELCOME10', discount: '10% OFF', type: 'First Order', minOrder: '₹499', expiry: '31 Jan 2025', status: 'Active', usages: 680 },
  { id: 'OFFER4', code: 'FREESHIP', discount: 'Free Shipping', type: 'Shipping', minOrder: '₹799', expiry: '31 Dec 2024', status: 'Active', usages: 412 },
];

export const initialStageBoxes = [
  { id: 'SB-01', stage: 'Trimester 1 & 2', title: 'Gentle Beginnings Box', itemsCount: 6, price: 2499, subscribers: 120, status: 'Active' },
  { id: 'SB-02', stage: 'Hospital Ready (3rd Tri)', title: 'Mom-to-Be Hospital Nest', itemsCount: 8, price: 3499, subscribers: 215, status: 'Active' },
  { id: 'SB-03', stage: 'Newborn (0-3 Months)', title: 'Welcome Baby Snuggle Box', itemsCount: 7, price: 2999, subscribers: 340, status: 'Active' },
  { id: 'SB-04', stage: 'Milestone (3-6 Months)', title: 'Sensory Explorer Box', itemsCount: 5, price: 2299, subscribers: 185, status: 'Active' },
];

export const initialAdminReviews = [
  { id: 'REV-01', product: 'Cotton Cloud Swaddle Set', customer: 'Deepika Raman', rating: 5, comment: 'Incredible softness! Baby sleeps so peacefully. The fabric is pure organic comfort.', date: '28 Nov 2024', status: 'Approved' },
  { id: 'REV-02', product: 'Everyday Nursing Dress', customer: 'Anitha Sridhar', rating: 5, comment: 'Lifesaver for nursing mothers. Discreet zippers and very stylish for stepping outside.', date: '27 Nov 2024', status: 'Approved' },
  { id: 'REV-03', product: 'Silicone Feeding Set', customer: 'Roshini K.', rating: 4, comment: 'Great suction power! Does not slip off the high chair. Very easy to clean.', date: '25 Nov 2024', status: 'Approved' },
  { id: 'REV-04', product: 'Fold & Go Stroller', customer: 'Vikram Sundaram', rating: 5, comment: 'Extremely lightweight, unfolds with one hand while holding baby.', date: '24 Nov 2024', status: 'Approved' },
];

export const initialAdminUsers = [
  { id: 'USR-1', name: 'Admin User', email: 'admin@kuttykoodu.com', role: 'Super Admin', status: 'Active', lastActive: 'Just now' },
  { id: 'USR-2', name: 'Praveen K.', email: 'praveen@kuttykoodu.com', role: 'Store Owner', status: 'Active', lastActive: '10 mins ago' },
  { id: 'USR-3', name: 'Kavitha M.', email: 'kavitha@kuttykoodu.com', role: 'Inventory Manager', status: 'Active', lastActive: '1 hour ago' },
  { id: 'USR-4', name: 'Rahul Dev', email: 'rahul@kuttykoodu.com', role: 'Customer Support Lead', status: 'Active', lastActive: '3 hours ago' },
];

