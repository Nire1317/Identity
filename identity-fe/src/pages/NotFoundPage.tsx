import { ArrowUpRight } from 'lucide-react';
import { LinkButton } from '../components/ui/Button';
import { Accent } from '../components/Accent';
import { PolyField } from '../features/landing/PolyField';

export function NotFoundPage() {
  return (
    <div className="pf-page relative isolate flex min-h-full items-center justify-center overflow-hidden">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <PolyField count={26} seed={404} />
      </div>
      <div
        className="pointer-events-none absolute inset-0 -z-10 [background:radial-gradient(ellipse_46%_42%_at_50%_50%,rgb(var(--pf-bg)/0.9),rgb(var(--pf-bg)/0.5)_60%,transparent_100%)] max-sm:[background:radial-gradient(ellipse_95%_40%_at_50%_50%,rgb(var(--pf-bg)/0.92),rgb(var(--pf-bg)/0.6)_65%,transparent_100%)]"
        aria-hidden
      />
      <div className="pf-rise flex max-w-xl flex-col items-center px-6 py-24 text-center">
        <p className="font-mono text-sm text-muted">404</p>
        <h1 className="mt-3 text-[34px] font-semibold leading-[1.05] tracking-[-0.03em] text-ink sm:text-[52px]">
          This page <Accent>doesn’t exist.</Accent>
        </h1>
        <p className="mt-3 text-base text-muted">
          The link may be outdated, or the project it pointed to was deleted.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <LinkButton to="/" variant="primary" size="lg" pill>
            Go home
          </LinkButton>
          <LinkButton to="/templates" variant="secondary" size="lg" pill>
            Browse templates
            <ArrowUpRight className="size-4" aria-hidden />
          </LinkButton>
        </div>
      </div>
    </div>
  );
}
