import { AdminDashboard } from '../../core/models/admin.model';

export const MOCK_ADMIN_DASHBOARD: AdminDashboard = {
  kpis: [
    { label: "Today's GMV", value: '₹4,82,450', change: 8.4, status: 'up' },
    { label: 'Active Consignments', value: 14, change: 2, status: 'up' },
    { label: 'Low Stock Alerts', value: 6, status: 'down' },
    { label: 'Pending Approvals', value: 3, status: 'neutral' }
  ],
  stockAlerts: [
    { productId: 'prod-007', sku: 'SURF-EW-500G', nameEn: 'Surf Excel Easy Wash', category: 'Cleaning', currentStock: 0, reorderPoint: 40, unit: 'Master Box' },
    { productId: 'prod-002', sku: 'FORT-SUN-15L', nameEn: 'Fortune Sunlite 15L Tin', category: 'Edible Oils', currentStock: 12, reorderPoint: 25, unit: 'Tins' },
    { productId: 'prod-006', sku: 'GEM-TEA-5KG', nameEn: 'Gemini Tea Blend 5kg', category: 'Beverages', currentStock: 18, reorderPoint: 30, unit: 'Packs' }
  ],
  nearExpiryAlerts: [
    { productId: 'prod-008', sku: 'PARL-G-72BX', nameEn: 'Parle-G Glucose 72 Box', category: 'Snacks', currentStock: 45, reorderPoint: 30, unit: 'Cartons' }
  ],
  turnoverData: {
    labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    staples: [180000, 220000, 195000, 240000, 290000, 310000],
    oils: [95000, 120000, 110000, 135000, 150000, 175000],
    fmcg: [40000, 55000, 48000, 62000, 70000, 85000]
  },
  topRetailers: [
    {
      id: 'usr-mer-001',
      storeName: 'Sri Murugan Provisions',
      ownerName: 'Karthik Raja',
      mobile: '9876543210',
      email: 'murugan.stores@gmail.com',
      category: 'Kirana & Provisions',
      city: 'Tiruppur',
      address: '142, Kumaran Road, Near Old Bus Stand, Tiruppur, TN 641601',
      hub: 'Tiruppur Hub (South)',
      gstin: '33AABCS1429B1Z',
      gstStatus: 'verified',
      fssaiNumber: '12419008000412',
      panNumber: 'AABCS1429B',
      creditLimit: 200000,
      requestedCreditLimit: 200000,
      outstanding: 142850,
      lastOrderDate: '2026-10-22',
      status: 'active',
      khataStatus: 'due',
      appliedDate: '2026-09-12',
      documents: {
        shopPhotoUrl: 'https://images.unsplash.com/photo-1578916171728-46686eac8d58?w=500&q=80',
        gstCertificateUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=500&q=80',
        panCardUrl: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?w=500&q=80',
        fssaiLicenseUrl: 'https://images.unsplash.com/photo-1450133064473-71024230f91b?w=500&q=80'
      }
    },
    {
      id: 'ret-002',
      storeName: 'Kannan Departmental Store',
      ownerName: 'R. Kannan',
      mobile: '9443219800',
      email: 'kannan.dept@gmail.com',
      category: 'Supermarket',
      city: 'Coimbatore',
      address: '88, Cross Cut Road, Gandhipuram, Coimbatore, TN 641012',
      hub: 'Coimbatore Central Hub',
      gstin: '33BBAPK8812A1Z',
      gstStatus: 'verified',
      fssaiNumber: '12418002000192',
      panNumber: 'BBAPK8812A',
      creditLimit: 350000,
      requestedCreditLimit: 350000,
      outstanding: 89000,
      lastOrderDate: '2026-10-21',
      status: 'active',
      khataStatus: 'clear',
      appliedDate: '2026-08-04',
      documents: {
        shopPhotoUrl: 'https://images.unsplash.com/photo-1604719312566-8912e9227c6a?w=500&q=80',
        gstCertificateUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=500&q=80'
      }
    },
    {
      id: 'ret-003',
      storeName: 'Annai Supermarket',
      ownerName: 'S. Vignesh',
      mobile: '9842109844',
      email: 'annai.erode@yahoo.com',
      category: 'Kirana & Provisions',
      city: 'Erode',
      address: '45, Brough Road, Perundurai Junction, Erode, TN 638001',
      hub: 'Erode Agro Hub',
      gstin: '33CCBPA9012D1Z',
      gstStatus: 'verified',
      fssaiNumber: '12420005000881',
      panNumber: 'CCBPA9012D',
      creditLimit: 150000,
      requestedCreditLimit: 200000,
      outstanding: 148000,
      lastOrderDate: '2026-10-20',
      status: 'active',
      khataStatus: 'overdue',
      appliedDate: '2026-09-28',
      documents: {
        shopPhotoUrl: 'https://images.unsplash.com/photo-1588964895597-cfccd6e2dbf9?w=500&q=80'
      }
    },
    {
      id: 'ret-004',
      storeName: 'Selvi Kirana & Grain Store',
      ownerName: 'M. Selvi',
      mobile: '9789012345',
      email: 'selvikirana.mdu@gmail.com',
      category: 'Kirana & Provisions',
      city: 'Madurai',
      address: '19, West Masi Street, Near Meenakshi Temple, Madurai, TN 625001',
      hub: 'Madurai South Hub',
      gstin: '33DDEEK1120M1Z',
      gstStatus: 'verified',
      fssaiNumber: '12421004000301',
      panNumber: 'DDEEK1120M',
      creditLimit: 150000,
      requestedCreditLimit: 150000,
      outstanding: 0,
      lastOrderDate: '2026-10-23',
      status: 'pending',
      khataStatus: 'clear',
      appliedDate: '2026-10-23',
      documents: {
        shopPhotoUrl: 'https://images.unsplash.com/photo-1578916171728-46686eac8d58?w=500&q=80',
        gstCertificateUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=500&q=80',
        panCardUrl: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?w=500&q=80',
        fssaiLicenseUrl: 'https://images.unsplash.com/photo-1450133064473-71024230f91b?w=500&q=80'
      }
    },
    {
      id: 'ret-005',
      storeName: 'Velan Super Provisions',
      ownerName: 'K. Velan',
      mobile: '9843321100',
      email: 'velanprovisions@gmail.com',
      category: 'Departmental',
      city: 'Salem',
      address: '72, Cherry Road, Hasthampatti, Salem, TN 636007',
      hub: 'Salem Highway Corridor',
      gstin: '33FFGGH9918S1Z',
      gstStatus: 'verified',
      fssaiNumber: '12422009000115',
      panNumber: 'FFGGH9918S',
      creditLimit: 200000,
      requestedCreditLimit: 250000,
      outstanding: 0,
      lastOrderDate: '2026-10-23',
      status: 'pending',
      khataStatus: 'clear',
      appliedDate: '2026-10-23',
      documents: {
        shopPhotoUrl: 'https://images.unsplash.com/photo-1604719312566-8912e9227c6a?w=500&q=80',
        gstCertificateUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=500&q=80',
        panCardUrl: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?w=500&q=80'
      }
    },
    {
      id: 'ret-006',
      storeName: 'Madina Provisions & Rice Mart',
      ownerName: 'A. Mohammed Iqbal',
      mobile: '9655432190',
      email: 'madinaprov.try@gmail.com',
      category: 'Kirana & Provisions',
      city: 'Trichy',
      address: '11, Big Bazaar Street, Singarathope, Trichy, TN 620008',
      hub: 'Trichy Distribution Hub',
      gstin: 'Pending Registration',
      gstStatus: 'unregistered',
      fssaiNumber: '12423001000941',
      panNumber: 'AQZPM4412B',
      creditLimit: 100000,
      requestedCreditLimit: 150000,
      outstanding: 0,
      lastOrderDate: '2026-10-22',
      status: 'follow_up_needed',
      khataStatus: 'clear',
      appliedDate: '2026-10-21',
      adminRemarks: 'GSTIN not provided. Merchant requested composition scheme validation.',
      followUpQuestion: 'Please upload commercial trade license or panchayat shop registration certificate in lieu of GSTIN.',
      documents: {
        shopPhotoUrl: 'https://images.unsplash.com/photo-1588964895597-cfccd6e2dbf9?w=500&q=80',
        panCardUrl: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?w=500&q=80'
      }
    }
  ],
  pendingKyc: 2,
  activeRoutes: 5
};
