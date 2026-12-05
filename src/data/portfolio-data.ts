import portraitAsset from "@/assets/louis-portrait.jpeg.asset.json";
/**
 * Portfolio Data
 * Single source of truth for all portfolio content
 */

import type {
  PersonalInfo,
  Experience,
  Education,
  Language,
  SkillCategory,
} from "@/types/portfolio";

// ===== Portfolio Data =====

export const personalInfo: PersonalInfo = {
  name: "LOUIS GÖLLNER",
  title: "JOURNALIST",
  location: { city: "Leipzig, DE", country: "DE" },
  avatar: portraitAsset.url,
  bio: "Ich bin Journalist mit einem Faible für Investigative Recherche und datengetriebenen Journalismus. Derzeit Student im Journalismus-Master an der Universität Leipzig. Werkstudent KONTER Studios für @funk (TikTok & Instagram).",
  skills: "Brand Strategy, Creative Direction, Visual Identity, Storytelling, Campaign Development, Art Direction, Content Strategy, Workshop Facilitation, Trend Forecasting, Cultural Insights, Client Relations, Cross-functional Leadership",
};

export const experience: Experience[] = [
  {
    id: "exp-1",
    company: "KONTER STUDIOS",
    role: "WERKSTUDENT",
    location: "Leipzig, DE",
    startDate: "2026-02",
    endDate: null,
    description: "Redaktion & Schnitt für TikTok und Instagram Videos für die Kanäle @funk und @funk_zweiteraccount. Außerdem Formatentwicklung, Redaktion, Produktion & Schnitt für @mv_bestesbundesland (NDR) rund um die Landtagswahl 2026 in Mecklenburg-Vorpommern.",
    current: true,
  },
  {
    id: "exp-2",
    company: "MIO MEDIA GMBH",
    role: "MAZ-REDAKTEUR",
    location: "New York, NY",
    startDate: "2016-09",
    endDate: "2019-12",
    description: "Redaktion, Schnittbetreuung & Vertretung MAZ-CvD für die politische Talk-Sendung \"Caren Miosga\" (NDR) für die ARD. Freier Journalist als Urlaubsvertretung und 3 Monate Vollzeit-Anstellung für die Bundestagswahl 2025.",
    current: false,
  },
  {
    id: "exp-3",
    company: "MIO MEDIA GMBH & BECKGROUND TV",
    role: "PRAKTIKANT REDAKTION",
    location: "San Francisco, CA",
    startDate: "2013-06",
    endDate: "2016-08",
    description: "Fünfmonatiges Praktikum in Redaktion, Social & Schnittbetreuung für die politische Talk-Sendung \"Caren Miosga\" (NDR) für die ARD. Außerdem 1 Monat bei beckground TV Social-Schnitt für \"Inas Nacht\" (NDR) und Redaktion & Produktionsassistent für \"Tietjen campt - Der Roadtrip 2024\" (NDR/SWR).",
    current: false,
  },
  {
    id: "exp-4",
    company: "ARBEITGEBER",
    role: "ROLLENBEZEICHNUNG",
    location: "ORT",
    startDate: "JJJJ",
    endDate: "JJJJ",
    description: "Platzhalter für die Beschreibung dieser Berufserfahrung.",
    current: false,
  },
  {
    id: "exp-5",
    company: "ARBEITGEBER",
    role: "ROLLENBEZEICHNUNG",
    location: "ORT",
    startDate: "JJJJ",
    endDate: "JJJJ",
    description: "Platzhalter für die Beschreibung dieser Berufserfahrung.",
    current: false,
  },
  {
    id: "exp-6",
    company: "ARBEITGEBER",
    role: "ROLLENBEZEICHNUNG",
    location: "ORT",
    startDate: "JJJJ",
    endDate: "JJJJ",
    description: "Platzhalter für die Beschreibung dieser Berufserfahrung.",
    current: false,
  },
];

export const education: Education[] = [
  {
    id: "edu-1",
    institution: "Universität Leipzig (DE)",
    degree: "M.Sc.",
    field: "(Daten-)Journalismus",
    startYear: "2025",
    endYear: "2027",
    location: "Providence, RI",
    details: "Thesis: 'The Semiotics of Digital Brand Identity'",
  },
  {
    id: "edu-2",
    institution: "Hochschule der Medien, Stuttgart (DE)",
    degree: "B.A.",
    field: "Crossmedia-Redaktion und Public Relations",
    startYear: "2022",
    endYear: "2025",
    location: "New York, NY",
  },
];

export const languages: Language[] = [
  { language: "DEUTSCH", proficiency: "Muttersprache" },
  { language: "ENGLISCH", proficiency: "C1 Niveau" },
  { language: "FRANZÖSISCH", proficiency: "B1 Niveau" },
  { language: "SPRACHE 1", proficiency: "Niveau" },
  { language: "SPRACHE 2", proficiency: "Niveau" },
];

export const skillCategories: SkillCategory[] = [
  {
    category: "Strategy & Research",
    skills: "Brand Strategy, Creative Direction, Trend Forecasting, Cultural Insights, Consumer Research, Competitive Analysis",
  },
  {
    category: "Creative Execution",
    skills: "Visual Identity, Art Direction, Storytelling, Campaign Development, Content Strategy",
  },
  {
    category: "Leadership & Consulting",
    skills: "Workshop Facilitation, Client Relations, Cross-functional Leadership, Mentorship, Executive Presentations",
  },
  {
    category: "KATEGORIE 1",
    skills: "Skill, Skill, Skill",
  },
  {
    category: "KATEGORIE 2",
    skills: "Skill, Skill, Skill",
  },
  {
    category: "KATEGORIE 3",
    skills: "Skill, Skill, Skill",
  },
];
