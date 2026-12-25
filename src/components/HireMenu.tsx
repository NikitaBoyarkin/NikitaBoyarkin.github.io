// The «Найм» bar as a Base UI Menu island on `/` and `/en/`.
//
// Why this exists: the bar used to be a plain `<a href="/hire/">`. It still is
// one in the server HTML — a JS-less reader and every built-HTML gate follow the
// same route — but with JS it opens a menu of the three ways into /hire/ instead
// of navigating. The three routes are hash panels on that one page, so no link
// here points at the retired top-level /hr/, /manager/ or /colleague/ pages.
//
// Base UI supplies the ARIA, keyboard handling and focus management; the site's
// tokens supply every colour. Menu.Portal keeps the popup above the page, which
// is why the homepage wraps its content in `.root { isolation: isolate }`.
import { Menu } from '@base-ui/react/menu';
import { localePrefix, type Locale } from '../lib/i18n';
import { ICON } from '../lib/icons';
import { withBase } from '../lib/path';

interface Props {
  lang?: Locale;
}

interface HireCopy {
  eyebrow: string;
  hint: string;
  group: string;
  all: string;
  roles: { label: string; hint: string; hash: string }[];
}

const COPY: Record<Locale, HireCopy> = {
  ru: {
    eyebrow: 'Найм',
    hint: 'Выбрать',
    group: 'Входы в портфолио',
    all: 'Все варианты',
    roles: [
      { label: 'HR', hint: 'проверить цифры', hash: '#hr' },
      { label: 'Тимлид', hint: 'закрыть разрыв в аналитике', hash: '#manager' },
      { label: 'Коллега', hint: 'забрать метод и код', hash: '#colleague' },
    ],
  },
  en: {
    eyebrow: 'Hiring',
    hint: 'Choose',
    group: 'Ways into the portfolio',
    all: 'All options',
    roles: [
      { label: 'HR', hint: 'check the numbers', hash: '#hr' },
      { label: 'Team lead', hint: 'close the analytics gap', hash: '#manager' },
      { label: 'Colleague', hint: 'take the method and code', hash: '#colleague' },
    ],
  },
  fr: {
    eyebrow: 'Recrutement',
    hint: 'Choisir',
    group: 'Entrées dans le portfolio',
    all: 'Toutes les options',
    roles: [
      { label: 'RH', hint: 'vérifier les chiffres', hash: '#hr' },
      { label: 'Responsable', hint: 'combler le manque d’analyse', hash: '#manager' },
      { label: 'Collègue', hint: 'reprendre la méthode et le code', hash: '#colleague' },
    ],
  },
};

export default function HireMenu({ lang = 'ru' }: Props) {
  const t = COPY[lang];
  const hub = withBase(`${localePrefix(lang)}hire/`);

  return (
    <Menu.Root modal={false}>
      <Menu.Trigger
        nativeButton={false}
        render={
          <a
            className="nt-hire"
            href={hub}
            data-pixel-burst
            // With JS the bar opens the menu; without JS the href above navigates
            // to the hub. Both paths lead to the same three roles.
            onClick={(event) => event.preventDefault()}
          />
        }
      >
        <svg
          className="nt-hire-icon"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          focusable="false"
          dangerouslySetInnerHTML={{ __html: ICON.colleague }}
        />
        <span className="nt-hire-eyebrow">{t.eyebrow}</span>
        <span className="nt-hire-hint">
          <span className="nt-hire-hint-text">{t.hint}</span>
          <span className="nt-hire-arrow" aria-hidden="true">→</span>
        </span>
      </Menu.Trigger>

      <Menu.Portal>
        <Menu.Positioner className="hire-menu-positioner" sideOffset={8} align="start">
          <Menu.Popup className="hire-menu-popup">
            <Menu.Group>
              <Menu.GroupLabel className="hire-menu-label">{t.group}</Menu.GroupLabel>
              {t.roles.map((role) => (
                <Menu.LinkItem key={role.hash} className="hire-menu-item" href={`${hub}${role.hash}`}>
                  <span className="hire-menu-item-label">{role.label}</span>
                  <span className="hire-menu-item-hint">{role.hint}</span>
                </Menu.LinkItem>
              ))}
            </Menu.Group>
            <Menu.Separator className="hire-menu-separator" />
            <Menu.LinkItem className="hire-menu-item" href={hub}>
              <span className="hire-menu-item-label">{t.all}</span>
              <span className="hire-menu-item-arrow" aria-hidden="true">→</span>
            </Menu.LinkItem>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
