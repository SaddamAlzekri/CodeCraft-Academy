import { Link } from "react-router";
import "./about.css";

function About() {
  return (
    <div className="about-container">
      {/* 1. Hero Section */}
      <section className="about-hero">
        <div className="about-badge">
          <span className="badge-glow" />
          ✦ Welcoming Our First Cohort • Platform Launch 2026
        </div>

        <h1 className="about-title">
          Crafting the Future of <span className="highlight-text">Practical Code</span>
        </h1>

        <p className="about-subtitle">
          Welcome to CodeCraft Academy. We built this platform from the ground up with one simple, 
          uncompromising belief: software engineering cannot be learned by just watching—it must be crafted by hand.
        </p>

        {/* Launch Illustration Area */}
        <div className="about-hero-visual" aria-hidden="true">
          <div className="visual-glow-bg" />
          <div className="visual-laptop">
            <div className="laptop-screen">
              <div className="screen-dots">
                <i /> <i /> <i />
              </div>
              <div className="code-editor">
                <span className="code-keyword">const</span> <span className="code-function">academy</span> = <span className="code-keyword">new</span> <span className="code-class">CodeCraft</span>();<br />
                <span className="code-function">academy</span>.<span className="code-method">launch</span>({`{ cohort: 1, learningByDoing: true }`});<br />
                <span className="code-comment">// Ready to build real projects...</span>
              </div>
            </div>
            <div className="laptop-base" />
          </div>
          <div className="floating-elements">
            <span className="floating-rocket">🚀</span>
            <span className="floating-tag">{"</>"}</span>
            <span className="floating-cap">🎓</span>
            <span className="floating-book">📖</span>
          </div>
        </div>
      </section>

      {/* 2. Why We Created CodeCraft Card */}
      <section className="about-origin-section">
        <div className="origin-card">
          <span className="origin-tag">OUR ORIGIN</span>
          <h2>Why We Created CodeCraft Academy</h2>
          <p>
            Most coding courses offer passive video viewing with fragmented exercises. We founded CodeCraft to break this cycle: 
            providing a seamless, project-first ecosystem where every single lesson culminates in building a production-ready application. 
            We are starting today to build the most practical learning community on the web.
          </p>
        </div>
      </section>

      {/* 3. Mission & Vision */}
      <section className="about-mission-vision">
        <h2 className="section-title">Mission & Vision</h2>
        <div className="mv-grid">
          <div className="mv-card mission-card">
            <div className="mv-icon">🎯</div>
            <h3>Our Mission</h3>
            <p>
              To democratize elite, production-grade software education. We provide accessible, structured, 
              and deeply practical learning paths that empower aspiring developers to transition from writing 
              lines of code to engineering complete real-world systems.
            </p>
          </div>

          <div className="mv-card vision-card">
            <div className="mv-icon">👁</div>
            <h3>Our Vision</h3>
            <p>
              To become the global standard for self-paced, hands-on engineering training—where learning to code 
              is synonymous with building real products, launching real projects, and proving true technical mastery.
            </p>
          </div>
        </div>
      </section>

      {/* 4. Platform Launch Goals */}
      <section className="about-goals-section">
        <h2 className="section-title">Our Launch Goals</h2>
        <p className="section-subtitle">What we promise to deliver from day one</p>

        <div className="goals-grid">
          <div className="goal-card">
            <div className="goal-icon">💻</div>
            <h3>1. 100% Project-Driven Curriculum</h3>
            <p>
              No theoretical dead-ends. Every course leads to a tangible, deployable project that you can add 
              straight to your portfolio.
            </p>
          </div>

          <div className="goal-card">
            <div className="goal-icon">🏆</div>
            <h3>2. Real Engineering Workflows</h3>
            <p>
              Learn modern tools, Git workflows, clean code principles, and testing methods used by top-tier engineering teams.
            </p>
          </div>

          <div className="goal-card">
            <div className="goal-icon">🌐</div>
            <h3>3. Thriving Peer Ecosystem</h3>
            <p>
              Be part of our founding cohort. Collaborate, review code, solve challenges together, and grow with early adopters.
            </p>
          </div>
        </div>
      </section>

      {/* 5. Commitment Note */}
      <div className="about-commitment-box">
        <span className="commitment-check">✓</span>
        <div>
          <strong>OUR COMMITMENT:</strong> Every lesson, challenge, and project has been crafted, tested, and vetted 
          for maximum practical value. We are launching with focused, high-impact paths, and we will continuously 
          evolve based directly on your feedback.
        </div>
      </div>

      {/* 6. Call to Action Banner */}
      <section className="about-cta-banner">
        <h2>Join Our Founding Cohort Today</h2>
        <p>The best time to start building is now. Explore our launch paths and start your coding journey.</p>
        <div className="cta-actions">
          <Link to="/courses" className="about-btn-primary">
            Explore Launch Courses →
          </Link>
          <Link to="/courses" className="about-btn-secondary">
            View Learning Paths
          </Link>
        </div>
      </section>
    </div>
  );
}

export default About;
