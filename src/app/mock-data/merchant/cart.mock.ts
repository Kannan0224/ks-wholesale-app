import { Cart } from '../../core/models/cart.model';

export const MOCK_CART: Cart = {
  items: [
    {
      productId: 'prod-007',
      sku: 'PONNI-BLD-25KG',
      nameEn: 'Ponni Boiled Rice — 25 kg Bag',
      nameTa: 'பொன்னி புழுங்கல் அரிசி • Grade A Silky',
      brand: 'KS Select Mandi',
      imageUrl: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400&q=80',
      packUnit: 'Bag (25kg)',
      packBadge: '25 KG',
      weightKg: 25,
      qty: 2,
      rate: 1420,
      mrp: 1650,
      gstSlab: 5,
      gstAmount: 142,
      lineTotal: 2840,
      tierLabel: 'Tier 1 Wholesale',
      hsn: '1006'
    },
    {
      productId: 'prod-002',
      sku: 'FORT-SUN-15L',
      nameEn: 'Sunflower Oil — 15 L Cooking Tin',
      nameTa: 'சூரியகாந்தி எண்ணெய் • Agmark Grade I',
      brand: 'Gold Winner / Fortune',
      imageUrl: 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=400&q=80',
      packUnit: 'Tin (15L)',
      packBadge: '15 L TIN',
      weightKg: 13.5,
      qty: 1,
      rate: 2180,
      mrp: 2450,
      gstSlab: 5,
      gstAmount: 109,
      lineTotal: 2180,
      tierLabel: 'Tier 1 Wholesale',
      hsn: '1512'
    },
    {
      productId: 'prod-004',
      sku: 'TATA-SLT-25KG',
      nameEn: 'Tata Salt — 1 kg x 25 Master Pack',
      nameTa: 'டாடா உப்பு • Sealed Bundled Carton',
      brand: 'Tata Consumer',
      imageUrl: 'https://images.unsplash.com/photo-1518110925495-5fe2fda0442c?w=400&q=80',
      packUnit: 'Case (25 Pkts)',
      packBadge: '1 CASE',
      weightKg: 25,
      unitNote: '₹22.40 / pouch',
      qty: 1,
      rate: 560,
      mrp: 625,
      gstSlab: 0,
      gstAmount: 0,
      lineTotal: 560,
      tierLabel: 'Tier 1 Wholesale',
      hsn: '2501'
    }
  ],
  itemCount: 4,
  subtotal: 5020,
  cgst: 125.5,
  sgst: 125.5,
  totalGst: 251,
  deliveryFreight: 0,
  total: 5271,
  khataAvailable: 37500,
  khataUtilizationPct: 75.0,
  grossWeightKg: 88.5,
  hsnBreakdowns: [
    { hsn: '1006', label: 'Rice', total: 2840 },
    { hsn: '1512', label: 'Oil', total: 2180 },
    { hsn: '2501', label: 'Salt', total: 560 }
  ]
};

