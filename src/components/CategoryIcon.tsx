import {
  Apple,
  Baby,
  Croissant,
  CupSoda,
  Package,
  PawPrint,
  Snowflake,
  Sparkles,
  SprayCan,
  Utensils,
} from 'lucide-react';
import { CategoryIconKey } from '../types/ecart';

interface CategoryIconProps {
  icon: CategoryIconKey;
  className?: string;
}

export const CATEGORY_ICON_OPTIONS: { key: CategoryIconKey; label: string }[] = [
  { key: 'utensils', label: 'Alimentos' },
  { key: 'apple', label: 'Hortifrúti' },
  { key: 'croissant', label: 'Padaria' },
  { key: 'cup', label: 'Bebidas' },
  { key: 'sparkles', label: 'Higiene' },
  { key: 'spray', label: 'Limpeza' },
  { key: 'snowflake', label: 'Congelados' },
  { key: 'paw', label: 'Pets' },
  { key: 'baby', label: 'Infantil' },
  { key: 'package', label: 'Outros' },
];

export function CategoryIcon({ icon, className = 'w-5 h-5' }: CategoryIconProps) {
  switch (icon) {
    case 'utensils':
      return <Utensils className={className} aria-hidden="true" />;
    case 'apple':
      return <Apple className={className} aria-hidden="true" />;
    case 'croissant':
      return <Croissant className={className} aria-hidden="true" />;
    case 'cup':
      return <CupSoda className={className} aria-hidden="true" />;
    case 'sparkles':
      return <Sparkles className={className} aria-hidden="true" />;
    case 'spray':
      return <SprayCan className={className} aria-hidden="true" />;
    case 'snowflake':
      return <Snowflake className={className} aria-hidden="true" />;
    case 'paw':
      return <PawPrint className={className} aria-hidden="true" />;
    case 'baby':
      return <Baby className={className} aria-hidden="true" />;
    case 'package':
    default:
      return <Package className={className} aria-hidden="true" />;
  }
}
