import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUpRight, BarChart3, BookOpen, BrainCircuit, BriefcaseBusiness, CheckCircle2, Code2, GitBranch, GraduationCap, Network, Pause, Play, ShieldCheck, Sparkles } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import api from '../api/axios';
import Button from '../components/Button';
import Footer from '../components/Footer';
import OpportunityCardInfo from '../components/OpportunityCardInfo';
import { dashboardPath, useAuth } from '../context/AuthContext';
import { getApiData, getApiItems } from '../utils/apiResponse';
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
const specializations = [
  { key: 'ai', Icon: BrainCircuit },
  { key: 'cs', Icon: Code2 },
  { key: 'se', Icon: GitBranch },
  { key: 'cyber', Icon: ShieldCheck },
  { key: 'data_ml', Icon: BarChart3 },
  { key: 'cis', Icon: Network },
];

function LandingOpportunities({ providerType }) {
  const { t } = useTranslation();
  const isCourse = providerType === 'course_provider';
  const Icon = isCourse ? BookOpen : BriefcaseBusiness;
  const titleKey = isCourse ? 'opportunities.coursesTitle' : 'opportunities.trainingsTitle';
  const bodyKey = isCourse ? 'opportunities.coursesIntro' : 'opportunities.trainingsIntro';
  const viewAllKey = isCourse ? 'seeker.overview.viewAllCourses' : 'seeker.overview.viewAllInternships';
  const listingPath = isCourse ? '/opportunities?type=course' : '/opportunities?type=internship';
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(false);
    api.get('/opportunities', { signal: controller.signal, params: { provider_type: providerType, per_page: 3 } })
      .then((response) => {
        if (!controller.signal.aborted) setItems(getApiItems(getApiData(response)));
      })
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [providerType, attempt]);

  let content;
  if (loading) {
    content = <div className="mt-8 grid gap-6 md:grid-cols-2 xl:grid-cols-3" aria-busy="true" aria-label={t('common.loading')}>
      {[0, 1, 2].map((index) => <div key={index} className="surface-card state-skeleton h-52" />)}
    </div>;
  } else if (error) {
    content = <div className="surface-card mt-8 flex flex-col items-start gap-4" role="alert">
      <p>{t('opportunities.loadError')}</p>
      <Button onClick={() => setAttempt((value) => value + 1)}>{t('jobs.retry')}</Button>
    </div>;
  } else if (items.length === 0) {
    content = <div className="empty-state mt-8">
      <Icon className="h-6 w-6 shrink-0 text-[#A37E5E]" strokeWidth={1.75} aria-hidden="true" />
      <p>{t('opportunities.emptyTitle')}</p>
    </div>;
  } else {
    content = <div className="mt-8 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
      {items.map((item) => <article key={item.id} className="surface-card flex min-w-0 flex-col gap-4">
        <OpportunityCardInfo item={item} compact showAction={false} />
        {item.description && <p className="line-clamp-3 text-sm leading-[1.75] text-[#1C221E]/75" dir="auto">{item.description}</p>}
        <Link className="button-secondary mt-auto self-start" to={`/opportunities/${item.id}`} state={{ opportunity: item }}>
          {t('opportunities.viewDetails')}
          <ArrowUpRight className="h-4 w-4 rtl:rotate-180" strokeWidth={1.75} aria-hidden="true" />
        </Link>
      </article>)}
    </div>;
  }

  return <section className={`py-12 sm:py-16 ${isCourse ? 'bg-[#FAF9F5]' : 'bg-white'}`} aria-labelledby={`landing-${providerType}-title`}>
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-prose">
          <h2 id={`landing-${providerType}-title`} className="section-title font-display">{t(titleKey)}</h2>
          <p className="mt-2 text-sm leading-[1.75] text-[#1C221E]/75 sm:text-base">{t(bodyKey)}</p>
        </div>
        <Link className="button-secondary" to={listingPath}>{t(viewAllKey)}<ArrowUpRight className="h-4 w-4 rtl:rotate-180" strokeWidth={1.75} aria-hidden="true" /></Link>
      </div>
      {content}
    </div>
  </section>;
}

