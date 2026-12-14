/* =====================================================================
   PORTFOLIO DATA - single source of truth for the whole site.
   All repositories, architectures, security controls, and stacks are
   aligned with the corresponding implementations on github.com/NIBRAS19.
   ===================================================================== */
window.PORTFOLIO = {
  name: "Nibras",
  email: "nibrask.dev@gmail.com",
  location: "Abu Dhabi, UAE",
  timezone: "Asia/Dubai",
  siteUrl: "https://nibras19.github.io",
  resume: "assets/Nibras-Resume.pdf",

  links: {
    github: "https://github.com/NIBRAS19",
    linkedin: "https://www.linkedin.com/in/nibras-k"
  },

  // Full-time roles you are open to
  roles: ["Forward Deployed Engineer", "AI Engineer", "Full-Stack Developer", "DevSecOps Engineer"],

  projects: [
    /* ------------------------------------------------------------- 01 */
    {
      slug: "secure-ai-agent-platform",
      featured: true,
      visual: "ai",
      title: "Secure AI Agent Platform",
      category: "AI Security · Application Security",
      summary:
        "Multi-tenant enterprise AI copilot architecture with FastAPI + Next.js, RBAC, permission-aware RAG, prompt-injection screening, least-privilege tool routing and append-only audit logs.",
      tags: ["AI Agents", "RAG", "Security Gateway", "RBAC"],
      links: {
        caseStudy: true,
        github: "https://github.com/NIBRAS19/SentinelAI-Secure-Enterprise-AI-Copilot"
      },
      caseStudy: {
        year: "2026",
        role: "Architecture · Build · Security",
        duration: "10 weeks",
        overview:
          "SentinelAI: an enterprise AI agent platform where every request, document retrieval and tool call passes through a policy-enforcing security gateway before it reaches the model or external systems.",
        problem:
          "Teams wanted AI assistants capable of answering over internal documents and triggering workflows. Granting an LLM direct retrieval or tool access introduces prompt injection, over-privileged tool invocation, cross-tenant leakage and zero audit visibility.",
        solution:
          "Implemented a FastAPI + PostgreSQL/pgvector + Next.js architecture enforcing multi-tenant JWT/session isolation, permission-aware RAG filtering by caller role and sensitivity tier, SSRF-hardened tool execution via allow-lists, and tamper-evident audit trails.",
        architecture: ["Auth & RBAC Gateway", "Policy Engine", "Permission-aware RAG", "Prompt-Injection Screen", "Tool Allow-List Router", "Audit Log"],
        features: [
          { title: "Permission-aware RAG", text: "Vector chunks carry organization and role sensitivity metadata so retrieval never surfaces unauthorized records." },
          { title: "Least-privilege tool routing", text: "Deterministic and structured planners filter tool schemas strictly by per-role allow-lists and parameter validation." },
          { title: "PII & injection screening", text: "Locatable prompt-injection detection plus automatic email, phone, SSN and Luhn-validated card redaction before model calls." },
          { title: "Immutable audit trail", text: "Captures actor, policy checks, retrieved sources, tool approvals and blocked requests." }
        ],
        threats: [
          { threat: "Prompt injection hidden inside retrieved documents", mitigation: "Retrieved text is sandboxed from instructions, screened by injection detectors and barred from elevating tool permissions." },
          { threat: "Agent calls a privileged or SSRF-risky tool", mitigation: "Tool router validates role allow-lists and enforces SSRF IP/scheme blocks on outbound targets." },
          { threat: "Cross-tenant document leakage across organizations", mitigation: "Strict organization and classification predicates pushed directly into retrieval queries and verified across suites." },
          { threat: "Raw PII leaking through chat streams", mitigation: "Input and output PII masking runs across both synchronous and streaming responses." }
        ],
        results: [
          { value: 100, suffix: "%", label: "Tool calls policy-checked" },
          { value: 4, suffix: "", label: "Security layers per request" },
          { value: 0, suffix: "", label: "Cross-tenant leaks in tests" }
        ],
        stack: ["Python", "TypeScript", "FastAPI", "Next.js", "LangChain", "PostgreSQL", "Docker"],
        learnings: [
          "Treat the model as an untrusted component — authorization and redaction must enforce boundaries around it.",
          "Access control in AI systems fails unless applied inside vector retrieval AND at tool dispatch time.",
          "Auditable policy decisions and human approval gates turn prototypes into deployable enterprise systems."
        ]
      }
    },

    /* ------------------------------------------------------------- 02 */
    {
      slug: "api-security-scanner",
      featured: true,
      visual: "api",
      title: "API Security Scanner",
      category: "AppSec · API Security",
      summary:
        "Multi-tenant OWASP API Top 10 scanner ingests OpenAPI specs, executes SSRF-guarded checks across multiple AuthProfiles, tests alg=none JWT tampering, rate limits and security headers.",
      tags: ["OWASP", "APIs", "Python", "TypeScript"],
      links: {
        caseStudy: true,
        github: "https://github.com/NIBRAS19/API-Sentinel-Developer-First-API-Security-SaaS-Platform"
      },
      caseStudy: {
        year: "2026",
        role: "Design · Build",
        duration: "6 weeks",
        overview:
          "API Sentinel: a Django + Next.js security platform that parses OpenAPI 3.0 specifications, models multi-identity auth profiles, enforces strict SSRF egress policies and probes OWASP API Top 10 weaknesses with reproducible request/response evidence.",
        problem:
          "Common API breaches stem from broken authorization (BOLA/BFLA), unprotected endpoints, weak JWT validation, missing throttling and permissive CORS. Generic fuzzers miss ownership context and often trigger unsafe side effects or SSRF risks.",
        solution:
          "Built an organization-isolated scanner uniting OpenAPI ingestion, masked AuthProfile credentials, multi-identity differential probing, alg=none JWT replay checks, controlled GET burst rate-limit checks and XSS-escaped HTML/JSON reporting.",
        architecture: ["OpenAPI Ingest", "SSRF Target Guard", "AuthProfile Matrix", "OWASP API1–API9 Probes", "Evidence Store", "Escaped Reports"],
        features: [
          { title: "Multi-identity & JWT tamper probes", text: "Compares responses across configured AuthProfiles on privileged routes and tests unsigned alg=none JWT acceptance." },
          { title: "Controlled rate-limit checks", text: "Inspects RateLimit / Retry-After headers and executes capped safe GET bursts on sensitive routes." },
          { title: "Transport, CORS & header audits", text: "Detects plaintext HTTP base URLs, credentialed wildcard CORS, stack trace leakage and server banner exposure." },
          { title: "Reproducible evidence & SSRF defense", text: "Resolves DNS and blocks loopback, RFC-1918 and link-local IMDS targets even when DEBUG is enabled." }
        ],
        threats: [
          { threat: "BOLA / BFLA — secondary identities calling privileged routes", mitigation: "Cross-profile replay flags privileged paths returning HTTP 200 across multiple AuthProfiles alongside OpenAPI ID-segment tracking." },
          { threat: "Broken or bypassed JWT verification", mitigation: "Protected routes are tested both anonymously (API2-UNAUTH_ACCESS) and with forged alg=none tokens (API2-TAMPERED_TOKEN)." },
          { threat: "Abuse of unthrottled public or auth endpoints", mitigation: "Checks RateLimit headers and short safe bursts (API4-RATE_LIMIT_MISSING)." },
          { threat: "Scanner pivoted into SSRF against cloud metadata", mitigation: "network_policy validates scheme, strips credentials and rejects private/loopback/IPv6-mapped CIDRs." }
        ],
        results: [
          { value: 8, suffix: "+", label: "OWASP API checks & probes" },
          { value: 3, suffix: "", label: "Max identities replayed per run" },
          { value: 100, suffix: "%", label: "HTML reports XSS-escaped" }
        ],
        stack: ["Python", "Django", "Next.js", "TypeScript", "OpenAPI", "OWASP API Top 10", "Docker"],
        learnings: [
          "Security scanners need SSRF protection, secret masking and strict tenant isolation first.",
          "Combining OpenAPI contract modeling with targeted live GET verification yields actionable findings without destructive fuzzing.",
          "Reproducible request/response evidence shortens triage time from days to minutes."
        ]
      }
    },

    /* ------------------------------------------------------------- 03 */
    {
      slug: "secure-ci-cd-pipeline",
      featured: true,
      visual: "pipeline",
      title: "Secure CI/CD Pipeline",
      category: "DevSecOps · Cloud",
      summary:
        "Security-first AWS ECS delivery pipeline pairing FastAPI workloads with Gitleaks, Semgrep SAST, pip-audit SCA, Trivy image scanning, OWASP ZAP DAST and keyless OIDC deploys.",
      tags: ["GitHub Actions", "Docker", "CI/CD", "AWS"],
      links: {
        caseStudy: true,
        github: "https://github.com/NIBRAS19/secure-ci-cd-pipeline"
      },
      caseStudy: {
        year: "2025",
        role: "DevSecOps · Cloud",
        duration: "4 weeks",
        overview:
          "A security-first CI/CD blueprint where every commit passes through secret scanning, SAST, SCA, non-root container scanning and live DAST against staging before keyless AWS ECS promotion.",
        problem:
          "Late, manual security reviews let leaked API keys, vulnerable dependencies, privileged containers and unpatched runtime headers slip toward production.",
        solution:
          "Constructed multi-stage GitHub Actions workflows backed by AWS Terraform (VPC, KMS-encrypted ECR, non-root ECS Fargate, ALB TLS 1.3 and GitHub OIDC IAM roles) and a hardened Python/FastAPI sample service verified with 35 pytest tests.",
        architecture: ["Gitleaks Secrets", "Semgrep SAST", "pip-audit SCA", "Trivy Image + IaC", "Staging OWASP ZAP", "OIDC AWS ECS Deploy"],
        features: [
          { title: "5 automated DevSecOps gates", text: "Blocks merges and releases on exposed secrets, SAST findings, high/critical CVEs and unpatched container layers." },
          { title: "Zero long-lived AWS keys", text: "GitHub OIDC federates short-lived deployment tokens scoped tightly to ECR push and ECS rollout." },
          { title: "Hardened runtime container", text: "Non-root appuser container enforcing security response headers, timing-safe auth checks and parameterized persistence." },
          { title: "Terraform least-privilege IaC", text: "Modular AWS infrastructure enforcing IMDSv2, KMS encryption and Checkov/Trivy IaC checks." }
        ],
        threats: [
          { threat: "Credentials or API tokens committed to source control", mitigation: "Gitleaks secret scanning inspects push/PR diffs before tests advance." },
          { threat: "High/critical CVEs inside Python packages or OS images", mitigation: "pip-audit SCA and Trivy container scans fail the build before image promotion." },
          { threat: "Missing runtime HTTP hardening on deployed service", mitigation: "Middleware enforces CSP, HSTS, X-Frame-Options and referrer policies verified by pytest and staging ZAP." },
          { threat: "Long-lived IAM access keys leaked from CI", mitigation: "GitHub OIDC identity federation eliminates static AWS_ACCESS_KEY_ID / secret variables." }
        ],
        results: [
          { value: 5, suffix: "", label: "Automated security gates" },
          { value: 0, suffix: "", label: "Static AWS keys in CI" },
          { value: 100, suffix: "%", label: "Releases gate-verified" }
        ],
        stack: ["GitHub Actions", "Python", "FastAPI", "Docker", "Terraform", "AWS", "SAST", "DAST"],
        learnings: [
          "Security controls stick when automated directly inside fast pull-request feedback loops.",
          "Eliminating static cloud secrets via OIDC protects the delivery control plane itself.",
          "Testing staging endpoints dynamically with ZAP verifies configuration, not just code."
        ]
      }
    },

    /* ------------------------------------------------------------- 04 */
    {
      slug: "business-automation-platform",
      featured: true,
      visual: "flow",
      title: "Business Automation Platform",
      category: "Forward Deployed · AI",
      summary:
        "Multi-tenant operations platform pairing Next.js, Django, Celery/Redis and AWS Terraform: tokenizes PII before LLM intake extraction, routes via HITL confidence gates and syncs 5 connectors idempotently.",
      tags: ["FDE", "Automation", "AI", "Integrations"],
      links: {
        caseStudy: true,
        github: "https://github.com/NIBRAS19/FieldFlow-Multi-Tenant-Field-Service-Management-FSM-SaaS"
      },
      caseStudy: {
        year: "2026",
        role: "Forward Deployed · Full-Stack · AI",
        duration: "8 weeks",
        overview:
          "Nexora Business Automation Platform: turns chaotic email and WhatsApp operational intake into structured workflows with zero-leak PII tokenization, confidence-gated Human-in-the-Loop approvals and 5-connector idempotent sync.",
        problem:
          "Operations teams copied customer emails, invoices and bank updates manually into CRM, ERP, Ticketing, Slack and Sheets — creating errors, bottlenecks and unredacted PII exposure.",
        solution:
          "Engineered a multi-tenant Next.js 16 + Django 5.2 + Celery/Redis platform featuring Fernet-encrypted PII tokenization prior to LLM calls, Pydantic schema validation with 0.85 confidence HITL queuing, 4-role RBAC and DLQ replay.",
        architecture: ["AI Intake", "Fernet PII Vault", "Pydantic LLM Extractor", "HITL Gate (>=0.85)", "Celery 5-Connector Sync", "DLQ Replay"],
        features: [
          { title: "Zero-leak PII redaction boundary", text: "Replaces Emirates IDs, IBANs, emails, UAE phones and cards with reversible tokens before LLM calls; blocked cleanly on AuditEvent." },
          { title: "Confidence & risk HITL queue", text: "Submissions below threshold (0.85) or flagged with IBAN/policy risks pause for human reviewer override before dispatch." },
          { title: "5-connector idempotent fan-out", text: "Dispatches deterministically keyed webhooks across CRM, ERP, Ticketing, Slack/Notifications and Sheets with backoff retries." },
          { title: "DLQ replay & 503 resilience", text: "Captures exhausted failures into a Dead-Letter Queue with one-click operator replay and Playwright/pytest verification." }
        ],
        threats: [
          { threat: "Raw PII reaching third-party LLM providers or audit logs", mitigation: "assert_no_raw_pii() enforces token-only transport to LLM clients and immutable AuditEvent storage." },
          { threat: "AI misclassifies ambiguous bank or financial updates", mitigation: "Confidence threshold routing + risk flag detection holds uncertain items in HITL queue." },
          { threat: "Cross-tenant data access or privilege escalation", mitigation: "Scoped X-Organization-Id tenant boundaries paired with 4 server-enforced roles (admin, ops_manager, reviewer, analyst)." },
          { threat: "Duplicate downstream ERP writes or silent 503 drops", mitigation: "Unique idempotency keys per submission/run/connector prevent duplicates while DLQ retains failed jobs for replay." }
        ],
        results: [
          { value: 70, suffix: "%", label: "Less manual data entry" },
          { value: 3, suffix: "x", label: "Faster request turnaround" },
          { value: 5, suffix: "", label: "Downstream connectors synced" }
        ],
        stack: ["Next.js", "Django", "PostgreSQL", "LLM APIs", "REST APIs", "Redis", "AWS"],
        learnings: [
          "Redaction belongs outside the prompt — enforce assertions right before outbound HTTP and audit writes.",
          "Human-in-the-loop confidence gates let AI accelerate high-certainty traffic safely while catching risky edge cases.",
          "Idempotency keys and Dead-Letter Queues turn unreliable third-party webhooks into recoverable workflows."
        ]
      }
    },

    /* ------------------------------------------------------------- 05 */
    {
      slug: "uae-real-estate-web-app",
      featured: false,
      title: "UAE Real Estate Web Application",
      category: "Full-Stack",
      summary:
        "React + Django + PostgreSQL property discovery platform featuring interactive Leaflet map search, EN/AR RTL switch, AED/USD/EUR pricing, 4% DLD / 2% ADM & CBUAE mortgage calculator, Golden Visa flags and double-booking protected viewings.",
      tags: ["React", "Django", "PostgreSQL"],
      links: {
        caseStudy: true,
        github: "https://github.com/NIBRAS19/uae-real-estate"
      },
      caseStudy: {
        year: "2026",
        role: "Full-Stack · Product",
        duration: "5 weeks",
        overview:
          "Emirates Prime: a full-stack UAE real estate marketplace combining React 19, TypeScript, Tailwind CSS, Leaflet maps and Django 5.2 + PostgreSQL for buyers, investors and RERA-registered advisors.",
        problem:
          "Cross-border UAE buyers struggle to compare total closing costs (Dubai 4% DLD vs Abu Dhabi 2% ADM), CBUAE loan-to-value limits, AED 2M Golden Visa eligibility and bilingual listing details while avoiding double-booked property viewings.",
        solution:
          "Built multi-facet Emirate/community/developer/amenity filtering synced with live map markers, an EN/AR RTL and AED/USD/EUR switcher, server-calculated UAE fee & mortgage breakdowns and role-separated Buyer & Agent portals.",
        architecture: ["React + Leaflet Map", "Multi-Facet DRF Filters", "EN/AR + Currency Engine", "DLD/ADM & CBUAE Calculator", "Booking Guard"],
        features: [
          { title: "Geospatial UAE catalog", text: "Multi-facet filtering across Dubai, Abu Dhabi, Sharjah, RAK & Ajman synchronized with interactive map pins." },
          { title: "DLD / ADM & CBUAE LTV engine", text: "Computes 4% DLD / 2% ADM fees, trustee charges, resident/non-resident CBUAE LTV tiers, EMI and rental yields." },
          { title: "Bilingual EN/AR & multi-currency", text: "Switches full property cards and headings between English and Arabic RTL with live AED, USD and EUR pricing." },
          { title: "Verified RERA permits & bookings", text: "Displays Trakheesi permit numbers and enforces slot conflict detection plus owning-agent confirmation guards." }
        ],
        threats: [
          { threat: "Double-booked viewing slots on in-demand properties", mitigation: "Backend validates active PENDING/CONFIRMED overlaps per property and per advisor before creating slots." },
          { threat: "Buyers exceeding CBUAE LTV or miscalculating closing cash", mitigation: "Server-side calculator enforces minimum resident (>5M 30%, <=5M 20%) and non-resident (50%) down payments." },
          { threat: "Unauthorized listing edits or cross-agent booking confirmation", mitigation: "Role and ownership permissions restrict mutations strictly to the listing owner or admin." },
          { threat: "Unverified brokerage listings", mitigation: "Listings capture mandatory Trakheesi permit identifiers and agent BRN credentials." }
        ],
        results: [
          { value: 5, suffix: "", label: "Emirates & fee schedules" },
          { value: 100, suffix: "%", label: "Slot conflicts blocked" },
          { value: 3, suffix: "", label: "Live currencies supported" }
        ],
        stack: ["React", "TypeScript", "Leaflet", "Django", "PostgreSQL", "Playwright"],
        learnings: [
          "Domain rules like CBUAE LTV caps and DLD/ADM fee tiers belong on the backend so UI widgets and APIs share one source of truth.",
          "Supporting English/Arabic RTL smoothly works best when data models store native bilingual fields upfront."
        ]
      }
    },

    /* ------------------------------------------------------------- 06 */
    {
      slug: "password-manager",
      featured: false,
      title: "Password Manager",
      category: "Security · Full-Stack",
      summary:
        "Zero-knowledge Next.js + TypeScript vault encrypting records client-side with Web Crypto AES-256-GCM, PBKDF2-SHA256 / HKDF key separation, rejection-sampled CSPRNG generation and HIBP k-anonymity checks.",
      tags: ["TypeScript", "Next.js", "Security"],
      links: {
        caseStudy: true,
        github: "https://github.com/NIBRAS19/password-manager"
      },
      caseStudy: {
        year: "2026",
        role: "Security · Frontend",
        duration: "3 weeks",
        overview:
          "SentinelVault: a zero-knowledge browser password manager built with Next.js 16 and TypeScript where the master password never leaves memory and every secret is encrypted locally via Web Crypto.",
        problem:
          "Many client-side demos store plaintext secrets in localStorage, bias random generators via modulo arithmetic, or transmit full password hashes to breach APIs.",
        solution:
          "Engineered a non-extractable Web Crypto key hierarchy (PBKDF2-SHA256 -> HKDF subkeys -> AES-256-GCM records in IndexedDB), unbiased CSPRNG password/passphrase generation, zxcvbn entropy audits, k-anonymity HIBP checks and encrypted backups.",
        architecture: ["PBKDF2-SHA256 KDF", "HKDF Domain Keys", "AES-256-GCM Envelope", "IndexedDB Vault", "CSPRNG Generator", "HIBP k-Anonymity"],
        features: [
          { title: "Zero-knowledge Web Crypto vault", text: "Derives non-extractable AES-256-GCM keys client-side; master credentials never touch storage or network requests." },
          { title: "Unbiased CSPRNG & Diceware", text: "Uses cryptographic rejection sampling without modulo bias alongside curated EFF-style Diceware passphrases." },
          { title: "Private breach & vault audit", text: "Queries Have I Been Pwned using only 5-char SHA-1 prefixes (k-anonymity) and flags reuse and stale ages via zxcvbn." },
          { title: "Strict security headers & backups", text: "Enforces strict CSP / frame / referrer headers and exports PBKDF2+AES-GCM .sentinelvault.json archives verified by 21 Vitest & 2 Playwright tests." }
        ],
        threats: [
          { threat: "Raw secrets or master keys leaking in browser storage", mitigation: "Only ciphertext, random IVs, AAD and salts persist in IndexedDB; master CryptoKey stays non-extractable." },
          { threat: "Leaking passwords during breach checks", mitigation: "k-anonymity truncates local SHA-1 hashes to the first 5 hex characters so remote APIs never learn the full digest." },
          { threat: "Biased password character distribution", mitigation: "CSPRNG generator implements power-of-two rejection sampling with Fisher-Yates class shuffling." },
          { threat: "XSS script exfiltration", mitigation: "Enforces Content-Security-Policy, X-Frame-Options: DENY and avoids unsafe inline DOM sinks." }
        ],
        results: [
          { value: 256, suffix: "-bit", label: "AES-GCM envelope encryption" },
          { value: 21, suffix: "", label: "Vitest crypto & security tests" },
          { value: 5, suffix: "-char", label: "SHA-1 prefix k-anonymity" }
        ],
        stack: ["TypeScript", "Next.js", "Web Crypto API", "IndexedDB", "Vitest", "Playwright"],
        learnings: [
          "Non-extractable Web Crypto keys plus HKDF domain separation prevent key-reuse bugs cleanly.",
          "Automated unit tests for cryptographic roundtrips and modulo-free RNG distribution catch subtle flaws early."
        ]
      }
    }
  ]
};
