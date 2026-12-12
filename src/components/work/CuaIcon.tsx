import crabLogo from '../../assets/cua-crab.jpg';

interface CuaIconProps {
  className?: string;
  title?: string;
}

export const CuaIcon = ({ className = 'h-6 w-6', title }: CuaIconProps) => (
  <img
    src={crabLogo}
    alt={title || ''}
    className={`${className} rounded-md object-cover`}
    aria-hidden={title ? undefined : true}
  />
);
