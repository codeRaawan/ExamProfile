import { Organization } from "@/types/examprofile";

export const ORGANIZATIONS: Organization[] = [
  {
    id: "org-ssc",
    slug: "ssc",
    name: "Staff Selection Commission",
    shortName: "SSC",
    type: "Central Commission",
    website: "https://ssc.gov.in",
    state: "All India",
    description:
      "Recruits staff for various Group B (Non-Gazetted) and Group C posts in Ministries and Departments of the Government of India.",
  },
  {
    id: "org-upsc",
    slug: "upsc",
    name: "Union Public Service Commission",
    shortName: "UPSC",
    type: "Central Commission",
    website: "https://upsc.gov.in",
    state: "All India",
    description:
      "India's premier central recruiting agency for All India Services, Central Civil Services, and Defence academies.",
  },
  {
    id: "org-bpsc",
    slug: "bpsc",
    name: "Bihar Public Service Commission",
    shortName: "BPSC",
    type: "State PSC",
    website: "https://bpsc.bih.nic.in",
    state: "Bihar",
    description:
      "Constitutional body responsible for civil services, judicial, engineering, and teaching recruitments in Bihar.",
  },
  {
    id: "org-rrb",
    slug: "rrb",
    name: "Railway Recruitment Board",
    shortName: "RRB",
    type: "Railway Board",
    website: "https://www.rrbcdg.gov.in",
    state: "All India",
    description:
      "Conducts centralized recruitments for NTPC, Technical, ALP, JE, and Group D cadres across Indian Railways.",
  },
  {
    id: "org-ibps",
    slug: "ibps",
    name: "Institute of Banking Personnel Selection",
    shortName: "IBPS",
    type: "Banking Body",
    website: "https://www.ibps.in",
    state: "All India",
    description:
      "Conducts common recruitment processes for Probationary Officers, Clerks, and Regional Rural Banks.",
  },
  {
    id: "org-sbi",
    slug: "sbi",
    name: "State Bank of India",
    shortName: "SBI",
    type: "Banking Body",
    website: "https://sbi.co.in/careers",
    state: "All India",
    description:
      "India's largest public sector bank conducting direct recruitments for PO, Clerk (Junior Associate), and Specialist Officers.",
  },
  {
    id: "org-bssc",
    slug: "bssc",
    name: "Bihar Staff Selection Commission",
    shortName: "BSSC",
    type: "State Board",
    website: "https://bssc.bihar.gov.in",
    state: "Bihar",
    description:
      "Conducts graduate and inter-level ministerial and secretariat recruitments for the Government of Bihar.",
  },
  {
    id: "org-csbc",
    slug: "csbc",
    name: "Central Selection Board of Constable (Bihar)",
    shortName: "CSBC",
    type: "State Board",
    website: "https://csbc.bihar.gov.in",
    state: "Bihar",
    description:
      "State recruitment board for Bihar Police Constable and uniformed services.",
  },
  {
    id: "org-uppsc",
    slug: "uppsc",
    name: "Uttar Pradesh Public Service Commission",
    shortName: "UPPSC",
    type: "State PSC",
    website: "https://uppsc.up.nic.in",
    state: "Uttar Pradesh",
    description:
      "State civil services and review officer recruitment authority for Uttar Pradesh.",
  },
  {
    id: "org-kvs",
    slug: "kvs",
    name: "Kendriya Vidyalaya Sangathan",
    shortName: "KVS",
    type: "Central Commission",
    website: "https://kvsangathan.nic.in",
    state: "All India",
    description:
      "Autonomous body under Ministry of Education recruiting PRT, TGT, and PGT educators.",
  },
  {
    id: "org-ntpc",
    slug: "ntpc-psu",
    name: "NTPC Limited",
    shortName: "NTPC",
    type: "PSU",
    website: "https://careers.ntpc.co.in",
    state: "All India",
    description:
      "Maharatna Public Sector Undertaking recruiting Executive Trainees via GATE and direct exams.",
  },
];
