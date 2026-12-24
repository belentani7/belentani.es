import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: ['/', '/api/artist$', '/api/discography$'], disallow: ['/api/', '/mundos/', '/duck'] },
    sitemap: 'https://belentani.es/sitemap.xml',
  };
}
