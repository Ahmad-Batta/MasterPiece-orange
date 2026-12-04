import { useTranslation } from 'react-i18next';
import { cleanCvDisplayText, cleanSkillItem, isCvHeading } from '../utils/cvStudio';
import './cvPaper.css';

const links = ['linkedin_url', 'github_url', 'portfolio_url'];
const joined = (...values) => values.map(cleanCvDisplayText).filter(Boolean).join(' · ');
const sectionOrder = ['education', 'skills_grouped', 'experience', 'projects', 'certifications', 'languages'];

function Section({ title, children }) {
  return <section className="cv-paper-section"><h2>{title}</h2>{children}</section>;
}

function WebLink({ value }) {
  return /^https?:\/\/[^\s]+$/i.test(value) ? <a href={value}>{value}</a> : <span>{value}</span>;
}

export default function CvPreview({ draft, paperRef }) {
  const { t, i18n } = useTranslation();
  const fields = (key) => t(`cvStudio.fields.${key}`);
  const sections = (key) => t(`cvStudio.sections.${key}`);
  return (
    <article className="cv-paper" lang={i18n.resolvedLanguage} dir={i18n.dir()} ref={paperRef}>
      <header>
        {draft.showPhoto && draft.image_url && <img src={draft.image_url} alt="" />}
        <h1 dir="auto">{draft.name.trim() || t('cvStudio.unnamed')}</h1>
        {draft.headline && <p dir="auto"><strong>{draft.headline}</strong></p>}
        <p>{[draft.city, draft.email, draft.phone].filter(Boolean).map((value, index) => <span className="cv-paper-contact" key={index} dir="auto">{value}</span>)}</p>
        <p>{links.filter((key) => draft[key]).map((key) => <span className="cv-paper-contact" key={key} dir="ltr"><WebLink value={draft[key]} /></span>)}</p>
      </header>
      {draft.bio.trim() && <Section title={sections('bio')}><p dir="auto">{draft.bio}</p></Section>}
      {sectionOrder.map((section) => {
        const entries = draft[section].filter(({ id, current, ...row }) => {
          if (isCvHeading(row.title)) return false;
          if (section === 'skills_grouped') {
            return row.items.map(cleanSkillItem).some((item) => item && !isCvHeading(item));
          }
          return Object.values(row).some((value) => Array.isArray(value) ? value.some((item) => item.trim()) : value.trim());
        });
        if (!entries.length) return null;
        if (section === 'skills_grouped') return <Section key={section} title={sections(section)}>
          <div className="cv-paper-skills">{entries.map((row) => {
            const items = row.items.map(cleanSkillItem).filter((item) => item && !isCvHeading(item));
            if (!items.length) return null;
            const category = cleanCvDisplayText(row.category);
            const showCategory = category && category.toLowerCase() !== 'skills' && category !== sections(section);
            return <div className="cv-paper-skill-group" key={row.id} dir="auto">
              {showCategory && <strong>{category}</strong>}
              <div className="cv-paper-skill-items">{items.map((item, index) => <span key={`${item}-${index}`}>{item}</span>)}</div>
            </div>;
          })}</div>
        </Section>;
        return <Section key={section} title={sections(section)}>
          {entries.map((row) => {
            const title = cleanCvDisplayText(row.title || row.institution || row.category || row.language);
            if (!title || isCvHeading(title)) return null;
            const details = joined(row.organization, row.degree, row.field, row.location, row.tools, row.issuer, row.proficiency);
            const dates = cleanCvDisplayText(row.date_range || row.year || [row.start_date, row.current ? t('cvStudio.present') : row.end_date].filter(Boolean).join(' – ')).replace(/^[–-]+|[–-]+$/gu, '').trim();
            const bullets = (row.bullets || []).map(cleanCvDisplayText).filter(Boolean);
            return <div className="cv-paper-entry" key={row.id}>
              <div className="cv-paper-entry-heading">
                <p dir="auto"><strong>{title}</strong></p>
                {dates && <em dir="auto">{dates}</em>}
              </div>
              {details && <p className="cv-paper-entry-detail" dir="auto">{details}</p>}
              {row.honors && <p dir="auto">{fields('honors')} · {cleanCvDisplayText(row.honors)}</p>}
              {row.details && cleanCvDisplayText(row.details) && <p dir="auto">{cleanCvDisplayText(row.details)}</p>}
              {row.url && <p dir="ltr"><WebLink value={row.url} /></p>}
              {bullets.length > 0 && <ul>{bullets.map((line, index) => <li key={index} dir="auto">{line}</li>)}</ul>}
            </div>;
          })}
        </Section>;
      })}
    </article>
  );
}
