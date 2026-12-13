import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUpRight, BookOpen, BriefcaseBusiness, CheckCircle2, GraduationCap, Pause, Play, Sparkles } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Footer from '../components/Footer';
import { dashboardPath, useAuth } from '../context/AuthContext';
import studentsTechWorkshop from '../assets/students-tech-workshop-wide.jpg';
import studentsTechWorkshopMobile from '../assets/students-tech-workshop-mobile.jpg';

gsap.registerPlugin(ScrollTrigger);

const studentSteps = [
  { key: 'major', Icon: GraduationCap },
  { key: 'plan', Icon: BookOpen },
  { key: 'recommendations', Icon: CheckCircle2 },
  { key: 'opportunities', Icon: BriefcaseBusiness },
];

const metrics = ['courses', 'free', 'turnaround', 'satisfaction'];
const stories = ['training', 'courses', 'planning'];
const marqueeItems = ['tech', 'courses', 'freeTraining', 'studyPlan'];
const specializations = ['ai', 'cs', 'se', 'cyber', 'data_ml', 'cis'];

export default function LandingPage() {
  const { t } = useTranslation();
  const { session } = useAuth();
  const location = useLocation();
  const pageRef = useRef(null);
  const photoRef = useRef(null);
  const videoRef = useRef(null);
  const [videoFailed, setVideoFailed] = useState(false);
  const [videoPlaying, setVideoPlaying] = useState(false);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) videoRef.current?.pause();
  }, []);

  useEffect(() => {
    if (!location.hash) return;
    const section = document.getElementById(location.hash.slice(1));
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    section?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
  }, [location.hash]);

  function toggleVideo() {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play().then(() => setVideoPlaying(true)).catch(() => setVideoPlaying(false));
    } else {
      video.pause();
      setVideoPlaying(false);
    }
  }

  function scrollToContent() {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.getElementById('landing-next')?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
  }

  useEffect(() => {
    if (!pageRef.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const context = gsap.context(() => {
      gsap.fromTo('.hero-entrance', { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.6, stagger: 0.1 });
      gsap.to(photoRef.current, { scale: 1.02, yPercent: 1, ease: 'none', scrollTrigger: { trigger: '.photo-hero', start: 'top top', end: 'bottom top', scrub: true } });
      gsap.utils.toArray('.gsap-reveal').forEach((element) => {
        gsap.fromTo(element, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.55, scrollTrigger: { trigger: element, start: 'top 90%', once: true } });
      });
    }, pageRef);
    return () => context.revert();
  }, []);

  const studentDestination = session?.role === 'seeker' ? '/seeker/profile' : session ? dashboardPath(session.role) : '/register?role=seeker';
  const providerDestination = session?.role === 'company' ? '/company/profile' : session ? dashboardPath(session.role) : '/register?role=company';

  return <><main id="main-content" ref={pageRef}>
    <section className="photo-hero relative min-h-[calc(100svh-4rem)] overflow-hidden bg-[#2B362E] text-[#FAF9F5]">
      <picture className="pointer-events-none absolute inset-0 block h-full w-full">
        <source media="(max-width: 639px)" srcSet={studentsTechWorkshopMobile} />
        <img ref={photoRef} className="photo-hero__image h-full w-full object-cover object-center" src={studentsTechWorkshop} alt="" aria-hidden="true" fetchPriority="high" onError={(event) => { event.currentTarget.style.display = 'none'; }} />
      </picture>
      {!videoFailed && <video ref={videoRef} className="pointer-events-none absolute inset-0 h-full w-full object-cover" autoPlay muted loop playsInline preload="metadata" poster={studentsTechWorkshop} aria-hidden="true" onPlay={() => setVideoPlaying(true)} onPause={() => setVideoPlaying(false)} onError={() => setVideoFailed(true)}><source src="/videos/hero-bg.mp4" type="video/mp4" /></video>}
      <div className="hero-video-overlay pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="relative mx-auto flex min-h-[calc(100svh-4rem)] max-w-7xl flex-col justify-between px-6 py-8 sm:px-8 lg:px-12">
        <div className="flex flex-1 items-center py-8">
          <div className="max-w-2xl text-start">
            <p className="hero-entrance inline-flex items-center gap-2 rounded-full border border-[#A37E5E] bg-[#A37E5E] px-4 py-2 text-xs font-semibold text-white"><Sparkles className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />{t('landing.heroEyebrow')}</p>
            <h1 className="hero-entrance mt-6 font-hero text-4xl font-semibold tracking-tight sm:text-5xl"><span className="block">{t('landing.heroLineOne')}</span><span className="block">{t('landing.heroLineTwo')}</span></h1>
            <p className="hero-entrance mt-6 max-w-prose text-sm leading-relaxed text-[#FAF9F5]/90 sm:text-base">{t('landing.heroDescription')}</p>
            <div className="hero-entrance mt-8 flex flex-wrap gap-4"><Link className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#A37E5E] px-5 text-sm font-semibold text-white transition-opacity duration-150 hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E] focus-visible:ring-offset-2 focus-visible:ring-offset-[#2B362E]" to="/opportunities?type=internship">{t('landing.heroTrainingCta')}<ArrowUpRight className="h-4 w-4 rtl:rotate-180" strokeWidth={1.75} aria-hidden="true" /></Link><Link className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-white/40 bg-[#2B362E]/90 px-5 text-sm font-semibold text-white backdrop-blur-md transition-colors duration-150 hover:bg-[#1F2822] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E] focus-visible:ring-offset-2 focus-visible:ring-offset-[#2B362E]" to="/opportunities?type=course"><BookOpen className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />{t('landing.heroCoursesCta')}</Link></div>
          </div>
        </div>
        <div className="flex items-center gap-4 border-t border-white/20 pt-4">
          {!videoFailed && <button type="button" className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/30 bg-white/10 backdrop-blur-md transition-colors duration-150 hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E] focus-visible:ring-offset-2 focus-visible:ring-offset-[#2B362E]" onClick={toggleVideo} aria-label={t(videoPlaying ? 'landing.pauseVideo' : 'landing.playVideo')}>{videoPlaying ? <Pause className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" /> : <Play className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />}</button>}
          <button type="button" className="inline-flex h-10 items-center gap-2 rounded-lg px-2 text-xs font-medium transition-colors duration-150 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E] focus-visible:ring-offset-2 focus-visible:ring-offset-[#2B362E]" onClick={scrollToContent}>{t('landing.discoverMore')}<ArrowDown className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" /></button>
        </div>
      </div>
    </section>
    <section id="landing-next" className="overflow-hidden border-y border-[#E5E2D9] bg-[#FAF9F5] py-4" aria-label={t('landing.marquee.label')}>
      <div className="marquee-track flex w-max" dir="ltr">
        {[0, 1].map((copy) => <div key={copy} className="flex w-max shrink-0 items-center gap-4 pe-4" aria-hidden={copy === 1}>
          {marqueeItems.map((key) => <span key={key} className="shrink-0 whitespace-nowrap px-2.5 py-1.5 text-sm font-semibold text-[#2B362E]" dir="auto">
            <span className="me-2 inline-block h-1 w-1 rounded-full bg-[#A37E5E] align-middle" aria-hidden="true" />
            {key === 'freeTraining' && <><bdi dir="ltr" className="tabular-nums">100%</bdi>{' '}</>}
            {t(`landing.marquee.${key}`).trim()}
            {key === 'tech' && <>{' '}<bdi dir="ltr">CareerHub</bdi></>}
            {key === 'studyPlan' && <>{' '}<bdi dir="ltr">IT</bdi></>}
          </span>)}
        </div>)}
      </div>
    </section>
    <section aria-label={t('landing.metrics.label')} className="border-y border-[#E5E2D9] bg-white">
      <div className="mx-auto grid max-w-7xl grid-cols-2 px-4 sm:px-6 lg:grid-cols-4 lg:px-8">
        {metrics.map((key) => <div key={key} className="border-b border-[#E5E2D9] px-4 py-8 text-center even:border-s sm:py-10 lg:border-b-0 lg:border-s lg:first:border-s-0">
          <p className="text-3xl font-bold tabular-nums text-[#2B362E] sm:text-4xl" dir="ltr">{t(`landing.metrics.${key}.value`)}</p>
          <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-[#1C221E]/65">{t(`landing.metrics.${key}.label`)}</p>
        </div>)}
      </div>
    </section>
    <section className="bg-[#FAF9F5] py-12 sm:py-16" aria-labelledby="landing-paths-title"><div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"><p className="text-xs font-semibold text-[#A37E5E]">{t('landing.pathsEyebrow')}</p><h2 id="landing-paths-title" className="section-title mt-3">{t('landing.pathsTitle')}</h2><div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{specializations.map((key) => <div key={key} className="rounded-xl border border-[#E5E2D9] bg-white p-6 text-sm font-semibold text-[#2B362E]">{t(`admin.charts.specializations.${key}`)}</div>)}</div></div></section>
    <section id="how-it-works" className="bg-[#FAF9F5] py-12 sm:py-16"><div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"><div className="gsap-reveal mb-8 max-w-prose"><p className="text-xs font-semibold text-[#A37E5E]">{t('landing.studentEyebrow')}</p><h2 className="section-title mt-3">{t('landing.studentTitle')}</h2><p className="mt-4 text-sm leading-relaxed text-[#1C221E]/75">{t('landing.studentBody')}</p></div><div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">{studentSteps.map(({ key, Icon }) => <article key={key} className="gsap-reveal surface-card flex flex-col gap-4"><Icon className="h-7 w-7 text-[#A37E5E]" strokeWidth={1.75} aria-hidden="true" /><h3 className="text-lg font-semibold text-[#2B362E]">{t(`landing.steps.${key}.title`)}</h3><p className="text-sm leading-relaxed text-[#1C221E]/75">{t(`landing.steps.${key}.body`)}</p></article>)}</div><div className="mt-8 flex justify-center"><Link className="button-primary" to={studentDestination}>{t('landing.studentCta')}</Link></div></div></section>
    <section id="jobs" className="bg-white py-12 sm:py-16"><div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"><div className="gsap-reveal grid items-center gap-8 lg:grid-cols-2"><div><p className="text-xs font-semibold text-[#A37E5E]">{t('landing.opportunitiesEyebrow')}</p><h2 className="section-title mt-3">{t('landing.opportunitiesTitle')}</h2><p className="mt-4 max-w-prose text-sm leading-relaxed text-[#1C221E]/75">{t('landing.opportunitiesBody')}</p></div><div className="grid gap-6 sm:grid-cols-2"><article className="surface-card"><BriefcaseBusiness className="h-7 w-7 text-[#A37E5E]" strokeWidth={1.75} aria-hidden="true" /><h3 className="mt-4 text-lg font-semibold">{t('landing.internshipTitle')}</h3><p className="mt-2 text-sm leading-relaxed text-[#1C221E]/75">{t('landing.internshipBody')}</p></article><article className="surface-card"><BookOpen className="h-7 w-7 text-[#A37E5E]" strokeWidth={1.75} aria-hidden="true" /><h3 className="mt-4 text-lg font-semibold">{t('landing.courseTitle')}</h3><p className="mt-2 text-sm leading-relaxed text-[#1C221E]/75">{t('landing.courseBody')}</p></article></div></div><div className="mt-8 flex justify-center"><Link className="button-primary" to="/opportunities">{t('landing.browseCta')}<ArrowUpRight className="h-4 w-4 rtl:rotate-180" strokeWidth={1.75} aria-hidden="true" /></Link></div></div></section>
    <section id="companies" className="bg-[#FAF9F5] pb-10 pt-12"><div className="gsap-reveal mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"><div className="text-start"><p className="text-xs font-semibold text-[#A37E5E]">{t('landing.providerEyebrow')}</p><h2 className="section-title mt-3">{t('landing.providerTitle')}</h2><p className="mt-4 max-w-prose text-sm leading-relaxed text-[#1C221E]/75">{t('landing.providerBody')}</p></div><div className="mt-6 flex justify-center"><Link className="button-primary" to={providerDestination}>{t('landing.providerCta')}<ArrowUpRight className="h-4 w-4 rtl:rotate-180" strokeWidth={1.75} aria-hidden="true" /></Link></div></div></section>
    <section id="stories" className="bg-[#FAF9F5] pb-12 pt-0 sm:pb-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <p className="text-xs font-semibold uppercase text-[#A37E5E]">{t('landing.stories.eyebrow')}</p>
        <h2 className="section-title mt-3">{t('landing.stories.title')} <span className="text-[#A37E5E]">{t('landing.stories.highlight')}</span></h2>
        <p className="mt-3 text-sm text-[#1C221E]/65">{t('landing.stories.disclaimer')}</p>
        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {stories.map((key) => <article key={key} className="surface-card flex flex-col justify-between">
            <p className="text-sm leading-relaxed text-[#1C221E]" dir="auto">“{t(`landing.stories.${key}.quote`)}”</p>
            <div className="mt-6 flex items-center gap-4 border-t border-[#E5E2D9] pt-4">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#2B362E]/10 font-semibold text-[#2B362E]" aria-hidden="true">{t(`landing.stories.${key}.initials`)}</span>
              <div><p className="text-sm font-semibold text-[#2B362E]">{t(`landing.stories.${key}.name`)}</p><p className="text-xs text-[#1C221E]/65">{t(`landing.stories.${key}.caption`)}</p></div>
            </div>
          </article>)}
        </div>
      </div>
    </section>
  </main><Footer /></>;
}
