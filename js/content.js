// Everything the site says, in one place. Both the 3D room and the lo-fi page read from here.
export const SITE = {
  name: "Abin Abraham",
  first: "Abin",
  role: "Senior Software Engineer",
  place: "Dubai, UAE",
  dek: "Senior Software Engineer in Dubai. 11+ years architecting scalable backends, cloud-native platforms and AI-powered systems with Python, FastAPI, Django and AWS.",
  resume: "assets/Abin_Abraham_Resume.pdf",
  photo: "assets/abin-md.png",
  availability: "Immediate joiner · 48+ hours/week available",
  email: "abinabrahamcs@gmail.com",
  phone: "+971 54 773 6799",
  phoneHref: "tel:+971547736799",
};

export const ABOUT = [
  "I design and ship backend systems that hold up under enterprise load: REST APIs, microservices, and cloud-native platforms built for reliability and performance.",
  "My toolkit centres on Python, FastAPI, Django, PostgreSQL, AWS and Docker. Lately I've been deep in LLM applications and RAG-based automation, bringing AI into production workflows.",
  "Over 11+ years I've worked across Telecom, SaaS, EdTech, AdTech and Retail, led teams, mentored engineers, and owned delivery end to end. 180+ projects shipped so far.",
  "Open to senior backend and cloud roles. Immediate joiner.",
];

export const WORK = [
  {
    co: "Nesto Group", bullets: ["Designed and maintained scalable backend systems for enterprise applications.", "Built and managed RESTful APIs joining frontend apps to backend systems.", "Optimised schemas and complex queries across relational and NoSQL stores.", "Token auth, encryption, and payments, messaging and cloud integrations.", "Delivered the Inaam, Alwafa and Werewards loyalty platforms and a flyer-automation app."], tape: "NESTO", years: "2022–now", color: "#e8503a",
    role: "Senior Backend Developer", where: "Dubai / Sharjah, UAE",
    text: "Scalable backend systems for enterprise retail: REST APIs, schema and query tuning, token auth, encryption, payments and messaging integrations. Shipped the Inaam, Alwafa and Werewards loyalty platforms and a flyer-automation app.",
  },
  {
    co: "Rhinos ME DMCC", bullets: ["BI and data-engineering solutions for Audi France, Skoda France and Operation Falafel.", "Web apps and data pipelines built for performance and reliability.", "Turned client requirements into technical specs with cross-functional teams."], tape: "RHINOS", years: "2021–2022", color: "#2f6fe0",
    role: "Web Developer / Sr. Software Engineer", where: "Dubai, UAE",
    text: "BI and data-engineering solutions for Audi France, Skoda France and Operation Falafel. Web apps and data pipelines built for performance and reliability.",
  },
  {
    co: "BEO Software", bullets: ["Led a development team: delivery, technical direction and mentoring.", "Delivered the BEO Rental Germany ski-rental application and other client projects."], tape: "BEO", years: "2019–2021", color: "#f2b632",
    role: "Team Leader", where: "Cochin, India",
    text: "Led a development team: delivery, technical direction and mentoring. Delivered the BEO Rental Germany ski-rental application and other client projects.",
  },
  {
    co: "Theory Y Technologies", bullets: ["Built the Manorama Horizon education platform.", "Built the QkDoc doctor-booking platform.", "Analysed requirements and delivered features end to end."], tape: "THEORY Y", years: "2017–2019", color: "#3aa76d",
    role: "Programmer Analyst", where: "Kochi, India",
    text: "Built the Manorama Horizon education platform and the QkDoc doctor-booking platform, from requirements to release.",
  },
  {
    co: "RapidValue IT Services", bullets: ["Developed software and e-commerce applications, including Chocolateness.", "Where it started: Python, Django and shipping for real customers."], tape: "RAPIDVALUE", years: "2015–2017", color: "#8f5bd6",
    role: "Software Engineer", where: "Kochi, India",
    text: "Software and e-commerce applications, including Chocolateness.",
  },
];

