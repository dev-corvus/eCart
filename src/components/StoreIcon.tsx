import {
  Beef,
  Coffee,
  Croissant,
  Globe,
  Home,
  Leaf,
  PawPrint,
  Pill,
  ShoppingCart,
  Store,
  Warehouse,
  Wine,
} from 'lucide-react';
import { StoreIconKey } from '../types/ecart';

interface StoreIconProps {
  icon: StoreIconKey;
  className?: string;
}

export const STORE_ICON_OPTIONS: { key: StoreIconKey; label: string }[] = [
  { key: 'cart', label: 'Supermercado' },
  { key: 'store', label: 'Loja / Mercado' },
  { key: 'warehouse', label: 'Atacadão' },
  { key: 'leaf', label: 'Feira / Sacolão' },
  { key: 'pill', label: 'Farmácia' },
  { key: 'croissant', label: 'Padaria' },
  { key: 'beef', label: 'Açougue' },
  { key: 'coffee', label: 'Cafeteria' },
  { key: 'wine', label: 'Bebidas / Adega' },
  { key: 'paw', label: 'Pet Shop' },
  { key: 'home', label: 'Utilidades / Casa' },
  { key: 'globe', label: 'Compra online' },
];

export function StoreIcon({ icon, className = 'w-4 h-4' }: StoreIconProps) {
  switch (icon) {
    case 'cart':
      return <ShoppingCart className={className} aria-hidden="true" />;
    case 'warehouse':
      return <Warehouse className={className} aria-hidden="true" />;
    case 'leaf':
      return <Leaf className={className} aria-hidden="true" />;
    case 'pill':
      return <Pill className={className} aria-hidden="true" />;
    case 'croissant':
      return <Croissant className={className} aria-hidden="true" />;
    case 'beef':
      return <Beef className={className} aria-hidden="true" />;
    case 'coffee':
      return <Coffee className={className} aria-hidden="true" />;
    case 'wine':
      return <Wine className={className} aria-hidden="true" />;
    case 'paw':
      return <PawPrint className={className} aria-hidden="true" />;
    case 'home':
      return <Home className={className} aria-hidden="true" />;
    case 'globe':
      return <Globe className={className} aria-hidden="true" />;
    case 'store':
    default:
      return <Store className={className} aria-hidden="true" />;
  }
}
