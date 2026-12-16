import { Link, NavLink, Outlet, useLocation, useMatch, useNavigate } from 'react-router-dom';
import { Github, LayoutDashboard, LogOut, Monitor, Moon, Sun, Unplug } from 'lucide-react';
import { cn } from '../../lib/cn';
import { SITE } from '../../lib/site';
import { useTheme, type ThemePreference } from '../../lib/theme';
import { api } from '../../lib/api';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { disconnectGitHub, signOut } from '../../store/authSlice';
import { pushToast } from '../../store/toastSlice';
import { LinkButton } from '../ui/Button';
import { Menu, MenuHeader, MenuItem, MenuLink, MenuSeparator } from '../ui/Menu';
import { LogoMark } from '../Brand';

const iconButton =
  'grid size-8 place-items-center rounded-md text-muted transition-colors hover:bg-wash hover:text-ink';

const THEME_OPTIONS: Array<{ value: ThemePreference; label: string; icon: typeof Sun }> = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'System', icon: Monitor },
];

function ThemeMenu() {
  const { preference, resolved, setPreference } = useTheme();
  const TriggerIcon = preference === 'system' ? Monitor : resolved === 'dark' ? Moon : Sun;

  return (
    <Menu
      label={`Theme: ${preference}`}
      triggerClassName={iconButton}
      trigger={<TriggerIcon className="size-4" />}
      width="w-40"
    >
      {THEME_OPTIONS.map((option) => {
        const Icon = option.icon;
        return (
          <MenuItem
            key={option.value}
            checked={preference === option.value}
            icon={<Icon className="size-4" />}
            onSelect={() => setPreference(option.value)}
          >
            {option.label}
          </MenuItem>
        );
      })}
    </Menu>
  );
}

function UserMenu({ pill = false }: { pill?: boolean }) {
  const user = useAppSelector((state) => state.auth.user);
  const githubOAuthConfigured = useAppSelector((state) => state.auth.githubOAuthConfigured);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  if (!user) {
    if (location.pathname === '/signin') return null;
    return (
      <LinkButton to="/signin" size={pill ? 'md' : 'sm'} variant="primary" pill={pill}>
        Sign in
      </LinkButton>
    );
  }

  const initials = (user.name || user.login).slice(0, 2).toUpperCase();

  return (
    <Menu
      label="Account"
      width="w-64"
      triggerClassName="flex items-center gap-2 rounded-full p-0.5 transition-colors hover:bg-wash sm:rounded-md sm:py-1 sm:pl-1 sm:pr-2"
      trigger={
        <>
          {user.avatarUrl ? (
            <img src={user.avatarUrl} alt="" className="size-7 rounded-full border border-line" />
          ) : (
            <span className="grid size-7 place-items-center rounded-full bg-wash text-2xs font-semibold text-ink">
              {initials}
            </span>
          )}
          <span className="hidden max-w-[9rem] truncate text-sm font-medium text-ink sm:block">
            {user.login}
          </span>
        </>
      }
    >
      <MenuHeader>
        <p className="truncate text-sm font-medium text-ink">{user.name || user.login}</p>
        <p className="truncate text-xs text-muted">@{user.login}</p>
        <p className="mt-2 flex items-center gap-1.5 text-xs text-muted">
          <span
            className={cn('size-1.5 rounded-full', user.connected ? 'bg-success' : 'bg-faint')}
            aria-hidden
          />
          {user.connected ? 'GitHub connected' : 'GitHub not connected'}
        </p>
      </MenuHeader>
      <MenuSeparator />
      <MenuItem
        icon={<LayoutDashboard className="size-4" />}
        onSelect={() => navigate('/dashboard')}
      >
        Dashboard
      </MenuItem>
      {!user.connected && githubOAuthConfigured && (
        <MenuLink href={api.githubLoginUrl()} icon={<Github className="size-4" />}>
          Connect GitHub
        </MenuLink>
      )}
      {user.connected && (
        <MenuItem
          icon={<Unplug className="size-4" />}
          onSelect={async () => {
            try {
              await dispatch(disconnectGitHub()).unwrap();
              dispatch(pushToast({ message: 'GitHub disconnected.', tone: 'info' }));
            } catch {
              dispatch(pushToast({ message: 'Could not disconnect GitHub.', tone: 'error' }));
            }
          }}
        >
          Disconnect GitHub
        </MenuItem>
      )}
      <MenuSeparator />
      <MenuItem
        icon={<LogOut className="size-4" />}
        onSelect={async () => {
          await dispatch(signOut());
          dispatch(pushToast({ message: 'Signed out.', tone: 'info' }));
          navigate('/');
        }}
      >
        Sign out
      </MenuItem>
    </Menu>
  );
}

function navLinkClass({ isActive }: { isActive: boolean }): string {
  return cn(
    'rounded-md px-2.5 py-1.5 text-sm transition-colors',
    isActive ? 'font-medium text-ink' : 'text-muted hover:text-ink',
  );
}

export function AppShell() {
  const user = useAppSelector((state) => state.auth.user);
  // The builder is a full-width workspace; every other page shares the content column.
  const inBuilder = Boolean(useMatch('/builder/:id'));
  // On the landing page the header floats as a pill over the hero.
  const floating = Boolean(useMatch('/'));

  return (
    <div className="relative flex h-dvh flex-col overflow-hidden bg-canvas">
      <a
        href="#main"
        className="sr-only z-50 rounded-md bg-primary px-3 py-2 text-sm text-primary-fg focus:not-sr-only focus:fixed focus:left-3 focus:top-3"
      >
        Skip to content
      </a>
      <header
        className={cn(
          floating
            ? 'pointer-events-none absolute inset-x-0 top-0 z-30 px-3 pt-3 sm:pt-4'
            : 'shrink-0 border-b border-line bg-canvas',
        )}
      >
        <div
          className={cn(
            'mx-auto flex h-14 w-full items-center gap-2 px-3 sm:gap-4',
            floating &&
              'pointer-events-auto max-w-4xl rounded-full border border-line bg-canvas/80 pl-4 pr-2 shadow-overlay backdrop-blur-md sm:pl-5',
            !floating && (inBuilder ? 'sm:px-4' : 'max-w-6xl sm:px-6'),
          )}
        >
          <Link
            to="/"
            className="flex items-center gap-2 rounded-md"
            aria-label={`${SITE.name} home`}
          >
            <LogoMark />
            <span className="hidden text-base font-semibold tracking-tight text-ink min-[400px]:block">
              {SITE.name}
            </span>
          </Link>

          <nav className="flex items-center" aria-label="Main">
            {user && (
              <NavLink to="/dashboard" className={navLinkClass}>
                Dashboard
              </NavLink>
            )}
            <NavLink to="/templates" className={navLinkClass}>
              Templates
            </NavLink>
          </nav>

          <div className="ml-auto flex items-center gap-1">
            <a
              href={SITE.repoUrl}
              target="_blank"
              rel="noreferrer noopener"
              className={cn(iconButton, 'hidden sm:grid')}
              aria-label={`${SITE.name} source code on GitHub`}
              title="Source on GitHub"
            >
              <Github className="size-4" />
            </a>
            <ThemeMenu />
            <div className="ml-1">
              <UserMenu pill={floating} />
            </div>
          </div>
        </div>
      </header>

      <main id="main" className="pf-scroll min-h-0 flex-1 overflow-y-auto">
        <Outlet />
      </main>
    </div>
  );
}
