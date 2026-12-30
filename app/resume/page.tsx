/* eslint-disable @next/next/no-html-link-for-pages -- Full navigation releases the garden renderer. */
import { Styles } from '../_garden/Reader'

export const metadata = {
  title: 'Résumé — Linda Deng',
  description: 'Linda Deng’s experience in AI product management, architecture and design engineering.',
}

const email = 'linda_deng@mde.harvard.edu'
const pdf = '/resume/Linda-Deng-Resume.pdf'

export default function Resume() {
  return (
    <>
      <Styles names={['detail', 'resume']} />
      <main className="cv">
        <div className="cv-garden">
          <div className="cv-wrap">
            <div className="cv-bar">
              <a className="cv-back" href="/">
                <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="2.6" aria-hidden="true">
                  <path d="M2 30V2H30V30M8 30V8H24V30M14 30V14H18V30" />
                </svg>
                Sun Garden
              </a>
              <a className="cv-download" href={pdf} download="Linda-Deng-Resume.pdf">
                Download PDF <span aria-hidden="true">↓</span>
              </a>
            </div>
            <h1>Linda Deng</h1>
            <p className="cv-role">AI Product Management</p>
            <div className="cv-links">
              <a href={'mailto:' + email}>{email}</a>
              <a href="https://www.linkedin.com/in/linda-deng-4368b23b7/" target="_blank" rel="noopener">LinkedIn ↗</a>
              <a href={pdf} target="_blank" rel="noopener">View PDF ↗</a>
            </div>
          </div>
        </div>
        <div className="cv-wrap cv-paper">
          <h2>Profile</h2>
          <div>
            <p>I’m Linda (Xiangyi) Deng, a Master in Design Engineering student at Harvard. My work spans AI analytics, tangible interfaces and architecture.</p>
            <p className="cv-position">Seeking a Summer 2027 AI PM internship · Cambridge, MA</p>
          </div>
          <h2>Experience</h2>
          <div>
            <article>
              <h3>Z.AI <small>Apr – Jul 2026</small></h3>
              <p className="cv-position">AI Product Management Intern · Beijing, China</p>
              <p>I led an internal analytics product for the MaaS business development team from discovery through rollout. I defined the MVP, built a working demo and tested the import, validation and pricing workflows with the team.</p>
              <p>I also organized playbooks and data definitions into a knowledge base for the team’s AI agent.</p>
              <a href="/work/maas-profit-analyzer">MaaS Profit Analyzer ↗</a>
            </article>
            <article>
              <h3>MAD Architects <small>Sep 2023 – Mar 2026</small></h3>
              <p className="cv-position">Architectural Designer &amp; Sustainability Specialist · Los Angeles, CA</p>
              <p>On projects including the Lucas Museum of Narrative Art, I worked with clients, architects and engineers to turn constraints into prototypes. I developed a framework for comparing design options by user experience, feasibility and sustainability.</p>
            </article>

          </div>
          <h2>Selected work</h2>
          <div>
            <article>
              <h3><a href="/work/alan">ALAN ↗</a> <small>Harvard SEAS · 2026</small></h3>
              <p>I designed and tested a 3D web experience that helps people compare light pollution and interpret spectral data.</p>
            </article>
            <article>
              <h3>Negotiation Support AI <small>Harvard SEAS · In progress</small></h3>
              <p>I mapped how people prepare for financial portfolio negotiations and designed a multi-agent application that keeps users involved at key decision points.</p>
            </article>
            <article>
              <h3>Tangible Interfaces <small>MIT Media Lab · In progress</small></h3>
              <p>I’m prototyping ways to connect physical inputs with digital feedback so people can return to an idea over time.</p>
            </article>

          </div>
          <h2>Education</h2>
          <div>
            <article>
              <h3>Harvard University <small>2026 – May 2028 (expected)</small></h3>
              <p>Master in Design Engineering · SEAS + GSD</p>
            </article>
            <article>
              <h3>Columbia University <small>2022 – 2023</small></h3>
              <p>M.S. in Advanced Architectural Technology</p>
            </article>
            <article>
              <h3>University of Southern California <small>2017 – 2022</small></h3>
              <p>B.Arch, magna cum laude · Minors in Data Analytics and 3D Animation</p>
            </article>
          </div>
          <h2>Skills</h2>
          <dl>
            <dt>Product</dt><dd>Discovery, requirements, MVP prioritization, stakeholder alignment, analytics</dd>
            <dt>Design</dt><dd>Figma, user flows, interaction design, component systems, rapid prototyping</dd>
            <dt>Technical</dt><dd>Python, SQL, JavaScript, Flask, SQLite, p5.js</dd>
            <dt>Languages</dt><dd>English, Mandarin Chinese</dd>
          </dl>
          <div className="cv-links">
            <a href="/work">← Project index</a>
            <a href="https://lindaxiangyideng.com/">lindaxiangyideng.com ↗</a>
          </div>
        </div>
      </main>
    </>
  )
}