export default function LandingPage() {
  const { t, i18n } = useTranslation();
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
    document.getElementById('landing-metrics')?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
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
        <img ref={photoRef} className="photo-hero__image h-full w-full object-cover object-center" src={studentsTechWorkshop} alt="" aria-hidden="true" fetchpriority="high" onError={(event) => { event.currentTarget.style.display = 'none'; }} />
      </picture>
      {!videoFailed && <video ref={videoRef} className="pointer-events-none absolute inset-0 h-full w-full object-cover" autoPlay muted loop playsInline preload="metadata" poster={studentsTechWorkshop} aria-hidden="true" onPlay={() => setVideoPlaying(true)} onPause={() => setVideoPlaying(false)} onError={() => setVideoFailed(true)}><source src="/videos/hero-bg.mp4" type="video/mp4" /></video>}
      <div className="hero-video-overlay pointer-events-none absolute inset-0" style={{ background: `linear-gradient(${i18n.language === 'ar' ? '270deg' : '90deg'}, rgba(22, 29, 25, 0.88) 0%, rgba(43, 54, 46, 0.62) 55%, rgba(22, 29, 25, 0.28) 100%)`, backdropFilter: 'blur(1.3px)' }} aria-hidden="true" />
      <div className="relative mx-auto flex min-h-[calc(100svh-4rem)] max-w-7xl flex-col justify-between px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-1 items-center py-12 sm:py-16">
          <div className="max-w-2xl text-start">
            <p className="hero-entrance inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold text-[#FAF9F5] backdrop-blur-md"><Sparkles className="h-4 w-4 text-[#A37E5E]" strokeWidth={1.75} aria-hidden="true" />{t('landing.heroEyebrow')}</p>
            <h1 className={`hero-entrance mt-8 font-hero text-4xl font-semibold tracking-tight sm:text-5xl ${i18n.language === 'ar' ? 'leading-snug' : 'leading-tight'}`}><span className="block">{t('landing.heroLineOne')}</span><span className="block">{t('landing.heroLineTwo')}</span></h1>
            <p className="hero-entrance mt-6 max-w-xl text-sm leading-relaxed text-[#FAF9F5] sm:text-base">{t('landing.heroDescription')}</p>
            <div className="hero-entrance mt-8 flex flex-wrap gap-4"><Link className="inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-[#A37E5E] bg-[#FAF9F5] px-5 text-sm font-medium text-[#2B362E] transition-colors duration-150 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E] focus-visible:ring-offset-2 focus-visible:ring-offset-[#2B362E]" to="/opportunities?type=internship">{t('landing.heroTrainingCta')}<ArrowUpRight className="h-4 w-4 rtl:rotate-180" strokeWidth={1.75} aria-hidden="true" /></Link><Link className="inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-white/40 bg-white/10 px-5 text-sm font-medium text-white backdrop-blur-md transition-colors duration-150 hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E] focus-visible:ring-offset-2 focus-visible:ring-offset-[#2B362E]" to="/opportunities?type=course"><BookOpen className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />{t('landing.heroCoursesCta')}</Link></div>
          </div>
        </div>
        <div className="flex items-center gap-4 border-t border-white/20 pt-4">
          {!videoFailed && <button type="button" className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/30 bg-white/10 backdrop-blur-md transition-colors duration-150 hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E] focus-visible:ring-offset-2 focus-visible:ring-offset-[#2B362E]" onClick={toggleVideo} aria-label={t(videoPlaying ? 'landing.pauseVideo' : 'landing.playVideo')}>{videoPlaying ? <Pause className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" /> : <Play className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />}</button>}
          <button type="button" className="inline-flex h-10 items-center gap-2 rounded-lg px-2 text-xs font-medium transition-colors duration-150 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E] focus-visible:ring-offset-2 focus-visible:ring-offset-[#2B362E]" onClick={scrollToContent}>{t('landing.discoverMore')}<ArrowDown className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" /></button>
        </div>
      </div>
    </section>
    <section id="landing-metrics" aria-label={t('landing.metrics.label')} className="border-y border-[#E5E2D9] bg-[#FAF9F5] py-12">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-4 px-4 sm:gap-6 sm:px-6 lg:grid-cols-4 lg:px-8">
        {metrics.map((key) => <div key={key} className="flex h-full flex-col items-center rounded-xl border border-[#E5E2D9] border-t-2 border-t-[#A37E5E] bg-white p-4 text-center shadow-sm sm:p-6">
          <p className="text-3xl font-semibold tabular-nums text-[#2B362E] sm:text-4xl" dir="ltr">{t(`landing.metrics.${key}.value`)}</p>
          <span className="mt-3 h-px w-8 bg-[#A37E5E]/60" aria-hidden="true" />
          <p className="mt-3 text-center text-sm font-medium leading-relaxed text-[#1C221E]/75">{t(`landing.metrics.${key}.label`)}</p>
        </div>)}
      </div>
    </section>
    <section className="bg-[#FAF9F5] py-10 sm:py-16" aria-labelledby="landing-paths-title">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <p className="text-xs font-semibold text-[#A37E5E]">{t('landing.pathsEyebrow')}</p>
        <h2 id="landing-paths-title" className="section-title mt-3">{t('landing.pathsTitle')}</h2>
        <div className="mt-6 grid gap-3 sm:mt-8 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
          {specializations.map(({ key, Icon }) => <div key={key} className="flex h-20 items-center gap-3 rounded-xl border border-[#E5E2D9] bg-white px-4 py-2 shadow-sm sm:gap-4 lg:h-24 lg:px-5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#A37E5E]/[0.12] text-[#A37E5E] lg:h-12 lg:w-12" aria-hidden="true"><Icon className="h-6 w-6" strokeWidth={1.75} /></span>
            <p className="text-start text-sm font-semibold leading-relaxed text-[#2B362E] sm:text-base">{t(`admin.charts.specializations.${key}`)}</p>
          </div>)}
        </div>
      </div>
    </section>
    <section id="how-it-works" className="border-t border-[#E5E2D9] bg-white py-8">
      <div className="mx-auto grid max-w-7xl gap-6 px-4 sm:px-6 lg:grid-cols-2 lg:items-center lg:gap-12 lg:px-8">
        <div className="gsap-reveal max-w-prose text-start">
          <p className="text-xs font-semibold text-[#A37E5E]">{t('landing.studentEyebrow')}</p>
          <h2 className="section-title mt-3 font-display">{t('landing.studentTitle')}</h2>
          <p className="mt-4 text-sm leading-[1.75] text-[#1C221E]/75 sm:text-base">{t('landing.studentBody')}</p>
          <Link className="button-primary mt-6" to={studentDestination}>{t('landing.studentCta')}</Link>
        </div>
        <div className="relative before:absolute before:bottom-5 before:start-5 before:top-5 before:w-px before:bg-[#A37E5E]/35">
          {studentSteps.map(({ key, Icon }) => <article key={key} className="gsap-reveal relative flex items-start gap-4 py-2">
            <span className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-[#A37E5E]/25 bg-white text-[#A37E5E]" aria-hidden="true"><Icon className="h-5 w-5" strokeWidth={1.75} /></span>
            <div><h3 className="text-base font-semibold leading-snug text-[#2B362E] sm:text-lg">{t(`landing.steps.${key}.title`)}</h3><p className="mt-1 text-sm leading-[1.75] text-[#1C221E]/75">{t(`landing.steps.${key}.body`)}</p></div>
          </article>)}
        </div>
      </div>
    </section>
    <section id="jobs" className="bg-[#FAF9F5] py-12 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="gsap-reveal flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-prose text-start"><p className="text-xs font-semibold text-[#A37E5E]">{t('landing.opportunitiesEyebrow')}</p><h2 className="section-title mt-3 font-display">{t('landing.opportunitiesTitle')}</h2><p className="mt-4 text-sm leading-[1.75] text-[#1C221E]/75 sm:text-base">{t('landing.opportunitiesBody')}</p></div>
          <Link className="button-primary shrink-0" to="/opportunities">{t('landing.browseCta')}<ArrowUpRight className="h-4 w-4 rtl:rotate-180" strokeWidth={1.75} aria-hidden="true" /></Link>
        </div>
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          <article className="gsap-reveal flex min-h-48 flex-col rounded-xl border border-[#E5E2D9] bg-white p-6 shadow-sm sm:p-8">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#2B362E]/10 text-[#2B362E]" aria-hidden="true"><BriefcaseBusiness className="h-6 w-6" strokeWidth={1.75} /></span>
            <h3 className="mt-6 text-base font-semibold text-[#2B362E] sm:text-lg">{t('landing.internshipTitle')}</h3>
            <p className="mt-2 max-w-prose text-sm leading-[1.75] text-[#1C221E]/75">{t('landing.internshipBody')}</p>
          </article>
          <article className="gsap-reveal flex min-h-48 flex-col rounded-xl border border-[#E5E2D9] bg-white p-6 shadow-sm sm:p-8">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#A37E5E]/[0.12] text-[#A37E5E]" aria-hidden="true"><BookOpen className="h-6 w-6" strokeWidth={1.75} /></span>
            <h3 className="mt-6 text-base font-semibold text-[#2B362E] sm:text-lg">{t('landing.courseTitle')}</h3>
            <p className="mt-2 max-w-prose text-sm leading-[1.75] text-[#1C221E]/75">{t('landing.courseBody')}</p>
          </article>
        </div>
      </div>
    </section>
    <LandingOpportunities providerType="internship_provider" />
    <LandingOpportunities providerType="course_provider" />
    <section id="companies" className="bg-[#2B362E] py-12 text-[#FAF9F5] sm:py-16">
      <div className="gsap-reveal mx-auto flex max-w-7xl flex-col items-start justify-between gap-8 px-4 sm:px-6 lg:flex-row lg:items-end lg:gap-12 lg:px-8">
        <div className="max-w-prose border-s-2 border-[#A37E5E] ps-6 text-start">
          <p className="text-xs font-semibold text-[#FAF9F5]/75">{t('landing.providerEyebrow')}</p>
          <h2 className="mt-3 font-display text-2xl font-semibold leading-snug sm:text-3xl">{t('landing.providerTitle')}</h2>
          <p className="mt-4 text-sm leading-[1.75] text-[#FAF9F5]/85 sm:text-base">{t('landing.providerBody')}</p>
        </div>
        <Link className="inline-flex h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#FAF9F5] px-5 text-sm font-medium text-[#2B362E] transition-colors duration-150 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A37E5E] focus-visible:ring-offset-2 focus-visible:ring-offset-[#2B362E]" to={providerDestination}>{t('landing.providerCta')}<ArrowUpRight className="h-4 w-4 rtl:rotate-180" strokeWidth={1.75} aria-hidden="true" /></Link>
      </div>
    </section>
    <section id="stories" className="bg-white py-12 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-prose text-start"><p className="text-xs font-semibold text-[#A37E5E]">{t('landing.stories.eyebrow')}</p><h2 className="section-title mt-3 font-display">{t('landing.stories.title')} <span className="text-[#A37E5E]">{t('landing.stories.highlight')}</span></h2><p className="mt-3 text-sm text-[#1C221E]/65">{t('landing.stories.disclaimer')}</p></div>
        <div className="mt-8 grid gap-8 md:grid-cols-3">
          {stories.map((key) => <article key={key} className="flex flex-col justify-between border-s-2 border-[#A37E5E]/60 ps-6 text-start">
            <p className="font-display text-base leading-[1.75] text-[#1C221E] sm:text-lg" dir="auto">“{t(`landing.stories.${key}.quote`)}”</p>
            <div className="mt-8 flex items-center gap-3 border-t border-[#E5E2D9] pt-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#2B362E]/10 font-semibold text-[#2B362E]" aria-hidden="true">{t(`landing.stories.${key}.initials`)}</span>
              <div><p className="text-sm font-semibold text-[#2B362E]">{t(`landing.stories.${key}.name`)}</p><p className="text-xs text-[#1C221E]/65">{t(`landing.stories.${key}.caption`)}</p></div>
            </div>
          </article>)}
        </div>
      </div>
    </section>
  </main><Footer /></>;
}
