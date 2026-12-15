import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
<<<<<<< HEAD
    rules: { userAgent: '*', allow: '/', disallow: ['/api/', '/mundos/', '/duck'] },
=======
    rules: { userAgent: '*', allow: '/', disallow: ['/api/', '/mundos/'] },
>>>>>>> origin/main
    sitemap: 'https://belentani.es/sitemap.xml',
  };
}
