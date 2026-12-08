import { cn } from '../lib/utils';
import { Button } from './ui/button';
import { ButtonGroup } from './ui/button-group';

const links = [
  {
    name: 'VS Code',
    title: 'VS Code Marketplace',
    href: 'https://marketplace.visualstudio.com/items?itemName=siberiacancode.vscode-pixel-pets'
  },
  {
    name: 'Paseo',
    title: 'Paseo Pets',
    href: 'https://paseo.sh/plugins/siberiacancode/pets'
  },
  {
    name: 'GitHub',
    title: 'Репозиторий GitHub',
    href: 'https://github.com/siberiacancode/siberia-pets'
  }
];

export const PlatformLinks = ({
  className,
  variant = 'group'
}: {
  className?: string;
  variant?: 'group' | 'text';
}) => {
  const items = links.map((link) => {
    const anchor = (
      <a
        key={link.name}
        aria-label={link.title}
        href={link.href}
        rel='noreferrer'
        target='_blank'
        title={link.title}
      >
        {link.name}
      </a>
    );
    return variant === 'group' ? (
      <Button asChild key={link.name} size='sm' variant='outline'>
        {anchor}
      </Button>
    ) : (
      anchor
    );
  });
  return (
    <nav aria-label='Siberia Pets на других платформах' className={cn('platform-links', className)}>
      {variant === 'group' ? (
        <ButtonGroup aria-label='VS Code, Paseo и GitHub'>{items}</ButtonGroup>
      ) : (
        items
      )}
    </nav>
  );
};
