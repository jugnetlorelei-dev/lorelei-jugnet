export interface JobExperience {
  company: string;
  location: string;
  period: string;
  role: string;
  bulletPoints: string[];
}

export interface Education {
  school: string;
  location: string;
  period: string;
  degree: string;
  details: string[];
}

export interface ProfileDetails {
  name: string;
  title: {
    fr: string;
    en: string;
  };
  contact: {
    phone: string;
    email: string;
    linkedin: string;
    location: string;
  };
  summary: {
    fr: string;
    en: string;
  };
  experiences: {
    fr: JobExperience[];
    en: JobExperience[];
  };
  educations: {
    fr: Education[];
    en: Education[];
  };
  certifications: {
    fr: string[];
    en: string[];
  };
  hardSkills: {
    fr: string[];
    en: string[];
  };
  softSkills: {
    fr: string[];
    en: string[];
  };
  tools: {
    category: string;
    skills: string[];
  }[];
  interests: {
    fr: string[];
    en: string[];
  };
}

export const LORELEI_PROFILE: ProfileDetails = {
  name: "Loreleï Jugnet",
  title: {
    fr: "Paid Marketing Manager",
    en: "Paid Marketing Manager"
  },
  contact: {
    phone: "07.86.40.39.86",
    email: "jugnet.lorelei@gmail.com",
    linkedin: "linkedin.com/in/lorelei-jugnet",
    location: "Paris Region, France"
  },
  summary: {
    fr: "Diplômée en septembre 2026 d’un Master International Consumer Marketing, je recherche un CDI en tant que Paid Marketing. Je suis spécialisée dans l'acquisition digitale et j'ai développé une expertise en Google Ads, Meta Business Manager et TikTok Ads.",
    en: "Graduating in September 2026 with a Master's in International Consumer Marketing, I am actively seeking a permanent position (CDI) as a Paid Marketing Manager. I specialize in digital acquisition and have developed strong expertise in Google Ads, Meta Business Manager, and TikTok Ads."
  },
  experiences: {
    fr: [
      {
        company: "LA FIGARO ÉTUDIANT",
        location: "Paris",
        period: "2024 - 2026",
        role: "Cheffe de projets marketing B2C - Alternance",
        bulletPoints: [
          "Paramétrage, planification et suivi de campagnes Social Media Ads : ciblages, formats, placements et intégration créative",
          "Optimisation en temps réel des performances (CPC, CPA, CTR) et benchmarks concurrentiels pour maximiser les conversions",
          "Élaboration de reportings et mise en place de recommandations d'optimisation partagées aux équipes conseil",
          "Gestion de projet influence : coordination de 2 créateurs de contenu (brief, suivi de contenus, reporting) pour le Salon Figaro Étudiant"
        ]
      },
      {
        company: "TECHNICAM",
        location: "Le Châtelet en Brie",
        period: "2023 - 2024",
        role: "Assistante Communication & Marketing - Alternance",
        bulletPoints: [
          "Gestion des comptes social media (Instagram, Facebook, LinkedIn) avec analyse d'engagement",
          "Production de contenu graphique, audiovisuel et SEO pour le web et le print avec reporting mensuel",
          "Gestion de campagnes email marketing et paramétrage CRM",
          "Introduction au prompt engineering pour l'optimisation du contenu"
        ]
      }
    ],
    en: [
      {
        company: "LE FIGARO ÉTUDIANT",
        location: "Paris",
        period: "2024 - 2026",
        role: "B2C Marketing Project Manager - Apprenticeship",
        bulletPoints: [
          "Setting up, planning, and monitoring Social Media Ads campaigns: targeting, formats, placements, and creative integration",
          "Real-time performance optimization (CPC, CPA, CTR) and competitive benchmarking to maximize conversion rates",
          "Drafting key reports and recommending optimization strategies shared directly with consulting advisory teams",
          "Influence project management: coordinating 2 content creators (briefing, tracking, and reporting content formats) for the Figaro Étudiant Student Fair"
        ]
      },
      {
        company: "TECHNICAM",
        location: "Le Châtelet en Brie",
        period: "2023 - 2024",
        role: "Communication & Marketing Assistant - Apprenticeship",
        bulletPoints: [
          "Managing company social media profiles (Instagram, Facebook, LinkedIn) with deep engagement analysis",
          "Content creation: producing graphical, audiovisual, and SEO content for web & print with weekly and monthly reports",
          "Email marketing campaign management and CRM software configuration",
          "Introduction to prompt engineering for workflow and content strategy optimization"
        ]
      }
    ]
  },
  educations: {
    fr: [
      {
        school: "ESCE PARIS",
        location: "Paris La Défense",
        period: "2024 - 2026",
        degree: "Master International Consumer Marketing",
        details: [
          "Analyses approfondies des comportements consommateurs et stratégies d'acquisition multi-canaux",
          "Formation en Data & Decision Marketing, incluant market analysis, KPI modeling et data-driven marketing decisions"
        ]
      },
      {
        school: "MY DIGITAL SCHOOL",
        location: "Melun",
        period: "2023 - 2024",
        degree: "Bachelor Web Marketing & Social Media",
        details: [
          "Mise en place de stratégies de communication digitale",
          "Supervision du suivi de performance et gestion de projets cross-canal"
        ]
      }
    ],
    en: [
      {
        school: "ESCE PARIS",
        location: "Paris La Defense",
        period: "2024 - 2026",
        degree: "Master's degree in International Consumer Marketing",
        details: [
          "In-depth analysis of consumer behaviors and multi-channel acquisition strategy",
          "Data & Decision Marketing training: including market analysis, KPI modeling, and data-driven marketing decisions"
        ]
      },
      {
        school: "MY DIGITAL SCHOOL",
        location: "Melun",
        period: "2023 - 2024",
        degree: "Bachelor's degree in Web Marketing & Social Media",
        details: [
          "Design and deployment of comprehensive digital communication strategies",
          "Overseeing cross-channel performance analytics and cross-functional project management"
        ]
      }
    ]
  },
  certifications: {
    fr: [
      "Certification Google Ads pour la publicité sur le Réseau Display",
      "Data Analysis - TechAway"
    ],
    en: [
      "Google Ads Certification - Display Advertising Network",
      "Data Analysis - TechAway Certification"
    ]
  },
  hardSkills: {
    fr: [
      "Gestion de campagnes d'acquisition payantes",
      "Optimisation CPC, CTR et CPA",
      "Gestion de campagnes emailing",
      "HTML/CSS et CMS de base",
      "Création de contenu",
      "Anglais : B1"
    ],
    en: [
      "Paid acquisition campaign management (Google Ads, Meta, TikTok)",
      "Performance optimization (CPC, CPA, CTR metrics)",
      "Email marketing & newsletter management",
      "Core HTML/CSS and Content Management Systems (CMS)",
      "Multimedia & copy content creation",
      "English level: B1 (highly motivated and fully bilingual-aspirant)"
    ]
  },
  softSkills: {
    fr: [
      "Adaptabilité",
      "Esprit analytique solide",
      "Persévérance & résolution de problèmes",
      "Autonomie & fiabilité",
      "Communication",
      "Esprit d'équipe",
      "Rigoureuse"
    ],
    en: [
      "Adaptability & Agility",
      "Strong Analytical mindset",
      "Perseverance & Problem-solving",
      "Autonomy & Reliability",
      "Bilingual / Professional Communication",
      "Collaborative Team Player",
      "Rigorousness & Attention to detail"
    ]
  },
  tools: [
    {
      category: "Ads",
      skills: ["Google Ads", "Meta Business Manager", "Spotify Ads", "TikTok Ads", "YouTube Ads", "Snapchat Ads", "Amazon Ads", "LinkedIn Campaign Manager"]
    },
    {
      category: "Data & Analytics",
      skills: ["Advanced Excel", "Looker Studio", "Google Analytics", "SimilarWeb"]
    },
    {
      category: "Creation & UX",
      skills: ["Figma", "Adobe Photoshop", "Adobe Illustrator", "InDesign", "Premiere Pro", "After Effects"]
    },
    {
      category: "CMS & Code",
      skills: ["WordPress", "Wix", "Strikingly", "Oxygen Builder (CSS)", "HTML/CSS"]
    }
  ],
  interests: {
    fr: [
      "Musculation (Fitness & training)",
      "MotoGP (Sports mécaniques)",
      "Piano (11 ans de pratique)"
    ],
    en: [
      "Weight training & Fitness",
      "MotoGP enthusiast",
      "Piano (11 years of dedicated practice)"
    ]
  }
};
