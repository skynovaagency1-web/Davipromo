export const legalCopy = {
  fr: {
    terms: {
      eyebrow: 'Conditions d’utilisation',
      title: 'Des règles simples pour une plateforme fiable.',
      subtitle: 'Ces conditions encadrent l’utilisation du marketplace Davipromo.',
      sections: [
        { title: 'Annonces et prix', body: 'Le vendeur est responsable de la description, de l’état et du prix de son annonce. L’acheteur doit vérifier ces informations avant tout paiement ou déplacement.' },
        { title: 'Comportement des utilisateurs', body: 'Les contenus illicites, frauduleux ou trompeurs sont interdits. Tout contenu doit respecter les droits des tiers et la législation française.' },
        { title: 'Responsabilité de la plateforme', body: 'Davipromo facilite la mise en relation. La plateforme ne garantit ni la transaction ni la conformité des annonces ; l’acheteur doit vérifier les informations avant tout engagement.' },
      ],
      ctaLabel: 'Nous contacter',
      ctaTo: '/contact',
    },
    legal: {
      eyebrow: 'Mentions légales',
      title: 'Qui est derrière Davipromo ?',
      subtitle: 'Informations générales sur l’éditeur et le fonctionnement du service.',
      sections: [
        { title: 'Éditeur du service', body: 'Davipromo est une application de marketplace pour la France. Les coordonnées de l’exploitant doivent être complétées avant une mise en production commerciale.' },
        { title: 'Hébergement', body: 'L’application est conçue pour Cloudflare Workers. Lorsque le backend est configuré, les annonces, messages et sessions sont stockés dans D1 ; les données de démonstration locales restent dans le navigateur.' },
        { title: 'Contact', body: 'Pour toute question relative au service ou à son contenu, utilisez la page Contact de Davipromo.' },
      ],
      ctaLabel: 'Nous contacter',
      ctaTo: '/contact',
    },
    cookies: {
      eyebrow: 'Cookies et stockage',
      title: 'Comprendre ce qui est enregistré.',
      subtitle: 'Davipromo utilise le stockage local du navigateur pour les préférences et les données de démonstration.',
      sections: [
        { title: 'Stockage local', body: 'La langue, les favoris, l’ancien profil de démonstration et les annonces locales sont conservés dans le localStorage. Une session serveur est également conservée dans le navigateur lorsque vous vous connectez.' },
        { title: 'Cookies', body: 'Le code de cette version ne dépose pas de cookie publicitaire. Les services externes d’images ou de polices peuvent avoir leurs propres politiques.' },
        { title: 'Contrôler vos données', body: 'Effacer les données du site supprime les informations locales et la session du navigateur. Les enregistrements serveur sont gérés séparément.' },
      ],
      ctaLabel: 'Nous contacter',
      ctaTo: '/contact',
    },
  },
  en: {
    terms: {
      eyebrow: 'Terms of use',
      title: 'Simple rules for a reliable marketplace.',
      subtitle: 'These terms govern use of the Davipromo marketplace.',
      sections: [
        { title: 'Ads and prices', body: 'The seller is responsible for the description, condition and price of their ad. Buyers should verify this information before paying or travelling.' },
        { title: 'User conduct', body: 'Illegal, fraudulent or misleading content is prohibited. All content must respect third-party rights and applicable law.' },
        { title: 'Platform responsibility', body: 'Davipromo facilitates introductions. The platform does not guarantee a transaction or the accuracy of ads; buyers should verify information before committing.' },
      ],
      ctaLabel: 'Contact us',
      ctaTo: '/contact',
    },
    legal: {
      eyebrow: 'Legal notice',
      title: 'Who is behind Davipromo?',
      subtitle: 'General information about the publisher and how the service works.',
      sections: [
        { title: 'Service publisher', body: 'Davipromo is a marketplace application for France. Publisher contact details must be completed before a commercial launch.' },
        { title: 'Hosting', body: 'The application is designed for Cloudflare Workers. When the backend is configured, ads, messages and sessions are stored in D1; local demo data remains in the visitor’s browser.' },
        { title: 'Contact', body: 'For questions about the service or its content, use the Davipromo contact page.' },
      ],
      ctaLabel: 'Contact us',
      ctaTo: '/contact',
    },
    cookies: {
      eyebrow: 'Cookies and storage',
      title: 'Understand what is stored.',
      subtitle: 'Davipromo uses browser local storage for preferences and demo data.',
      sections: [
        { title: 'Local storage', body: 'Language, favourites, the legacy demo profile and device-only ads are stored in localStorage. A server session is also stored in the browser when you sign in.' },
        { title: 'Cookies', body: 'This version does not set advertising cookies in its own code. External image or font services may have their own policies.' },
        { title: 'Control your data', body: 'Clearing this site’s data removes local information and the browser session. Server-side records are managed separately.' },
      ],
      ctaLabel: 'Contact us',
      ctaTo: '/contact',
    },
  },
} as const;
