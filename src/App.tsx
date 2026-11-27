import { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BriefcaseBusiness,
  Coffee,
  Check,
  Code2,
  Github,
  Laptop,
  Linkedin,
  LoaderCircle,
  Mail,
  Menu,
  MessageCircle,
  MoveUpRight,
  Send,
  Sparkles,
  Smartphone,
  X,
} from "lucide-react";
import { initialProfile, links, type Profile } from "./data";

type ApiState = "connecting" | "connected" | "preview";
type ChatMessage = {
  role: "user" | "assistant";
  content: string;
  isError?: boolean;
};

const portrait = new URL("../resources/new_pic.jpg", import.meta.url).href;

const projects = [
  {
    number: "01",
    name: "Avatar",
    description:
      "Exploring a more personal, conversational way to interact with a digital version of yourself.",
    language: "AI · DIGITAL IDENTITY",
    href: "https://github.com/prafulmartis/avatar",
    className: "project-card--lime",
    visual: "avatar",
  },
  {
    number: "02",
    name: "Personal Website",
    description:
      "A personal portfolio built to bring together engineering leadership, selected work, and career highlights.",
    language: "REACT · TYPESCRIPT · SPRING BOOT",
    href: "https://github.com/prafulmartis/personal-website",
    className: "project-card--blue",
    visual: "website",
  },
  {
    number: "03",
    name: "Modern Java",
    description:
      "Hands-on examples and tests exploring the language features introduced across Java 9 through 25.",
    language: "JAVA · LANGUAGE FEATURES",
    href: "https://github.com/prafulmartis/modern-java",
    className: "project-card--lime",
    visual: "modern-java",
  },
  {
    number: "04",
    name: "Holy Presence",
    description:
      "A mobile prayer app designed to make space for reflection and a more mindful daily practice.",
    language: "MOBILE · PRAYER",
    href: "https://github.com/prafulmartis/holy-presence",
    className: "project-card--blue",
    visual: "mobile",
  },
  {
    number: "05",
    name: "Java 8 Maven",
    description:
      "A focused set of examples for exploring Java 8 language features in a Maven project.",
    language: "JAVA 8 · MAVEN",
    href: "https://github.com/prafulmartis/java-8-maven",
    className: "project-card--lime",
    visual: "java-eight",
  },
];

const suggestedQuestions = [
  "Tell me about your current role",
  "What scale have you worked at?",
  "How do you lead engineering teams?",
];

