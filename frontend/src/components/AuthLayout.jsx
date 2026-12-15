import AuthVisualPanel from './AuthVisualPanel';

export default function AuthLayout({ children, fixedVisual = false }) {
  return <main id="main-content" className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
    <div className={`grid overflow-hidden rounded-xl border border-[#E5E2D9] bg-white lg:min-h-[calc(100svh-8rem)] lg:grid-cols-[minmax(0,55fr)_minmax(0,45fr)] ${fixedVisual ? 'lg:items-start lg:bg-[#FAF9F5]' : ''}`}>
      <section className="flex min-w-0 items-center bg-white px-5 py-8 sm:px-10 lg:px-12 lg:py-10 xl:px-16">
        <div className="mx-auto w-full max-w-md">{children}</div>
      </section>
      <AuthVisualPanel fixedHeight={fixedVisual} />
    </div>
  </main>;
}
