export type CareerEntry = {
  period: string;
  role: string;
  company: string;
  summary: string;
};

export type Profile = {
  name: string;
  title: string;
  intro: string;
  location: string;
  career: CareerEntry[];
  focus: string[];
};

export const initialProfile: Profile = {
  name: "Praful Martis",
  title: "VP Software Engineering",
  intro:
    "For 20 years, I’ve led teams and built the data platforms behind global finance — from high-throughput payment rails to cloud modernization and production-grade AI.",
  location: "Mumbai, India",
  career: [
    {
      period: "2019 — PRESENT",
      role: "Vice President · Data Engineering",
      company: "JPMORGAN CHASE",
      summary:
        "Leading distributed teams and data strategy for Intraday Liquidity. Scaled real-time platforms beyond 100M events a day, modernized cloud infrastructure, and championed production-grade AI workflows.",
    },
    {
      period: "2013 — 2018",
      role: "Senior Associate · Engineering Lead",
      company: "JPMORGAN CHASE",
      summary:
        "Established foundational liquidity data ingress, grew global market-feed coverage, and led cross-datacenter migrations with zero data loss.",
    },
    {
      period: "2011 — 2013",
      role: "Software Engineer · Financial Data Platforms",
      company: "MSCI",
      summary:
        "Built enterprise reference-data and market-data platforms across multiple asset classes using Java, Spring, GWT and Oracle.",
    },
    {
      period: "2007 — 2010",
      role: "Software Engineer · Enterprise Systems",
      company: "INFOSYS",
      summary:
        "Built and supported high-availability enterprise applications for DHL APAC, from design and delivery through production support.",
    },
    {
      period: "2006",
      role: "Software Developer",
      company: "THIRDWARE SOLUTIONS",
      summary:
        "Started out building executive performance reports with Hyperion Essbase for Aditya Birla Group.",
    },
  ],
  focus: [
    "Engineering leadership",
    "Data platforms",
    "Distributed systems",
    "Payments",
    "Cloud modernization",
    "Applied AI",
    "Production resilience",
  ],
};

export const links = {
  github: "https://github.com/prafulmartis",
  linkedin: "https://www.linkedin.com/in/praful-reuben-martis-8a49a523/",
  email: "mailto:martis.praful@gmail.com",
};
