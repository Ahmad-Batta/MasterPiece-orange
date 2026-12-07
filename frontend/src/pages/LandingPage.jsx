import { useEffect, useRef } from 'react';
import { ArrowUpRight, BookOpen, BriefcaseBusiness, CheckCircle2, GraduationCap } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Footer from '../components/Footer';
import { dashboardPath, useAuth } from '../context/AuthContext';

gsap.registerPlugin(ScrollTrigger);

const studentSteps = [
  { key: 'major', Icon: GraduationCap },
  { key: 'plan', Icon: BookOpen },
  { key: 'recommendations', Icon: CheckCircle2 },
  { key: 'opportunities', Icon: BriefcaseBusiness },
];

export default function LandingPage() {
  const { t } = useTranslation();
  const { session } = useAuth();
  const pageRef = useRef(null);
  const photoRef = useRef(null);

  useEffect(() => {
    if (!pageRef.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const context = gsap.context(() => {
      gsap.fromTo('.hero-entrance', { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.6, stagger: 0.1 });
      gsap.to(photoRef.current, { scale: 1.1, yPercent: 4, ease: 'none', scrollTrigger: { trigger: '.photo-hero', start: 'top top', end: 'bottom top', scrub: true } });
      gsap.utils.toArray('.gsap-reveal').forEach((element) => {
        gsap.fromTo(element, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.55, scrollTrigger: { trigger: element, start: 'top 90%', once: true } });
      });
    }, pageRef);
    return () => context.revert();
  }, []);

  const studentDestination = session?.role === 'seeker' ? '/seeker/profile' : session ? dashboardPath(session.role) : '/register?role=seeker';
  const providerDestination = session?.role === 'company' ? '/company/profile' : session ? dashboardPath(session.role) : '/register?role=company';

  return <><main id="main-content" ref={pageRef}>
    <section className="photo-hero relative -mt-16 min-h-[100svh] overflow-hidden bg-[#2B362E] pt-16 text-[#FAF9F5]">
      <img ref={photoRef} className="photo-hero__image pointer-events-none absolute inset-0 h-full w-full object-cover" src="https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=2000&q=85" alt="" aria-hidden="true" fetchPriority="high" onError={(event) => { event.currentTarget.style.display = 'none'; }} />
      <div className="photo-overlay pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="relative mx-auto flex min-h-[calc(100svh-4rem)] max-w-7xl flex-col items-center justify-center px-4 py-12 text-center sm:px-6 lg:px-8">
        <p className="hero-entrance rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-medium backdrop-blur-md">{t('landing.eyebrow')}</p>
        <h1 className="hero-entrance mt-6 max-w-3xl font-hero text-4xl font-semibold tracking-tight sm:text-5xl">{t('landing.heroTitle')}</h1>
        <p className="hero-entrance mt-6 max-w-prose text-sm leading-relaxed text-[#FAF9F5]/90 sm:text-base">{t('landing.heroBody')}</p>
        <div className="hero-entrance mt-8 flex flex-wrap justify-center gap-4"><Link className="button-primary" to={studentDestination}>{t('landing.studentCta')}<ArrowUpRight className="h-4 w-4 rtl:rotate-180" strokeWidth={1.75} aria-hidden="true" /></Link><Link className="button-secondary" to="/opportunities">{t('landing.browseCta')}</Link></div>
      </div>
    </section>
    <section id="how-it-works" className="bg-[#FAF9F5] py-12 sm:py-16"><div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"><div className="gsap-reveal mb-8 max-w-prose"><p className="text-xs font-semibold text-[#A37E5E]">{t('landing.studentEyebrow')}</p><h2 className="section-title mt-3">{t('landing.studentTitle')}</h2><p className="mt-4 text-sm leading-relaxed text-[#1C221E]/75">{t('landing.studentBody')}</p></div><div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">{studentSteps.map(({ key, Icon }) => <article key={key} className="gsap-reveal surface-card flex flex-col gap-4"><Icon className="h-7 w-7 text-[#A37E5E]" strokeWidth={1.75} aria-hidden="true" /><h3 className="text-lg font-semibold text-[#2B362E]">{t(`landing.steps.${key}.title`)}</h3><p className="text-sm leading-relaxed text-[#1C221E]/75">{t(`landing.steps.${key}.body`)}</p></article>)}</div><Link className="button-primary mt-8" to={studentDestination}>{t('landing.studentCta')}</Link></div></section>
    <section id="jobs" className="bg-white py-12 sm:py-16"><div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"><div className="gsap-reveal grid items-center gap-8 lg:grid-cols-2"><div><p className="text-xs font-semibold text-[#A37E5E]">{t('landing.opportunitiesEyebrow')}</p><h2 className="section-title mt-3">{t('landing.opportunitiesTitle')}</h2><p className="mt-4 max-w-prose text-sm leading-relaxed text-[#1C221E]/75">{t('landing.opportunitiesBody')}</p><Link className="button-primary mt-6" to="/opportunities">{t('landing.browseCta')}<ArrowUpRight className="h-4 w-4 rtl:rotate-180" strokeWidth={1.75} aria-hidden="true" /></Link></div><div className="grid gap-6 sm:grid-cols-2"><article className="surface-card"><BriefcaseBusiness className="h-7 w-7 text-[#A37E5E]" strokeWidth={1.75} aria-hidden="true" /><h3 className="mt-4 text-lg font-semibold">{t('landing.internshipTitle')}</h3><p className="mt-2 text-sm leading-relaxed text-[#1C221E]/75">{t('landing.internshipBody')}</p></article><article className="surface-card"><BookOpen className="h-7 w-7 text-[#A37E5E]" strokeWidth={1.75} aria-hidden="true" /><h3 className="mt-4 text-lg font-semibold">{t('landing.courseTitle')}</h3><p className="mt-2 text-sm leading-relaxed text-[#1C221E]/75">{t('landing.courseBody')}</p></article></div></div></div></section>
    <section id="companies" className="bg-[#FAF9F5] py-12 sm:py-16"><div className="gsap-reveal mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"><p className="text-xs font-semibold text-[#A37E5E]">{t('landing.providerEyebrow')}</p><h2 className="section-title mt-3">{t('landing.providerTitle')}</h2><p className="mt-4 max-w-prose text-sm leading-relaxed text-[#1C221E]/75">{t('landing.providerBody')}</p><Link className="button-primary mt-6" to={providerDestination}>{t('landing.providerCta')}<ArrowUpRight className="h-4 w-4 rtl:rotate-180" strokeWidth={1.75} aria-hidden="true" /></Link></div></section>
  </main><Footer /></>;
}
