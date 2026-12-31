export const legalCopy = {
  fr: {
    terms: {
      eyebrow: 'Conditions d’utilisation',
      title: 'Des règles simples pour une plateforme fiable.',
      subtitle: 'Ces conditions encadrent l’utilisation du marketplace Davipromo.',
      sections: [
        { title: 'Annonces et prix', body: 'Le vendeur est responsable de la description, de l’état et du prix de son annonce. L’acheteur doit vérifier ces informations avant tout paiement ou déplacement.' },
        { title: 'Comportement des utilisateurs', body: 'Les contenus illicites, frauduleux ou trompeurs sont interdits. Tout contenu doit respecter les droits des tiers et la législation française.' },
        { title: 'Responsabilité de la plateforme', body: 'Davipromo facilite la mise en relation. La version actuelle est une démonstration statique et ne garantit pas la transaction entre les utilisateurs.' },
      ],
      ctaLabel: 'Nous contacter',
      ctaTo: '/contact',
    },
    legal: {
      eyebrow: 'Mentions légales',
      title: 'Qui est derrière Davipromo ?',
      subtitle: 'Informations générales sur l’éditeur et le fonctionnement du service.',
      sections: [
        { title: 'Éditeur du service', body: 'Davipromo est une démonstration de marketplace pour la France. Les coordonnées de l’exploitant doivent être complétées avant une mise en production commerciale.' },
        { title: 'Hébergement', body: 'Les assets statiques sont déployés via Cloudflare Workers. Les annonces et préférences de démonstration sont enregistrées dans le navigateur de l’utilisateur.' },
        { title: 'Contact', body: 'Pour toute question relative au service ou à son contenu, utilisez la page Contact de Davipromo.' },
      ],
      ctaLabel: 'Nous contacter',
      ctaTo: '/contact',
    },
    cookies: {
      eyebrow: 'Cookies et stockage',
      title: 'Comprendre ce qui est enregistré.',
      subtitle: 'Davipromo utilise le stockage local du navigateur pour ses fonctions de démonstration.',
      sections: [
        { title: 'Stockage local', body: 'La langue, les favoris, la session de démonstration et les annonces créées sont conservés dans le localStorage de votre navigateur.' },
        { title: 'Cookies', body: 'Le code de cette version ne dépose pas de cookie publicitaire. Les services externes d’images ou de polices peuvent avoir leurs propres politiques.' },
        { title: 'Contrôler vos données', body: 'Vous pouvez effacer les données du site dans les réglages de votre navigateur pour supprimer ces informations locales.' },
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
        { title: 'Platform responsibility', body: 'Davipromo facilitates introductions. This static demo does not guarantee a transaction between users.' },
      ],
      ctaLabel: 'Contact us',
      ctaTo: '/contact',
    },
    legal: {
      eyebrow: 'Legal notice',
      title: 'Who is behind Davipromo?',
      subtitle: 'General information about the publisher and how the service works.',
      sections: [
        { title: 'Service publisher', body: 'Davipromo is a demo marketplace for France. Publisher contact details must be completed before a real commercial launch.' },
        { title: 'Hosting', body: 'Static assets are deployed through Cloudflare Workers. Demo ads and preferences are stored in the visitor’s browser.' },
        { title: 'Contact', body: 'For questions about the service or its content, use the Davipromo contact page.' },
      ],
      ctaLabel: 'Contact us',
      ctaTo: '/contact',
    },
    cookies: {
      eyebrow: 'Cookies and storage',
      title: 'Understand what is stored.',
      subtitle: 'Davipromo uses browser local storage for its demo features.',
      sections: [
        { title: 'Local storage', body: 'Language, favourites, the demo session and newly created ads are stored in your browser’s localStorage.' },
        { title: 'Cookies', body: 'This version does not set advertising cookies in its own code. External image or font services may have their own policies.' },
        { title: 'Control your data', body: 'You can clear this site’s data in your browser settings to remove this local information.' },
      ],
      ctaLabel: 'Contact us',
      ctaTo: '/contact',
    },
  },
} as const;