function DigitalTwinChat() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      content:
        "Hi, I’m Praful’s Digital Twin. Ask me about my career, engineering leadership, or the systems I’ve helped build.",
    },
  ]);
  const [draft, setDraft] = useState("");
  const [isSending, setIsSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, isSending]);

  async function sendMessage(text: string) {
    const content = text.trim();
    if (!content || isSending) return;

    const conversation = [...messages, { role: "user" as const, content }];
    const apiMessages = conversation
      .filter((message) => !message.isError)
      .slice(-12)
      .map(({ role, content: messageContent }) => ({
        role,
        content: messageContent,
      }));

    setMessages(conversation);
    setDraft("");
    setIsSending(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: apiMessages }),
      });

      if (!response.ok) {
        throw new Error(
          response.status === 503
            ? "Chat is not configured yet. Please try again later."
            : response.status === 429
              ? "The AI model is temporarily rate-limited. Please try again shortly."
            : "I couldn’t get a reply just now. Please try again.",
        );
      }

      const result = (await response.json()) as { reply?: unknown };
      if (typeof result.reply !== "string" || !result.reply.trim()) {
        throw new Error("I couldn’t get a reply just now. Please try again.");
      }

      const reply = result.reply.trim();
      setMessages((current) => [...current, { role: "assistant", content: reply }]);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Something went wrong. Please try again.";
      setMessages((current) => [...current, { role: "assistant", content: message, isError: true }]);
    } finally {
      setIsSending(false);
    }
  }

  return (
    <div className="digital-twin">
      {isOpen && (
        <section
          className="chat-panel"
          role="dialog"
          aria-label="Chat with Praful's Digital Twin"
        >
          <header className="chat-header">
            <div className="chat-avatar" aria-hidden="true">PM<span>.</span></div>
            <div className="chat-heading">
              <strong>Praful’s Digital Twin</strong>
              <span><span className="chat-online-dot" /> CAREER Q&A · GEMMA</span>
            </div>
            <button
              className="chat-close"
              type="button"
              aria-label="Close chat"
              onClick={() => setIsOpen(false)}
            >
              <X size={18} />
            </button>
          </header>

          <div className="chat-messages" aria-live="polite" aria-relevant="additions text">
            <div className="chat-date"><span /> A LITTLE ABOUT MY JOURNEY <span /></div>
            {messages.map((message, index) => (
              <div
                className={`chat-message chat-message--${message.role}${message.isError ? " chat-message--error" : ""}`}
                key={`${index}-${message.role}`}
              >
                {message.content}
              </div>
            ))}
            {messages.length === 1 && (
              <div className="chat-suggestions">
                <span>TRY ASKING</span>
                {suggestedQuestions.map((question) => (
                  <button
                    key={question}
                    type="button"
                    disabled={isSending}
                    onClick={() => void sendMessage(question)}
                  >
                    {question}<ArrowUpRight size={13} />
                  </button>
                ))}
              </div>
            )}
            {isSending && (
              <div className="chat-thinking"><LoaderCircle size={15} /> Thinking…</div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <form
            className="chat-form"
            onSubmit={(event) => {
              event.preventDefault();
              void sendMessage(draft);
            }}
          >
            <label className="sr-only" htmlFor="digital-twin-message">Ask a question</label>
            <input
              id="digital-twin-message"
              type="text"
              maxLength={2000}
              placeholder="Ask me about my career…"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              disabled={isSending}
            />
            <button
              type="submit"
              aria-label="Send message"
              disabled={isSending || !draft.trim()}
            >
              {isSending ? <LoaderCircle size={17} /> : <Send size={16} />}
            </button>
          </form>
          <div className="chat-disclaimer">
            <Sparkles size={12} />
            AI-generated · Messages are sent to OpenRouter. Don’t share sensitive information.
          </div>
        </section>
      )}
      <button
        className={`chat-launcher${isOpen ? " chat-launcher--open" : ""}`}
        type="button"
        aria-label={isOpen ? "Close Digital Twin chat" : "Chat with my Digital Twin"}
        aria-expanded={isOpen}
        onClick={() => setIsOpen((open) => !open)}
      >
        {isOpen ? <X size={20} /> : <><MessageCircle size={19} /><span>Chat with my Digital Twin</span></>}
      </button>
    </div>
  );
}

function App() {
  const [profile, setProfile] = useState<Profile>(initialProfile);
  const [apiState, setApiState] = useState<ApiState>("connecting");
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/profile", { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error(`Profile API returned ${response.status}`);
        return response.json() as Promise<Profile>;
      })
      .then((data) => {
        setProfile(data);
        setApiState("connected");
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        console.info("Profile API unavailable; displaying the built-in profile.", error);
        setApiState("preview");
      });

    return () => controller.abort();
  }, []);

  const closeMenu = () => setMenuOpen(false);

  return (
    <>
      <header className="site-header">
        <a className="wordmark" href="#home" aria-label="Praful Martis home">
          Praful Martis<span>.</span>
        </a>
        <button
          className="menu-toggle"
          type="button"
          aria-label={menuOpen ? "Close navigation" : "Open navigation"}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <X size={21} /> : <Menu size={21} />}
        </button>
        <nav className={menuOpen ? "main-nav main-nav--open" : "main-nav"} aria-label="Main navigation">
          <a href="#about" onClick={closeMenu}>About</a>
          <a href="#journey" onClick={closeMenu}>Journey</a>
          <a href="#work" onClick={closeMenu}>Selected work</a>
          <a href="#contact" onClick={closeMenu}>Contact</a>
          <a className="nav-cta" href={links.linkedin} target="_blank" rel="noreferrer">
            LinkedIn profile <ArrowUpRight size={14} />
          </a>
        </nav>
      </header>

      <main>
        <section className="hero page-wrap" id="home">
          <div className="hero-copy">
            <div className="eyebrow"><span className="status-dot" /> SOFTWARE ENGINEERING LEAD</div>
            <h1>Building what’s<br />next<span className="accent">.</span></h1>
            <p className="hero-intro">{profile.intro}</p>
            <div className="hero-actions">
              <a className="button button--lime" href="#journey">
                Explore my journey <ArrowDownRight size={17} />
              </a>
              <a className="text-link" href={links.linkedin} target="_blank" rel="noreferrer">
                Let’s connect <ArrowUpRight size={15} />
              </a>
            </div>
            <div className="hero-meta">
              <span><span className="meta-line" /> {profile.title}</span>
              {profile.location && <span>{profile.location}</span>}
            </div>
          </div>

          <div className="hero-art" aria-label="Portrait of Praful Martis">
            <div className="art-grid" />
            <div className="orbit orbit--one" />
            <div className="orbit orbit--two" />
            <div className="portrait-frame">
              <img
                src={portrait}
                alt="Praful Martis"
                referrerPolicy="no-referrer"
              />
            </div>
            <div className="art-index">PM <span>— 01 / 04</span></div>
            <div className="art-note"><span className="note-mark">↗</span> PEOPLE FIRST.<br />SYSTEMS THAT SCALE.</div>
            <div className="art-stamp">BUILD<br />WITH<br />INTENT<span>.</span></div>
          </div>
          <a className="scroll-cue" href="#about" aria-label="Scroll to about">
            <span>SCROLL TO EXPLORE</span><ArrowDown size={14} />
          </a>
        </section>

        <section className="intro-section section-wrap" id="about">
          <div className="section-label"><span>01</span> A LITTLE ABOUT ME</div>
          <div className="intro-content">
            <h2>Leadership is<br />a <span className="serif-accent">team sport.</span></h2>
            <div className="intro-copy">
              <p>
                I’m {profile.name}, a software engineering tech lead with two decades of
                experience across financial data platforms, global payments and core
                banking mission-critical systems.
              </p>
              <p>
                At JPMorgan Chase, I manage data engineering for Intraday Liquidity:
                platforms processing 100M+ daily events from more than 110 feeds. My work
                spans strategy, resilient architecture, cloud modernization and
                responsible experimentation with AI Agents.
              </p>
              <a className="underlined-link" href={links.linkedin} target="_blank" rel="noreferrer">
                More about me on LinkedIn <ArrowUpRight size={14} />
              </a>
            </div>
          </div>
          <div className="values-strip">
            <div className="value-item"><strong>20<span>+</span></strong><label>YEARS IN ENGINEERING</label></div>
            <div className="value-item"><strong>100<span>M+</span></strong><label>DAILY EVENTS PROCESSED</label></div>
            <div className="value-item"><strong>15<span>+</span></strong><label>ENGINEERS LED</label></div>
            <div className="value-item"><strong>110<span>+</span></strong><label>UPSTREAM FEEDS</label></div>
          </div>
        </section>

        <section className="journey-section section-wrap" id="journey">
          <div className="section-label"><span>02</span> THE CAREER JOURNEY</div>
          <div className="journey-heading">
            <h2>Experience,<br /><span className="serif-accent">in motion.</span></h2>
            <p>A career isn’t a straight line. It’s a series of teams, challenges and ideas that shape how you lead.</p>
          </div>
          {profile.career.length > 0 ? (
            <div className="career-list">
              {profile.career.map((entry, index) => (
                <article className="career-entry" key={`${entry.company}-${entry.period}`}>
                  <div className="career-index">0{index + 1}</div>
                  <div className="career-period">{entry.period}</div>
                  <div className="career-details">
                    <h3>{entry.role}</h3>
                    <div className="career-company"><BriefcaseBusiness size={14} /> {entry.company}</div>
                    <p>{entry.summary}</p>
                  </div>
                  <ArrowUpRight className="career-arrow" size={18} />
                </article>
              ))}
            </div>
          ) : (
            <div className="journey-placeholder">
              <div className="placeholder-icon"><Code2 size={20} /></div>
              <div>
                <strong>Your story, thoughtfully told.</strong>
                <p>Career milestones are being prepared for this space. In the meantime, explore my professional background on LinkedIn.</p>
              </div>
              <a href={links.linkedin} target="_blank" rel="noreferrer" aria-label="View my LinkedIn profile">
                <ArrowUpRight size={18} />
              </a>
            </div>
          )}
          {profile.focus.length > 0 && (
            <div className="focus-tags">
              {profile.focus.map((item) => <span key={item}>{item}</span>)}
            </div>
          )}
        </section>

        <section className="work-section section-wrap" id="work">
          <div className="section-label"><span>03</span> SELECTED WORK</div>
          <div className="work-heading">
            <h2>A few things<br />I’ve <span className="serif-accent">been building.</span></h2>
            <a className="underlined-link" href={links.github} target="_blank" rel="noreferrer">
              All projects on GitHub <ArrowUpRight size={14} />
            </a>
          </div>
          <div className="project-grid">
            {projects.map((project) => (
              <a
                className={`project-card ${project.className}`}
                href={project.href}
                key={project.name}
                target="_blank"
                rel="noreferrer"
              >
                <div className="project-topline"><span>PROJECT / {project.number}</span><MoveUpRight size={17} /></div>
                <div className="project-graphic" aria-hidden="true">
                  {project.visual === "avatar" ? (
                    <div className="avatar-graphic">
                      <span className="avatar-orbit avatar-orbit--a" />
                      <span className="avatar-orbit avatar-orbit--b" />
                      <span className="avatar-core">a<span>.</span></span>
                      <span className="graphic-caption">A MORE HUMAN INTERFACE</span>
                    </div>
                  ) : project.visual === "website" ? (
                    <div className="stack-graphic">
                      <span className="project-icon project-icon--laptop"><Laptop size={39} strokeWidth={1.3} /></span>
                      <span className="graphic-caption">A DIGITAL HOME FOR WHAT’S NEXT</span>
                    </div>
                  ) : project.visual === "modern-java" ? (
                    <div className="stack-graphic">
                      <span className="project-code-mark">J<span>.</span></span>
                      <span className="graphic-caption">LANGUAGE FEATURES · 09 — 25</span>
                    </div>
                  ) : project.visual === "mobile" ? (
                    <div className="stack-graphic">
                      <span className="project-icon project-icon--mobile"><Smartphone size={40} strokeWidth={1.3} /></span>
                      <span className="graphic-caption">A MOMENT OF DAILY REFLECTION</span>
                    </div>
                  ) : (
                    <div className="stack-graphic">
                      <span className="project-icon project-icon--coffee"><Coffee size={40} strokeWidth={1.3} /></span>
                      <span className="project-code-mark project-code-mark--small">8</span>
                      <span className="graphic-caption">JAVA 8 · BUILT WITH MAVEN</span>
                    </div>
                  )}
                </div>
                <div className="project-info">
                  <div><h3>{project.name}</h3><p>{project.description}</p></div>
                  <ArrowRight size={19} />
                </div>
                <div className="project-language">{project.language}</div>
              </a>
            ))}
          </div>
          <p className="project-footnote">A small selection from my GitHub. More ideas are always in progress.</p>
        </section>

        <section className="contact-section section-wrap" id="contact">
          <div className="contact-topline"><span>04 / OPEN CHANNEL</span><span><span className="status-dot" /> GOOD CONVERSATIONS WELCOME</span></div>
          <div className="contact-main">
            <div><div className="section-label"><span>LET’S TALK</span></div><h2>Have a good<br />one in mind<span className="accent">?</span></h2></div>
            <div className="contact-side">
              <p>Always interested in thoughtful conversations about technology, leadership and what we can build next.</p>
              <a className="button button--lime" href={links.email}>
                Send me an email <ArrowUpRight size={17} />
              </a>
            </div>
          </div>
          <div className="contact-links">
            <a href={links.email}><Mail size={16} /> martis.praful@gmail.com <ArrowUpRight size={13} /></a>
            <a href={links.github} target="_blank" rel="noreferrer"><Github size={16} /> GitHub <ArrowUpRight size={13} /></a>
            <a href={links.linkedin} target="_blank" rel="noreferrer"><Linkedin size={16} /> LinkedIn <ArrowUpRight size={13} /></a>
            <a href={links.linkedin} target="_blank" rel="noreferrer"><BriefcaseBusiness size={16} /> Experience <ArrowUpRight size={13} /></a>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <a className="wordmark" href="#home">Praful Martis<span>.</span></a>
        <span>© {new Date().getFullYear()} {profile.name}. Built with intent.</span>
        <span className={`api-status api-status--${apiState}`}>
          {apiState === "connected" ? <Check size={12} /> : <span className="api-status-dot" />}
          {apiState === "connected" ? "PROFILE API CONNECTED" : apiState === "preview" ? "LOCAL PREVIEW" : "CONNECTING"}
        </span>
        <a className="back-top" href="#home">BACK TO TOP <ArrowUpRight size={13} /></a>
      </footer>
      <DigitalTwinChat />
    </>
  );
}

export default App;
