import { describe, expect, it } from 'vitest';
import { isTrustedApiRequest, sanitizeImageUrl, sanitizeReturnUrl } from './security.util';

describe('security.util', () => {
  describe('sanitizeReturnUrl', () => {
    it('allows valid internal paths with query and fragment', () => {
      expect(sanitizeReturnUrl('/orders?status=placed#top')).toBe('/orders?status=placed#top');
      expect(sanitizeReturnUrl('/admin/dashboard')).toBe('/admin/dashboard');
    });

    it('blocks external URLs, protocol-relative URLs, backslashes, and control chars', () => {
      expect(sanitizeReturnUrl('https://evil.example/phish')).toBe('/shop');
      expect(sanitizeReturnUrl('//evil.example/phish')).toBe('/shop');
      expect(sanitizeReturnUrl('/\\evil.example')).toBe('/shop');
      expect(sanitizeReturnUrl('javascript:alert(1)')).toBe('/shop');
      expect(sanitizeReturnUrl('/cart\nLocation: https://evil.example')).toBe('/shop');
    });
  });

  describe('isTrustedApiRequest', () => {
    it('allows relative /api/ paths and trusted cross-origin API origin only', () => {
      expect(isTrustedApiRequest('/api/v1/orders', '/api/v1')).toBe(true);
      expect(isTrustedApiRequest('https://ks-wholesale-api.onrender.com/api/v1/orders', 'https://ks-wholesale-api.onrender.com/api/v1')).toBe(true);
    });

    it('rejects untrusted origins and lookalike subdomains containing /api/', () => {
      expect(isTrustedApiRequest('https://evil.example/api/v1/orders', 'https://ks-wholesale-api.onrender.com/api/v1')).toBe(false);
      expect(isTrustedApiRequest('https://ks-wholesale-api.onrender.com.evil.example/api/v1/orders', 'https://ks-wholesale-api.onrender.com/api/v1')).toBe(false);
      expect(isTrustedApiRequest('//evil.example/api/v1/orders', '/api/v1')).toBe(false);
    });
  });

  describe('sanitizeImageUrl', () => {
    it('allows safe https URLs and resolves /uploads/ paths', () => {
      expect(sanitizeImageUrl('https://images.unsplash.com/photo-1.jpg', 'https://ks-wholesale-api.onrender.com')).toBe(
        'https://images.unsplash.com/photo-1.jpg'
      );
      expect(sanitizeImageUrl('/uploads/item.jpg', 'https://ks-wholesale-api.onrender.com')).toBe(
        'https://ks-wholesale-api.onrender.com/uploads/item.jpg'
      );
    });

    it('blocks javascript:, data:text/html, and protocol-relative image URLs', () => {
      expect(sanitizeImageUrl('javascript:alert(1)', '')).toBe('');
      expect(sanitizeImageUrl('data:text/html,<script>alert(1)</script>', '')).toBe('');
      expect(sanitizeImageUrl('//evil.example/img.png', '')).toBe('');
    });
  });
});
