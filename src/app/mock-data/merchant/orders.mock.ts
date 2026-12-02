import { Order } from '../../core/models/order.model';

export const MOCK_ORDERS: Order[] = [
  {
    id: 'ord-8821',
    orderNo: 'KS-ORD-8821',
    status: 'dispatched',
    placedAt: '2026-10-22T08:30:00Z',
    expectedDelivery: 'Today by 5:00 PM',
    items: [
      {
        productId: 'prod-001',
        sku: 'AASH-WHT-10KG',
        nameEn: 'Aashirvaad Shudh Chakki Atta',
        nameTa: 'ஆசீர்வாத் சுத்த சக்கி ஆட்டா',
        hsn: '11010000',
        packUnit: 'Bag (10kg)',
        qty: 10,
        rate: 420,
        gstSlab: 5,
        gstAmount: 210,
        lineTotal: 4200,
        batchNo: 'B26-0819',
        expiryDate: '2027-04-15'
      },
      {
        productId: 'prod-002',
        sku: 'FORT-SUN-15L',
        nameEn: 'Fortune Sunlite Refined Sunflower Oil',
        nameTa: 'பார்ச்சூன் சுத்திகரிக்கப்பட்ட சூரியகாந்தி எண்ணெய்',
        hsn: '15121910',
        packUnit: 'Tin (15L)',
        qty: 5,
        rate: 1940,
        gstSlab: 5,
        gstAmount: 485,
        lineTotal: 9700,
        batchNo: 'F26-1102',
        expiryDate: '2027-08-30'
      },
      {
        productId: 'prod-005',
        sku: 'DESI-TOOR-30KG',
        nameEn: 'Premium Desi Toor Dal',
        nameTa: 'முதல் தர நாட்டு துவரம் பருப்பு',
        hsn: '07136000',
        packUnit: 'Bag (30kg)',
        qty: 2,
        rate: 4260,
        gstSlab: 0,
        gstAmount: 0,
        lineTotal: 8520,
        batchNo: 'T26-0034',
        expiryDate: '2027-02-28'
      }
    ],
    subtotal: 22420,
    cgst: 347.50,
    sgst: 347.50,
    totalGst: 695.00,
    freight: 0,
    total: 23115.00,
    paymentMode: 'khata',
    deliveryAddress: {
      id: 'addr-01',
      label: 'Main Store',
      storeName: 'Sri Murugan Provisions & Stores',
      doorNo: '142',
      street: 'Kumaran Road, Near Old Bus Stand',
      city: 'Tiruppur',
      district: 'Tiruppur',
      state: 'Tamil Nadu',
      pincode: '641601',
      landmark: 'Opposite City Union Bank',
      gstin: '33AABCS1429B1Z',
      lat: 11.1085,
      lng: 77.3411
    },
    hubRoute: 'Coimbatore Hub → Avinashi → Tiruppur Route 2',
    dispatchSlot: 'Morning Slot (10:00 AM - 02:00 PM)',
    tracking: [
      { label: 'Order Confirmed', status: 'completed', timestamp: '08:35 AM', note: 'Credit authorized by KS Wholesale' },
      { label: 'Packed & Barcoded', status: 'completed', timestamp: '10:15 AM', note: 'Pallet ID #PL-942 sealed' },
      { label: 'Dispatched from Hub', status: 'completed', timestamp: '11:45 AM', note: 'Vehicle TN 38 BU 4921 departed' },
      { label: 'Out for Delivery', status: 'active', timestamp: '01:30 PM', note: 'Approaching Tiruppur Old Bus Stand' },
      { label: 'Delivered & Signed', status: 'pending', note: 'Pending digital sign on delivery' }
    ],
    driver: {
      name: 'M. Selvam',
      mobile: '+91 94431 82910',
      vehicleNo: 'TN 38 BU 4921 (Tata 407)'
    },
    gstInvoiceNo: 'KS/INV/26-27/04192',
    ewayBillNo: '2418 9032 8841'
  },
  {
    id: 'ord-8742',
    orderNo: 'KS-ORD-8742',
    status: 'delivered',
    placedAt: '2026-10-18T09:15:00Z',
    expectedDelivery: '2026-10-18T16:00:00Z',
    deliveredAt: '2026-10-18T15:24:00Z',
    items: [
      {
        productId: 'prod-003',
        sku: 'THANJ-PON-26KG',
        nameEn: 'Thanjavur Ponni Boiled Rice',
        nameTa: 'தஞ்சாவூர் பொன்னி புழுங்கல் அரிசி',
        hsn: '10063010',
        packUnit: 'Bag (26kg)',
        qty: 8,
        rate: 1395,
        gstSlab: 0,
        gstAmount: 0,
        lineTotal: 11160
      },
      {
        productId: 'prod-006',
        sku: 'GEM-TEA-5KG',
        nameEn: 'Gemini CTC Tea Dust Super Blend',
        nameTa: 'ஜெமினி தேயிலை தூள்',
        hsn: '09024020',
        packUnit: 'Pack (5kg)',
        qty: 4,
        rate: 1490,
        gstSlab: 5,
        gstAmount: 298,
        lineTotal: 5960
      }
    ],
    subtotal: 17120,
    cgst: 149,
    sgst: 149,
    totalGst: 298,
    freight: 0,
    total: 17418,
    paymentMode: 'khata',
    deliveryAddress: {
      id: 'addr-01',
      label: 'Main Store',
      storeName: 'Sri Murugan Provisions & Stores',
      doorNo: '142',
      street: 'Kumaran Road, Near Old Bus Stand',
      city: 'Tiruppur',
      district: 'Tiruppur',
      state: 'Tamil Nadu',
      pincode: '641601',
      gstin: '33AABCS1429B1Z'
    },
    hubRoute: 'Coimbatore Hub → Tiruppur Route 1',
    dispatchSlot: 'Afternoon Slot (02:00 PM - 06:00 PM)',
    tracking: [
      { label: 'Order Confirmed', status: 'completed', timestamp: 'Oct 18, 09:20 AM' },
      { label: 'Packed & Barcoded', status: 'completed', timestamp: 'Oct 18, 11:00 AM' },
      { label: 'Dispatched from Hub', status: 'completed', timestamp: 'Oct 18, 12:45 PM' },
      { label: 'Out for Delivery', status: 'completed', timestamp: 'Oct 18, 02:10 PM' },
      { label: 'Delivered & Signed', status: 'completed', timestamp: 'Oct 18, 03:24 PM' }
    ],
    gstInvoiceNo: 'KS/INV/26-27/03980',
    ewayBillNo: '2418 8941 7102'
  }
];