export const PROJECTS = [
  {
    t: "AI Document Query Platform", tag: "AI / RAG",
    text: "AI-powered document search built with Python, FastAPI, LangChain and a vector database: ingestion, chunking, embedding and semantic retrieval, plus Q&A REST APIs, tuned through prompt engineering and retrieval optimisation.",
    stack: "Python · FastAPI · LangChain · RAG · Vector DB",
  },
  {
    t: "Loyalty Platforms", tag: "Data engineering",
    text: "Enterprise loyalty applications, Inaam, Alwafa and Werewards, built as data engineer and developer.",
    stack: "Python · PostgreSQL · Data Eng",
  },
  {
    t: "BI Tools: Audi & Skoda France", tag: "Business intelligence",
    text: "Business-intelligence dashboards and data pipelines for automotive and retail clients, including Operation Falafel.",
    stack: "BI · Data pipelines · Analytics",
  },
  {
    t: "E-Commerce & Web Apps", tag: "Web",
    text: "24sevenmegastore, Chocolateness, Afkar, and the Zain Kuwait corporate website.",
    stack: "Django · ReactJS · REST",
  },
];

export const SKILLS = [
  { cat: "Languages", tag: "LANG", items: ["Python", "JavaScript", "SQL"] },
  { cat: "Backend frameworks", tag: "BACKEND", items: ["FastAPI", "Django", "Django REST Framework", "Flask"] },
  { cat: "Frontend", tag: "FRONT", items: ["ReactJS", "Next.js", "VueJS"] },
  { cat: "Cloud", tag: "CLOUD", items: ["AWS", "EC2", "S3", "SQS", "SNS", "CloudWatch", "Heroku"] },
  { cat: "DevOps", tag: "DEVOPS", items: ["Docker", "Jenkins", "Git", "GitLab", "CI/CD pipelines"] },
  { cat: "Databases", tag: "DATA", items: ["PostgreSQL", "MySQL", "MongoDB", "Redis", "Couchbase", "Elasticsearch"] },
  { cat: "Data & BI", tag: "BI", items: ["NumPy", "Pandas", "Data pipelines", "Business intelligence"] },
  { cat: "Architecture", tag: "ARCH", items: ["Microservices", "Distributed systems", "REST APIs", "Scalability", "High availability"] },
  { cat: "Security & integrations", tag: "SEC", items: ["Token-based auth", "Encryption", "Payment gateways", "Messaging systems", "Third-party APIs"] },
  { cat: "AI / ML", tag: "AI", items: ["LLM", "RAG", "LangChain", "Prompt engineering", "Vector databases", "GitHub Copilot", "Cursor"] },
  { cat: "Testing & tools", tag: "TOOLS", items: ["Pytest", "Linux", "Agile", "Code reviews", "Performance tuning"] },
  { cat: "Strengths", tag: "PEOPLE", items: ["Debugging & production support", "Ownership", "Team leadership", "Mentoring", "Cross-functional collaboration"] },
];

// the stack the CV calls "strong expertise"
export const CORE = ["Python", "FastAPI", "Django", "PostgreSQL", "AWS", "Docker", "Microservices"];

export const ONLINE = [
  ["GitHub", "https://github.com/abinabraham", "abinabraham"],
  ["LinkedIn", "https://www.linkedin.com/in/abinabrahamcs/", "in/abinabrahamcs"],
  ["Stack Overflow", "https://stackoverflow.com/users/1719925/abin-abraham", "abin-abraham"],
  ["Email", "mailto:abinabrahamcs@gmail.com", "abinabrahamcs@gmail.com"],
  ["Phone", "tel:+971547736799", "+971 54 773 6799"],
  ["CV", "assets/Abin_Abraham_Resume.pdf", "Abin_Abraham_Resume.pdf"],
];

export const PAGES = {
  about: { ch: "CH 01", title: "About" },
  work: { ch: "CH 02", title: "Work" },
  projects: { ch: "CH 03", title: "Projects" },
  skills: { ch: "CH 04", title: "Skills" },
  online: { ch: "CH 05", title: "Online" },
};

export const STATS = [
  [11, "+", "Years experience"],
  [180, "+", "Projects delivered"],
  [5, "", "Companies"],
  [5, "", "Industries"],
];

export const SERVICES = [
  ["Backend & APIs", "REST APIs and microservices in Python, FastAPI and Django that hold up under enterprise load."],
  ["Cloud & DevOps", "AWS (EC2, S3, SQS, SNS), Docker, Jenkins and CI/CD, built for high availability."],
  ["AI in production", "LLM applications and RAG pipelines with LangChain and vector databases."],
  ["Lead & deliver", "Leading teams, mentoring engineers, and owning delivery end to end."],
];

export const INDUSTRIES = ["Telecom", "SaaS", "EdTech", "AdTech", "Retail"];
